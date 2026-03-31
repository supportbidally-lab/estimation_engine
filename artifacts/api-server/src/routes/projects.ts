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
