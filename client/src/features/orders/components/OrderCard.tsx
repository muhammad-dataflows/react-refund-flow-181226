import { Collapsible } from 'radix-ui';
import { hasRefundable } from '@/features/refunds/lib/refund-selection';
import { useRefundStore } from '@/features/refunds/store/refund-store';
import { Button } from '@/shared/components/Button';
import { ChevronIcon } from '@/shared/components/ChevronIcon';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { formatDateTime, formatMoney } from '@/shared/lib/format';
import { countUnits, orderTotal, refundedTotal } from '../lib/order-totals';
import type { Order } from '../types';
import { OrderItemRow } from './OrderItemRow';

export function OrderCard({ order }: { order: Order }) {
  const units = countUnits(order);
  const openRefund = useRefundStore((s) => s.open);
  const refundable = hasRefundable(order);
  const refunded = refundedTotal(order);
  const fullyRefunded = order.status === 'refunded';

  return (
    <Collapsible.Root asChild>
      <li className={`rounded-xl border border-slate-200 shadow-sm ${fullyRefunded ? 'bg-slate-100' : 'bg-white'}`}>
        <Collapsible.Trigger
          className={`group flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-slate-900 ${fullyRefunded ? 'opacity-60 hover:bg-slate-200/60' : 'hover:bg-slate-50'}`}
        >
          <ChevronIcon />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-900">{order.orderId}</span>
              <StatusBadge status={order.status} />
              {order.status === 'completed' && refunded > 0 && <StatusBadge status="partial_refund" />}
            </span>
            <span className="mt-0.5 block text-xs text-slate-500">
              {formatDateTime(order.placedAt)} · {order.country} · {units} {units === 1 ? 'unit' : 'units'}
            </span>
          </span>
          <span className="text-right">
            <span className="block font-semibold text-slate-900 tabular-nums">
              {formatMoney(orderTotal(order), order.currency)}
            </span>
            {refunded > 0 && (
              <span className="block text-sm font-medium text-rose-600 tabular-nums">
                ({formatMoney(refunded, order.currency)} Refunded)
              </span>
            )}
            <span className="block text-xs text-slate-500">
              {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
            </span>
          </span>
        </Collapsible.Trigger>

        {refundable && (
          <div className="-mt-1 flex justify-end px-4 pb-3">
            <Button variant="danger" size="sm" onClick={() => openRefund(order)} aria-label={`Refund ${order.orderId}`}>
              Refund
            </Button>
          </div>
        )}

        <Collapsible.Content>
          <div className="space-y-3 border-t border-slate-100 bg-slate-50/50 px-4 py-4">
            <ul aria-label={`Items of ${order.orderId}`} className="space-y-2">
              {order.items.map((item) => (
                <OrderItemRow key={item.lineId} item={item} currency={order.currency} />
              ))}
            </ul>
            <div
              className={`flex items-center gap-2 px-3 text-sm text-slate-600 ${order.deliveryFeeStatus === 'refunded' ? 'opacity-60' : ''}`}
            >
              <span aria-hidden="true">🚚</span>
              <span>Delivery fee</span>
              <StatusBadge status={order.deliveryFeeStatus} />
              <span className="ml-auto font-medium text-slate-900 tabular-nums">
                {formatMoney(order.deliveryFee, order.currency)}
              </span>
            </div>
          </div>
        </Collapsible.Content>
      </li>
    </Collapsible.Root>
  );
}
