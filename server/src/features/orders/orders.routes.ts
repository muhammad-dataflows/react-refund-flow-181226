import { Router } from 'express';
import { listOrders, resetOrders } from './orders.store.js';

export const ordersRouter = Router();

// GET /api/orders: list every order
ordersRouter.get('/', (_req, res) => {
  res.json({ data: listOrders() });
});

// POST /api/orders/reset: restore the mock data to its seed state
ordersRouter.post('/reset', (_req, res) => {
  res.json({ data: resetOrders() });
});
