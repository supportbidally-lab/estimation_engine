import { Router, type IRouter, type Request, type Response } from 'express';
import { storage } from '../lib/storage';

export const customParametersRouter: IRouter = Router();

const VALID_CATEGORIES = ['company-profile', 'estimation', 'takeoff', 'pricing', 'reporting', 'other'] as const;
const VALID_DATA_TYPES = ['text', 'number', 'boolean', 'select', 'percentage', 'currency'] as const;
const MAX_PARAMS_PER_USER = 50;

customParametersRouter.get('/custom-parameters', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const params = await storage.getUserCustomParameters(req.user.id);
  res.json({ data: params });
});

customParametersRouter.post('/custom-parameters', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    const { parameterName, description, category, dataType, options, defaultValue, unit } = req.body;

    if (!parameterName || typeof parameterName !== 'string' || parameterName.trim().length < 2) {
      res.status(400).json({ error: 'Parameter name must be at least 2 characters' });
      return;
    }

    if (!category || !VALID_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Invalid category' });
      return;
    }

    const dt = dataType || 'text';
    if (!VALID_DATA_TYPES.includes(dt)) {
      res.status(400).json({ error: 'Invalid data type' });
      return;
    }

    const existing = await storage.getUserCustomParameters(req.user.id);
    if (existing.length >= MAX_PARAMS_PER_USER) {
      res.status(400).json({ error: `Maximum ${MAX_PARAMS_PER_USER} custom parameters allowed` });
      return;
    }

    let parsedOptions: string[] | null = null;
    if (dt === 'select') {
      if (!Array.isArray(options) || options.length < 2) {
        res.status(400).json({ error: 'Select type requires at least 2 options' });
        return;
      }
      parsedOptions = options.slice(0, 20).map((o: string) => String(o).trim().slice(0, 100)).filter(Boolean);
      if (parsedOptions.length < 2) {
        res.status(400).json({ error: 'Select type requires at least 2 non-empty options' });
        return;
      }
    }

    const param = await storage.createCustomParameter({
      userId: req.user.id,
      parameterName: parameterName.trim().slice(0, 100),
      description: description?.trim()?.slice(0, 500) || null,
      category,
      dataType: dt,
      options: parsedOptions,
      defaultValue: defaultValue?.toString().trim().slice(0, 200) || null,
      unit: unit?.trim()?.slice(0, 20) || null,
      status: 'requested',
    });

    res.status(201).json({ data: param });
  } catch (err: any) {
    req.log?.error?.({ err }, 'Custom parameter creation failed');
    res.status(500).json({ error: 'Failed to create custom parameter' });
  }
});

customParametersRouter.put('/custom-parameters/:id', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid parameter ID' });
      return;
    }

    const existing = await storage.getCustomParameterById(id);
    if (!existing || existing.userId !== req.user.id) {
      res.status(404).json({ error: 'Parameter not found' });
      return;
    }

    const { currentValue, parameterName, description } = req.body;
    const updates: Record<string, any> = {};

    if (currentValue !== undefined) {
      if (existing.status !== 'active' && existing.status !== 'approved') {
        res.status(403).json({ error: 'Can only set values on approved or active parameters' });
        return;
      }
      updates.currentValue = currentValue?.toString().trim() || null;
    }
    if (existing.status === 'requested') {
      if (parameterName && typeof parameterName === 'string' && parameterName.trim().length >= 2) {
        updates.parameterName = parameterName.trim();
      }
      if (description !== undefined) {
        updates.description = description?.trim() || null;
      }
    }

    if (Object.keys(updates).length === 0) {
      res.json({ data: existing });
      return;
    }

    const updated = await storage.updateCustomParameter(id, req.user.id, updates);
    res.json({ data: updated });
  } catch (err: any) {
    req.log?.error?.({ err }, 'Custom parameter update failed');
    res.status(500).json({ error: 'Failed to update custom parameter' });
  }
});

customParametersRouter.delete('/custom-parameters/:id', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid parameter ID' });
      return;
    }

    const existing = await storage.getCustomParameterById(id);
    if (!existing || existing.userId !== req.user.id) {
      res.status(404).json({ error: 'Parameter not found' });
      return;
    }

    if (existing.status === 'active' || existing.status === 'approved') {
      res.status(403).json({ error: 'Cannot delete approved or active parameters. Contact support if needed.' });
      return;
    }

    const deleted = await storage.deleteCustomParameter(id, req.user.id);
    if (!deleted) {
      res.status(404).json({ error: 'Parameter not found' });
      return;
    }
    res.json({ success: true });
  } catch (err: any) {
    req.log?.error?.({ err }, 'Custom parameter deletion failed');
    res.status(500).json({ error: 'Failed to delete custom parameter' });
  }
});
