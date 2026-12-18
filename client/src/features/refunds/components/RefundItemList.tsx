import { itemIconUrl } from '@/features/orders/api/item-icon';
import { itemTotal } from '@/features/orders/lib/order-totals';
import type { Addon, Order, OrderItem, OrderUnit } from '@/features/orders/types';
import { Checkbox } from '@/shared/components/Checkbox';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { formatMoney } from '@/shared/lib/format';
import { isAddonRefundable, isAddonSelected, isDeliveryFeeRefundable, isFullRefund, isLockedAddon, isUnitRefundable, isUnitSelected, lineCheckState, lineHasRefundable, lineRefundAmount, type RefundSelection } from '../lib/refund-selection';

interface RefundItemListProps {
  order: Order;
  selection: RefundSelection;
  /** "select" shows every line with checkboxes; "summary" shows only what is selected, read-only. */
  mode: 'select' | 'summary';
  onLineChange?: (lineId: string, selected: boolean) => void;
  onUnitChange?: (unitId: string, selected: boolean) => void;
  onAddonChange?: (unitId: string, addonId: string, selected: boolean) => void;
  onDeliveryFeeChange?: (selected: boolean) => void;
}

const CheckboxSlot = () => <span aria-hidden="true" className="size-4 shrink-0" />;

const greyedOut = (refunded: boolean) => (refunded ? 'bg-slate-50 opacity-60' : 'bg-white');

export function RefundItemList({
  order,
  selection,
  mode,
  onLineChange,
  onUnitChange,
  onAddonChange,
  onDeliveryFeeChange,
}: RefundItemListProps) {
  const selectable = mode === 'select';
  const full = isFullRefund(order, selection);
  const money = (amount: number) => formatMoney(amount, order.currency);

  const addonInRefund = (unit: OrderUnit, addon: Addon) =>
    isAddonSelected(selection, unit.unitId, addon.addonId) || (full && isLockedAddon(unit, addon));

  const unitHasSelection = (unit: OrderUnit) =>
    isUnitSelected(selection, unit.unitId) || unit.addons.some((a) => addonInRefund(unit, a));

  const visibleUnits = (item: OrderItem) => (selectable ? item.units : item.units.filter(unitHasSelection));

  const visibleAddons = (unit: OrderUnit) =>
    selectable
      ? unit.addons
      : isUnitSelected(selection, unit.unitId)
        ? unit.addons.filter((a) => a.status === 'paid')
        : unit.addons.filter((a) => addonInRefund(unit, a));

  // The summary only refunds part of an item, so it shows that part's amount rather than the item's full total.
  const lineAmount = (item: OrderItem) =>
    selectable ? itemTotal(item) : lineRefundAmount(order, item, selection);

  const lines = order.items.filter((item) => visibleUnits(item).length > 0);
  const showDeliveryFee = selectable ? order.deliveryFee > 0 || order.deliveryFeeStatus === 'refunded' : selection.deliveryFee;

  return (
    <ul aria-label={selectable ? 'Refundable items' : 'Items to refund'} className="space-y-3">
      {lines.map((item) => {
        const lineRefunded = selectable && !lineHasRefundable(item.units);
        return (
          <li key={item.lineId} className={`rounded-lg border border-slate-200 ${greyedOut(lineRefunded)}`}>
            <div className="flex items-center gap-3 border-b border-slate-100 px-3 py-2">
              {selectable && lineHasRefundable(item.units) ? (
                <Checkbox
                  checked={lineCheckState(item.units, selection)}
                  onCheckedChange={(selected) => onLineChange?.(item.lineId, selected)}
                  aria-label={`Refund all of ${item.name}`}
                />
              ) : (
                selectable && <CheckboxSlot />
              )}
              <img src={itemIconUrl(item.name)} alt="" width={20} height={20} className="size-5" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{item.name}</span>
              <span className="text-sm font-medium text-slate-900 tabular-nums">{money(lineAmount(item))}</span>
            </div>

            <ul aria-label={`Units of ${item.name}`} className="divide-y divide-slate-100">
              {visibleUnits(item).map((unit) => {
                const unitSelected = isUnitSelected(selection, unit.unitId);
                return (
                  <li
                    key={unit.unitId}
                    className={`space-y-1.5 py-2 pr-3 ${selectable ? 'pl-10' : 'pl-3'} last:rounded-b-lg ${greyedOut(selectable && !lineRefunded && unit.status === 'refunded')}`}
                  >
                    <div className="flex items-center gap-3">
                      {selectable && isUnitRefundable(unit) ? (
                        <Checkbox
                          checked={unitSelected}
                          onCheckedChange={(selected) => onUnitChange?.(unit.unitId, selected)}
                          aria-label={`Refund unit ${unit.unitId}`}
                        />
                      ) : (
                        selectable && <CheckboxSlot />
                      )}
                      <span className="font-mono text-xs text-slate-600">{unit.unitId}</span>
                      {selectable ? (
                        <StatusBadge status={unit.status} />
                      ) : (
                        !unitSelected && <span className="text-xs text-slate-500">Add-ons only</span>
                      )}
                      {(selectable || unitSelected) && (
                        <span className="ml-auto text-sm text-slate-700 tabular-nums">{money(item.unitPrice)}</span>
                      )}
                    </div>

                    {visibleAddons(unit).length > 0 && (
                      <ul aria-label={`Add-ons of ${unit.unitId}`} className="space-y-1.5">
                        {visibleAddons(unit).map((addon) => (
                          <li
                            key={addon.addonId}
                            // A refunded unit already fades its add-ons.
                            className={`flex items-center gap-3 ${selectable ? 'pl-7' : 'pl-4'} ${selectable && addon.status === 'refunded' && unit.status === 'paid' ? 'opacity-60' : ''}`}
                          >
                            {selectable && addon.status === 'paid' ? (
                              <Checkbox
                                checked={addonInRefund(unit, addon)}
                                // A selected unit refunds all its add-ons, so they can't be unticked on their own.
                                disabled={unitSelected || !isAddonRefundable(unit, addon)}
                                onCheckedChange={(selected) => onAddonChange?.(unit.unitId, addon.addonId, selected)}
                                aria-label={`Refund ${addon.name} on ${unit.unitId}`}
                              />
                            ) : (
                              selectable && <CheckboxSlot />
                            )}
                            <span className="text-xs text-slate-600">+ {addon.name}</span>
                            {selectable && <StatusBadge status={addon.status} />}
                            <span className="ml-auto text-xs text-slate-600 tabular-nums">
                              {money(addon.unitPrice)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}

      {showDeliveryFee && (
        <li
          className={`flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 ${greyedOut(selectable && order.deliveryFeeStatus === 'refunded')}`}
        >
          {selectable && isDeliveryFeeRefundable(order) ? (
            <Checkbox
              checked={selection.deliveryFee}
              onCheckedChange={(selected) => onDeliveryFeeChange?.(selected)}
              aria-label="Refund delivery fee"
            />
          ) : (
            selectable && <CheckboxSlot />
          )}
          <span aria-hidden="true">🚚</span>
          <span className="text-sm text-slate-700">Delivery fee</span>
          {selectable && <StatusBadge status={order.deliveryFeeStatus} />}
          <span className="ml-auto text-sm text-slate-700 tabular-nums">{money(order.deliveryFee)}</span>
        </li>
      )}
    </ul>
  );
}
