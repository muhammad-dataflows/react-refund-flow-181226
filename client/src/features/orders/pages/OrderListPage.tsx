import { useSearchParams } from 'react-router';
import { Pagination } from '@/shared/components/Pagination';
import { useOrders } from '../api/orders';
import { OrderCard } from '../components/OrderCard';
import { PAGE_SIZE_OPTIONS, parseOrderListParams } from '../schemas/order-list-params';

export function OrderListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { page, pageSize } = parseOrderListParams(searchParams);
  const { data, isPending, isError, refetch, isPlaceholderData } = useOrders({ page, pageSize });

  const goTo = (next: { page?: number; pageSize?: number }) => {
    setSearchParams({ page: String(next.page ?? page), pageSize: String(next.pageSize ?? pageSize) });
  };

  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Orders</h1>
        <p className="text-sm text-slate-600">Select an order to see its items, then an item to see its units.</p>
      </header>

      {isPending ? (
        <ul aria-label="Loading orders" className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <li key={i} className="h-16 animate-pulse rounded-xl bg-slate-200/70" />
          ))}
        </ul>
      ) : isError ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <p>Could not load orders.</p>
          <button type="button" onClick={() => refetch()} className="mt-2 font-medium underline">
            Try again
          </button>
        </div>
      ) : data.data.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">
          <p>No orders on this page.</p>
          {data.meta.total > 0 && (
            <button type="button" onClick={() => goTo({ page: 1 })} className="mt-2 font-medium text-slate-900 underline">
              Go to the first page
            </button>
          )}
        </div>
      ) : (
        <>
          <ul aria-label="Orders" className={`space-y-3 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {data.data.map((order) => (
              <OrderCard key={order.orderId} order={order} />
            ))}
          </ul>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={data.meta.total}
            totalPages={data.meta.totalPages}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            onPageChange={(next) => goTo({ page: next })}
            onPageSizeChange={(next) => goTo({ page: 1, pageSize: next })}
          />
        </>
      )}
    </section>
  );
}
