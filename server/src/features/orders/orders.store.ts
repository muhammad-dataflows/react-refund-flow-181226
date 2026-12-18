import { ordersSeed } from './orders.seed.js';
import type { Order } from './orders.types.js';

let orders: Order[] = structuredClone(ordersSeed) as Order[];

export function listOrders(): Order[] {
  return orders;
}

export function getOrder(orderId: string): Order | undefined {
  return orders.find((order) => order.orderId === orderId);
}

export function saveOrder(updated: Order): void {
  orders = orders.map((order) => (order.orderId === updated.orderId ? updated : order));
}

export function resetOrders(): Order[] {
  orders = structuredClone(ordersSeed) as Order[];
  return orders;
}
