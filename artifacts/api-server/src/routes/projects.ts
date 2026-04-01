import { Router, type IRouter, type Request, type Response } from 'express';
import { storage } from '../lib/storage';

export const projectsRouter: IRouter = Router();

projectsRouter.get('/projects', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const projects = await storage.getUserProjects(req.user.id);
  res.json({ data: projects });
});

projectsRouter.get('/projects/:id', async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const projectId = parseInt(req.params.id, 10);
  if (isNaN(projectId)) {
    res.status(400).json({ error: 'Invalid project ID' });
    return;
  }
  const project = await storage.getProjectById(projectId);
  if (!project) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }
  if (project.userId !== req.user.id) {
    res.status(403).json({ error: 'Access denied' });
    return;
  }
  res.json({ data: project });
});
