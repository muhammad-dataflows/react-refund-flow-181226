import type { Request, Response } from 'express';
import { paginate } from '../../shared/pagination.js';
import { ORDER_STATUS_OPTIONS } from './orders.options.js';
import { orderListQuerySchema } from './orders.schemas.js';
import { listOrders, resetOrders } from './orders.store.js';

export function listOrdersPage(req: Request, res: Response) {
  const query = orderListQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({
      error: 'Invalid query: page must be an integer >= 1, pageSize an integer from 1 to 100, and status completed or refunded',
    });
    return;
  }
  const { status, ...pagination } = query.data;
  const orders = status ? listOrders().filter((order) => order.status === status) : listOrders();
  res.json(paginate(orders, pagination));
}

export function listOrderStatuses(_req: Request, res: Response) {
  res.json({ data: ORDER_STATUS_OPTIONS });
}

export function resetOrderData(_req: Request, res: Response) {
  res.json({ data: resetOrders() });
}
