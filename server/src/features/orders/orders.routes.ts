import { Router } from 'express';
import { paginate, paginationQuerySchema } from '../../shared/pagination.js';
import { listOrders, resetOrders } from './orders.store.js';

export const ordersRouter = Router();

ordersRouter.get('/', (req, res) => {
  const query = paginationQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({
      error: 'Invalid query: page must be an integer >= 1 and pageSize an integer from 1 to 100',
    });
    return;
  }
  res.json(paginate(listOrders(), query.data));
});

ordersRouter.post('/reset', (_req, res) => {
  res.json({ data: resetOrders() });
});
