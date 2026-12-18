import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { getOrder, saveOrder } from '../orders/orders.store.js';
import { applyRefund, planRefund, RefundError } from './refund-calculation.js';
import { REFUND_CHANNEL_OPTIONS, REFUND_REASON_OPTIONS } from './refunds.options.js';
import { formatIssues, refundRequestSchema } from './refunds.schemas.js';
import type { Refund } from './refunds.types.js';

export function listRefundReasons(_req: Request, res: Response) {
  res.json({ data: REFUND_REASON_OPTIONS });
}

export function listRefundChannels(_req: Request, res: Response) {
  res.json({ data: REFUND_CHANNEL_OPTIONS });
}

export function createRefund(req: Request, res: Response) {
  const parsed = refundRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: `Invalid request: ${formatIssues(parsed.error)}` });
    return;
  }

  const { orderId, unitIds, addons, deliveryFee, reason, remarks, channel } = parsed.data;
  const order = getOrder(orderId);
  if (!order) {
    res.status(404).json({ error: `Order ${orderId} not found` });
    return;
  }

  let plan;
  try {
    plan = planRefund(order, { unitIds, addons, deliveryFee });
  } catch (error) {
    if (error instanceof RefundError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    throw error;
  }

  const updatedOrder = applyRefund(order, plan);
  saveOrder(updatedOrder);

  const refund: Refund = {
    refundId: `RF-${randomUUID().slice(0, 8).toUpperCase()}`,
    orderId,
    type: plan.full ? 'full' : 'partial',
    unitIds: plan.unitIds,
    addons: plan.addons,
    deliveryFee: plan.deliveryFee,
    amount: plan.amount,
    currency: order.currency,
    reason,
    ...(remarks ? { remarks } : {}),
    channel,
    createdAt: new Date().toISOString(),
  };

  res.status(201).json({ data: { refund, order: updatedOrder } });
}
