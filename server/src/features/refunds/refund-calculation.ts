import { fromCents, toCents } from '../../shared/money.js';
import type { Order, OrderStatus } from '../orders/orders.types.js';
import type { AddonRef, RefundSelection } from './refunds.types.js';

export class RefundError extends Error {
  constructor(
    readonly status: 400 | 404 | 409,
    message: string,
  ) {
    super(message);
  }
}

/**
 * What a refund will change. `addons` holds only add-ons refunded on their own:
 * add-ons of a unit in `unitIds` are refunded with the unit and not listed again.
 */
export interface RefundPlan {
  unitIds: string[];
  addons: AddonRef[];
  deliveryFee: boolean;
  amount: number;
  full: boolean;
}

const addonKey = (ref: AddonRef) => `${ref.unitId}:${ref.addonId}`;

const allUnits = (order: Order) => order.items.flatMap((item) => item.units.map((unit) => ({ item, unit })));

export function isFullRefundRequest(selection: RefundSelection): boolean {
  return selection.unitIds === undefined && selection.addons === undefined && selection.deliveryFee === undefined;
}

/**
 * Ignored: a zero delivery fee, so a free-delivery order can still become fully refunded, and locked
 * add-ons (see lockedAddons), which are left only until the refund that clears everything else.
 */
export function deriveOrderStatus(order: Order): OrderStatus {
  const statuses = [
    ...allUnits(order).flatMap(({ unit }) =>
      unit.status === 'refunded' ? [unit.status] : [unit.status, ...unit.addons.map((addon) => addon.status)],
    ),
    ...(order.deliveryFee > 0 ? [order.deliveryFeeStatus] : []),
  ];
  // A partly refunded order stays completed; the client shows its refunded amount separately.
  return statuses.every((status) => status === 'refunded') ? 'refunded' : 'completed';
}

// Paid units bring their add-ons with them, and add-ons on a refunded unit can't be refunded.
/**
 * Paid add-ons left on a refunded unit (e.g. ORD-10482 L2-2). They can't be refunded on their own,
 * but the refund that clears everything else takes them too, so a full refund equals the order total.
 */
function lockedAddons(order: Order): AddonRef[] {
  return allUnits(order)
    .filter(({ unit }) => unit.status === 'refunded')
    .flatMap(({ unit }) =>
      unit.addons.filter((addon) => addon.status === 'paid').map((addon) => ({ unitId: unit.unitId, addonId: addon.addonId })),
    );
}

function everythingRefundable(order: Order): Omit<RefundPlan, 'amount' | 'full'> {
  return {
    unitIds: allUnits(order)
      .filter(({ unit }) => unit.status === 'paid')
      .map(({ unit }) => unit.unitId),
    addons: lockedAddons(order),
    deliveryFee: order.deliveryFeeStatus === 'paid',
  };
}

function coversEverythingElse(order: Order, plan: Omit<RefundPlan, 'amount' | 'full'>): boolean {
  const unitIds = new Set(plan.unitIds);
  const allUnitsCovered = allUnits(order).every(({ unit }) => unit.status === 'refunded' || unitIds.has(unit.unitId));
  const deliveryCovered = order.deliveryFeeStatus === 'refunded' || order.deliveryFee === 0 || plan.deliveryFee;
  return allUnitsCovered && deliveryCovered;
}

