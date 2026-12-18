import { useSearchParams } from 'react-router';
import { RefundDialog } from '@/features/refunds/components/RefundDialog';
import { getErrorMessage } from '@/shared/api/errors';
import { labelOf } from '@/shared/api/types';
import { Button } from '@/shared/components/Button';
import { Pagination } from '@/shared/components/Pagination';
import { Spinner } from '@/shared/components/Spinner';
import { useOrders, useOrderStatuses } from '../api/orders';
import { OrderCard } from '../components/OrderCard';
import { OrderStatusFilter } from '../components/OrderStatusFilter';
import { ResetDataButton } from '../components/ResetDataButton';
import { type OrderStatusFilter as StatusFilter, PAGE_SIZE_OPTIONS, parseOrderListParams } from '../schemas/order-list-params';

export function OrderListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { page, pageSize, status } = parseOrderListParams(searchParams);
  const { data, error, isPending, isError, isFetching, refetch, isPlaceholderData } = useOrders({ page, pageSize, status });
  const { data: statusOptions } = useOrderStatuses();
  const statusLabel = status && labelOf(statusOptions, status);
  const errorMessage = isError ? getErrorMessage(error) : null;
  const retryButton = (
    <Button variant="secondary" size="sm" onClick={() => refetch()} disabled={isFetching} className="mt-3">
      {isFetching ? 'Retrying…' : 'Try again'}
    </Button>
  );

  const goTo = (next: { page?: number; pageSize?: number; status?: StatusFilter | null }) => {
    const nextStatus = next.status === undefined ? status : (next.status ?? undefined);
    setSearchParams({
      page: String(next.page ?? page),
      pageSize: String(next.pageSize ?? pageSize),
      ...(nextStatus ? { status: nextStatus } : {}),
    });
  };

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold text-slate-900">
            Orders
            {isFetching && !isPending && (
              <span role="status" className="flex items-center gap-1.5 text-sm font-normal text-slate-500">
                <Spinner />
                Loading…
              </span>
            )}
          </h1>
          <p className="text-sm text-slate-600">Select an order to see its items, then an item to see its units.</p>
        </div>
        <ResetDataButton />
      </header>

      <OrderStatusFilter value={status} onChange={(next) => goTo({ page: 1, status: next ?? null })} />

      {data && errorMessage && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <p className="font-medium">Could not refresh orders. Showing the last loaded data.</p>
          <p className="mt-1">{errorMessage}</p>
          {retryButton}
        </div>
      )}

      {isPending ? (
        <div role="status" aria-label="Loading orders" className="space-y-3">
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Spinner />
            Loading orders…
          </p>
          <ul aria-hidden="true" className="space-y-3">
            {Array.from({ length: 3 }, (_, i) => (
              <li key={i} className="h-16 animate-pulse rounded-xl bg-slate-200/70" />
            ))}
          </ul>
        </div>
      ) : !data ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <p className="font-medium">Could not load orders.</p>
          <p className="mt-1">{errorMessage}</p>
          {retryButton}
        </div>
      ) : data.meta.total === 0 && statusLabel ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">
          <p>No {statusLabel.toLowerCase()} orders.</p>
          <button type="button" onClick={() => goTo({ page: 1, status: null })} className="mt-2 font-medium text-slate-900 underline">
            Show all orders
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

      <RefundDialog />
    </section>
  );
}
