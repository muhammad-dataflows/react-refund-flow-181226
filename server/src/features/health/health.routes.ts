import { Router } from 'express';

export const healthRouter = Router();

// GET /api/health: liveness check
healthRouter.get('/', (_req, res) => {
  res.json({ status: 'ok' });
});
