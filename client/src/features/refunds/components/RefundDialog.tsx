import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { Order } from '@/features/orders/types';
import { Modal } from '@/shared/components/Modal';
import { Steps } from '@/shared/components/Steps';
import { formatDateTime } from '@/shared/lib/format';
import { REFUND_FORM_DEFAULTS, refundFormSchema, type RefundFormInput, type RefundFormValues } from '../schemas/refund-form';
import { useRefundStore } from '../store/refund-store';
import { RefundReviewStep } from './RefundReviewStep';
import { RefundSelectStep } from './RefundSelectStep';

const STEPS = ['Select Items', 'Review'] as const;

/** Render once per page; open it with useRefundStore.getState().open(order). */
export function RefundDialog() {
  const order = useRefundStore((s) => s.order);
  const close = useRefundStore((s) => s.close);

  return (
    <Modal
      open={order !== null}
      onOpenChange={(open) => !open && close()}
      title={order ? `Refund ${order.orderId}` : 'Refund'}
      description={order ? `Placed ${formatDateTime(order.placedAt)} · ${order.currency}` : undefined}
    >
      {/* Keyed by order so the form starts fresh for each order. */}
      {order && <RefundFlow key={order.orderId} order={order} />}
    </Modal>
  );
}

function RefundFlow({ order }: { order: Order }) {
  const step = useRefundStore((s) => s.step);
  // The form lives here, above the steps, so its values survive going Back to change the selection.
  const form = useForm<RefundFormInput, unknown, RefundFormValues>({
    resolver: zodResolver(refundFormSchema),
    defaultValues: REFUND_FORM_DEFAULTS,
  });

  return (
    <>
      <div className="px-5 pt-4">
        <Steps steps={STEPS} current={step === 'select' ? 0 : 1} />
      </div>
      {step === 'select' ? <RefundSelectStep order={order} /> : <RefundReviewStep order={order} form={form} />}
    </>
  );
}
