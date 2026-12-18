import type { Addon, Order, OrderItem, OrderUnit } from '@/features/orders/types';
import { fromCents, toCents } from '@/shared/lib/money';
import type { RefundFormValues } from '../schemas/refund-form';
import type { RefundRequest } from '../types';

/**
 * Selected units refund all their add-ons, so an add-on key is only kept for add-ons
 * chosen on their own (their unit is not in unitIds).
 */
export interface RefundSelection {
  unitIds: string[];
  addonKeys: string[];
  deliveryFee: boolean;
}

export type CheckState = boolean | 'indeterminate';

export const EMPTY_SELECTION: RefundSelection = { unitIds: [], addonKeys: [], deliveryFee: false };

export const addonKey = (unitId: string, addonId: string) => `${unitId}:${addonId}`;

const parseAddonKey = (key: string) => {
  const [unitId, addonId] = key.split(':');
  return { unitId, addonId };
};

const unitsOf = (order: Order) => order.items.flatMap((item) => item.units);

export const isUnitRefundable = (unit: OrderUnit) => unit.status === 'paid';

/**
 * Add-ons left paid on a refunded unit (e.g. ORD-10482 L2-2) can't be refunded on their own;
 * a full refund takes them too (see isLockedAddon).
 */
export const isAddonRefundable = (unit: OrderUnit, addon: Addon) => isUnitRefundable(unit) && addon.status === 'paid';

export const isLockedAddon = (unit: OrderUnit, addon: Addon) => !isUnitRefundable(unit) && addon.status === 'paid';

export const isDeliveryFeeRefundable = (order: Order) => order.deliveryFeeStatus === 'paid' && order.deliveryFee > 0;

export const isUnitSelected = (selection: RefundSelection, unitId: string) => selection.unitIds.includes(unitId);

export const isAddonSelected = (selection: RefundSelection, unitId: string, addonId: string) =>
  isUnitSelected(selection, unitId) || selection.addonKeys.includes(addonKey(unitId, addonId));

// Selecting every paid unit refunds everything refundable: add-ons come with their unit.
const refundableUnitIds = (units: OrderUnit[]) => units.filter(isUnitRefundable).map((unit) => unit.unitId);

function stateOf(selection: RefundSelection, units: OrderUnit[], includeDeliveryFee: boolean): CheckState {
  const unitIds = new Set(units.map((unit) => unit.unitId));

  const all =
    refundableUnitIds(units).every((id) => isUnitSelected(selection, id)) &&
    (!includeDeliveryFee || selection.deliveryFee);
  const any =
    selection.unitIds.some((id) => unitIds.has(id)) ||
    selection.addonKeys.some((key) => unitIds.has(parseAddonKey(key).unitId)) ||
    (includeDeliveryFee && selection.deliveryFee);

  return all ? true : any ? 'indeterminate' : false;
}

function setUnits(selection: RefundSelection, units: OrderUnit[], selected: boolean): RefundSelection {
  const unitIds = new Set(units.map((unit) => unit.unitId));
  const cleared = {
    unitIds: selection.unitIds.filter((id) => !unitIds.has(id)),
    addonKeys: selection.addonKeys.filter((key) => !unitIds.has(parseAddonKey(key).unitId)),
  };
  if (!selected) return { ...selection, ...cleared };

  return { ...selection, unitIds: [...cleared.unitIds, ...refundableUnitIds(units)], addonKeys: cleared.addonKeys };
}

export const lineHasRefundable = (units: OrderUnit[]) => units.some(isUnitRefundable);

export const hasRefundable = (order: Order) => lineHasRefundable(unitsOf(order)) || isDeliveryFeeRefundable(order);

export const orderCheckState = (order: Order, selection: RefundSelection) =>
  stateOf(selection, unitsOf(order), isDeliveryFeeRefundable(order));

export const lineCheckState = (units: OrderUnit[], selection: RefundSelection) => stateOf(selection, units, false);

export const isSelectionEmpty = (selection: RefundSelection) =>
  !selection.unitIds.length && !selection.addonKeys.length && !selection.deliveryFee;

export const isFullRefund = (order: Order, selection: RefundSelection) =>
  hasRefundable(order) && orderCheckState(order, selection) === true;

export function toggleAll(order: Order, selection: RefundSelection, selected: boolean): RefundSelection {
  return { ...setUnits(selection, unitsOf(order), selected), deliveryFee: selected && isDeliveryFeeRefundable(order) };
}

export const toggleLine = (units: OrderUnit[], selection: RefundSelection, selected: boolean) =>
  setUnits(selection, units, selected);

export function toggleUnit(selection: RefundSelection, unitId: string, selected: boolean): RefundSelection {
  return {
    ...selection,
    unitIds: selected ? [...new Set([...selection.unitIds, unitId])] : selection.unitIds.filter((id) => id !== unitId),
    addonKeys: selection.addonKeys.filter((key) => parseAddonKey(key).unitId !== unitId),
  };
}

export function toggleAddon(selection: RefundSelection, unitId: string, addonId: string, selected: boolean): RefundSelection {
  const key = addonKey(unitId, addonId);
  return {
    ...selection,
    addonKeys: selected ? [...new Set([...selection.addonKeys, key])] : selection.addonKeys.filter((k) => k !== key),
  };
}

export const toggleDeliveryFee = (selection: RefundSelection, selected: boolean): RefundSelection => ({
  ...selection,
  deliveryFee: selected,
});

/** Must match the server's calculation in server/src/features/refunds/refund-calculation.ts. */
function amountOf(order: Order, selection: RefundSelection, includeLocked: boolean): number {
  let cents = selection.deliveryFee ? toCents(order.deliveryFee) : 0;

  for (const item of order.items) {
    for (const unit of item.units) {
      if (isUnitSelected(selection, unit.unitId)) {
        cents += toCents(item.unitPrice);
        // Add-ons refunded earlier were already paid back; only the paid ones are owed.
        for (const addon of unit.addons) if (addon.status === 'paid') cents += toCents(addon.unitPrice);
      } else {
        for (const addon of unit.addons) {
          const chosen = selection.addonKeys.includes(addonKey(unit.unitId, addon.addonId));
          if (chosen || (includeLocked && isLockedAddon(unit, addon))) cents += toCents(addon.unitPrice);
        }
      }
    }
  }
  return fromCents(cents);
}

export const calculateRefundAmount = (order: Order, selection: RefundSelection) =>
  amountOf(order, selection, isFullRefund(order, selection));

/** One item's share of the refund. Whether locked add-ons count depends on the whole order, not the item. */
export const lineRefundAmount = (order: Order, item: OrderItem, selection: RefundSelection) =>
  amountOf({ ...order, items: [item] }, { ...selection, deliveryFee: false }, isFullRefund(order, selection));

export function toRefundRequest(order: Order, selection: RefundSelection, form: RefundFormValues): RefundRequest {
  const details = {
    orderId: order.orderId,
    reason: form.reason,
    channel: form.channel,
    ...(form.reason === 'other' ? { remarks: form.remarks } : {}),
  };
  if (isFullRefund(order, selection)) return details;

  return {
    ...details,
    unitIds: selection.unitIds,
    addons: selection.addonKeys.map(parseAddonKey),
    deliveryFee: selection.deliveryFee,
  };
}