function validateSelection(order: Order, selection: RefundSelection): Omit<RefundPlan, 'amount' | 'full'> {
  if (!selection.unitIds?.length && !selection.addons?.length && !selection.deliveryFee) {
    throw new RefundError(400, 'Select at least one unit, add-on or the delivery fee');
  }

  const units = new Map(allUnits(order).map((entry) => [entry.unit.unitId, entry.unit]));

  const unitIds = [...new Set(selection.unitIds ?? [])];
  for (const unitId of unitIds) {
    const unit = units.get(unitId);
    if (!unit) throw new RefundError(400, `Unit ${unitId} is not in order ${order.orderId}`);
    if (unit.status === 'refunded') throw new RefundError(409, `Unit ${unitId} is already refunded`);
  }

  const addons = new Map<string, AddonRef>();
  for (const ref of selection.addons ?? []) {
    const unit = units.get(ref.unitId);
    const addon = unit?.addons.find((a) => a.addonId === ref.addonId);
    if (!addon) throw new RefundError(400, `Add-on ${ref.addonId} on unit ${ref.unitId} is not in order ${order.orderId}`);
    if (addon.status === 'refunded') {
      throw new RefundError(409, `Add-on ${ref.addonId} on unit ${ref.unitId} is already refunded`);
    }
    if (unit?.status === 'refunded') {
      throw new RefundError(409, `Unit ${ref.unitId} is already refunded, so its add-ons cannot be refunded`);
    }
    if (!unitIds.includes(ref.unitId)) addons.set(addonKey(ref), { unitId: ref.unitId, addonId: ref.addonId });
  }

  if (selection.deliveryFee && order.deliveryFeeStatus === 'refunded') {
    throw new RefundError(409, 'Delivery fee is already refunded');
  }

  return { unitIds, addons: [...addons.values()], deliveryFee: Boolean(selection.deliveryFee) };
}

function amountOf(order: Order, plan: Omit<RefundPlan, 'amount' | 'full'>): number {
  const unitIds = new Set(plan.unitIds);
  const addonKeys = new Set(plan.addons.map(addonKey));
  let cents = plan.deliveryFee ? toCents(order.deliveryFee) : 0;

  for (const { item, unit } of allUnits(order)) {
    if (unitIds.has(unit.unitId)) {
      cents += toCents(item.unitPrice);
      // Add-ons refunded earlier were already paid back; only the paid ones are owed.
      for (const addon of unit.addons) if (addon.status === 'paid') cents += toCents(addon.unitPrice);
    } else {
      for (const addon of unit.addons) {
        if (addonKeys.has(addonKey({ unitId: unit.unitId, addonId: addon.addonId }))) cents += toCents(addon.unitPrice);
      }
    }
  }
  return fromCents(cents);
}

export function applyRefund(order: Order, plan: Pick<RefundPlan, 'unitIds' | 'addons' | 'deliveryFee'>): Order {
  const unitIds = new Set(plan.unitIds);
  const addonKeys = new Set(plan.addons.map(addonKey));

  const updated: Order = {
    ...order,
    deliveryFeeStatus: plan.deliveryFee ? 'refunded' : order.deliveryFeeStatus,
    items: order.items.map((item) => ({
      ...item,
      units: item.units.map((unit) => {
        const unitRefunded = unitIds.has(unit.unitId);
        return {
          ...unit,
          status: unitRefunded ? 'refunded' : unit.status,
          addons: unit.addons.map((addon) =>
            unitRefunded || addonKeys.has(addonKey({ unitId: unit.unitId, addonId: addon.addonId }))
              ? { ...addon, status: 'refunded' }
              : { ...addon },
          ),
        };
      }),
    })),
  };
  return { ...updated, status: deriveOrderStatus(updated) };
}

export function planRefund(order: Order, selection: RefundSelection): RefundPlan {
  if (order.status === 'cancelled') {
    throw new RefundError(409, `Order ${order.orderId} is cancelled and cannot be refunded`);
  }

  const fullRequest = isFullRefundRequest(selection);
  let plan = fullRequest ? everythingRefundable(order) : validateSelection(order, selection);
  if (!fullRequest && coversEverythingElse(order, plan)) {
    plan = { ...plan, addons: [...plan.addons, ...lockedAddons(order)] };
  }

  if (fullRequest && !plan.unitIds.length && !plan.addons.length && !plan.deliveryFee) {
    throw new RefundError(409, `Order ${order.orderId} is already fully refunded`);
  }

  return {
    ...plan,
    amount: amountOf(order, plan),
    full: deriveOrderStatus(applyRefund(order, plan)) === 'refunded',
  };
}
