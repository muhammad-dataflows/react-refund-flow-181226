import { NavLink, Outlet } from 'react-router';
import { ORDERS_PATH } from '@/features/orders/routes';

export function AppLayout() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-4xl items-center gap-6 px-4">
          <span className="font-semibold text-slate-900">Refund Flow</span>
          <nav className="flex gap-4 text-sm">
            <NavLink
              to={ORDERS_PATH}
              className={({ isActive }) => (isActive ? 'font-medium text-slate-900' : 'text-slate-500 hover:text-slate-900')}
            >
              Orders
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
