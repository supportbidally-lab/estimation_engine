import { Router, type IRouter, type Request, type Response } from 'express';
import { storage } from '../lib/storage';

export const companyProfileRouter: IRouter = Router();

const VALID_STEPS = ['company', 'specialties', 'operations', 'software', 'pricing', 'history'] as const;

const ALLOWED_FIELDS_PER_STEP: Record<string, string[]> = {
  company: [
    'companyName', 'companyWebsite', 'yearsInBusiness', 'employeeCount',
    'annualRevenue', 'companyAddress', 'companyCity', 'companyState',
    'companyZip', 'contactPhone', 'contactEmail', 'experienceLevel',
  ],
  specialties: [
    'millworkSpecialties', 'primaryFocus', 'projectTypes',
    'typicalProjectSize', 'annualProjectVolume',
  ],
  operations: [
    'installationMethod', 'submittalsMethod', 'cncCapability',
    'deliveryMethod', 'finishingCapability', 'warehouseSpace', 'unionShop',
  ],
  software: [
    'estimatingSoftware', 'cadSoftware', 'projectMgmtSoftware',
    'accountingSoftware', 'otherSoftware',
  ],
  pricing: [
    'laborRateLow', 'laborRateHigh', 'markupPercent',
    'overheadPercent', 'profitPercent',
  ],
  history: ['pastProjects', 'pastProjectFiles'],
};

function pickAllowedFields(step: string, data: Record<string, any>): Record<string, any> {
  const allowed = ALLOWED_FIELDS_PER_STEP[step];
  if (!allowed) return {};
  const result: Record<string, any> = {};
  for (const key of allowed) {
    if (data[key] !== undefined) result[key] = data[key];
  }
  return result;
}

companyProfileRouter.get('/company-profile', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const profile = await storage.getCompanyProfile(req.user.id);
  res.json({ data: profile });
});

companyProfileRouter.put('/company-profile', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    const { step, data } = req.body;
    if (!step || !data || typeof data !== 'object') {
      res.status(400).json({ error: 'Missing step or data' });
      return;
    }

    if (!VALID_STEPS.includes(step)) {
      res.status(400).json({ error: 'Invalid step' });
      return;
    }

    const sanitizedData = pickAllowedFields(step, data);

    const existing = await storage.getCompanyProfile(req.user.id);
    const currentSteps: string[] = (existing?.completedSteps as string[]) || [];
    const updatedSteps = currentSteps.includes(step) ? currentSteps : [...currentSteps, step];

    const setupComplete = VALID_STEPS.every(s => updatedSteps.includes(s));

    const profile = await storage.upsertCompanyProfile(req.user.id, {
      ...sanitizedData,
      completedSteps: updatedSteps,
      setupComplete,
    });

    res.json({ data: profile, setupComplete });
  } catch (err: any) {
    req.log?.error?.({ err }, 'Company profile save failed');
    res.status(500).json({ error: 'Failed to save profile' });
  }
});
