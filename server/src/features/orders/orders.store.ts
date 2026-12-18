import { ordersSeed } from './orders.seed.js';
import type { Order } from './orders.types.js';

let orders: Order[] = structuredClone(ordersSeed) as Order[];

export function listOrders(): Order[] {
  return orders;
}

export function resetOrders(): Order[] {
  orders = structuredClone(ordersSeed) as Order[];
  return orders;
}
