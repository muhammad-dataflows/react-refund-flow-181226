import { Collapsible } from 'radix-ui';
import { ChevronIcon } from '@/shared/components/ChevronIcon';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { formatMoney } from '@/shared/lib/format';
import { itemIconUrl } from '../api/item-icon';
import { countRefundedUnits, itemTotal, unitTotal } from '../lib/order-totals';
import type { OrderItem } from '../types';

interface OrderItemRowProps {
  item: OrderItem;
  currency: string;
}

export function OrderItemRow({ item, currency }: OrderItemRowProps) {
  const refunded = countRefundedUnits(item);
  const fullyRefunded = refunded === item.units.length;

  return (
    <Collapsible.Root asChild>
      <li className={`rounded-lg border border-slate-200 ${fullyRefunded ? 'bg-slate-100 opacity-60' : 'bg-white'}`}>
        <Collapsible.Trigger
          className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-slate-900 ${fullyRefunded ? 'hover:bg-slate-200/60' : 'hover:bg-slate-50'}`}
        >
          <ChevronIcon />
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-slate-100">
            <img src={itemIconUrl(item.name)} alt="" width={24} height={24} loading="lazy" className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate text-sm font-medium text-slate-900">{item.name}</span>
              {fullyRefunded && <StatusBadge status="refunded" />}
            </span>
            <span className="block text-xs text-slate-500">
              {formatMoney(item.unitPrice, currency)} × {item.units.length}
              {refunded > 0 && !fullyRefunded && <span className="text-rose-600"> · {refunded} refunded</span>}
            </span>
          </span>
          <span className="text-sm font-medium text-slate-900 tabular-nums">
            {formatMoney(itemTotal(item), currency)}
          </span>
        </Collapsible.Trigger>

        <Collapsible.Content>
          <ul aria-label={`Units of ${item.name}`} className="space-y-2 border-t border-slate-100 px-3 py-3 sm:pl-[4.25rem]">
            {item.units.map((unit) => (
              <li
                key={unit.unitId}
                className={`rounded-md border px-3 py-2 ${
                  unit.status === 'refunded'
                    ? `border-transparent bg-slate-100 ${fullyRefunded ? '' : 'opacity-60'}`
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-500">{unit.unitId}</span>
                  <StatusBadge status={unit.status} />
                  <span className="ml-auto text-sm text-slate-700 tabular-nums">
                    {formatMoney(unitTotal(item, unit), currency)}
                  </span>
                </div>
                {unit.addons.length > 0 && (
                  <ul aria-label={`Add-ons of ${unit.unitId}`} className="mt-1.5 space-y-1">
                    {unit.addons.map((addon) => (
                      <li
                        key={addon.addonId}
                        className={`flex items-center gap-2 text-xs text-slate-600 ${addon.status === 'refunded' && unit.status !== 'refunded' ? 'opacity-60' : ''}`}
                      >
                        <span aria-hidden="true">+</span>
                        <span>{addon.name}</span>
                        <StatusBadge status={addon.status} />
                        <span className="ml-auto tabular-nums">{formatMoney(addon.unitPrice, currency)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </Collapsible.Content>
      </li>
    </Collapsible.Root>
  );
}
