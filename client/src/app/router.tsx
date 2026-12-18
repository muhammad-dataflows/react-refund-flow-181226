import { createBrowserRouter, Navigate, RouterProvider, type RouteObject } from 'react-router';
import { ORDERS_PATH, ordersRoutes } from '@/features/orders/routes';
import { AppLayout } from './AppLayout';

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to={ORDERS_PATH} replace /> },
      ...ordersRoutes,
      { path: '*', element: <Navigate to={ORDERS_PATH} replace /> },
    ],
  },
];

export const router = createBrowserRouter(routes);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
