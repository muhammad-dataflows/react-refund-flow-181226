import { ordersSeed } from './orders.seed.js';
import type { Order } from './orders.types.js';

/**
 * In-memory mock store. Data lives only for the life of the process
 * and can be restored to the seed at any time with resetOrders().
 */
let orders: Order[] = structuredClone(ordersSeed) as Order[];

export function listOrders(): Order[] {
  return orders;
}

export function resetOrders(): Order[] {
  orders = structuredClone(ordersSeed) as Order[];
  return orders;
}
