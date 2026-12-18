import { createBrowserRouter, RouterProvider } from 'react-router';
import { homeRoutes } from '@/features/home/routes';

/** Each feature exports its own route objects; register them here. */
export const router = createBrowserRouter([...homeRoutes]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
