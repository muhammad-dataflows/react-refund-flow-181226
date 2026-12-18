import type { RouteObject } from 'react-router';

export const ORDERS_PATH = '/orders';

export const ordersRoutes: RouteObject[] = [
  {
    path: ORDERS_PATH,
    lazy: () => import('./pages/OrderListPage').then((m) => ({ Component: m.OrderListPage })),
  },
];
