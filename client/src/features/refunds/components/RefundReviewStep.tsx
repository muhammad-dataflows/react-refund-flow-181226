import { useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { Order } from '@/features/orders/types';
import { getErrorMessage } from '@/shared/api/errors';
import { labelOf, type SelectOption } from '@/shared/api/types';
import { Button } from '@/shared/components/Button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { ModalBody, ModalFooter } from '@/shared/components/Modal';
import { formatMoney } from '@/shared/lib/format';
import { useToastStore } from '@/shared/store/toast-store';
import { useCreateRefund, useRefundChannels, useRefundReasons } from '../api/refunds';
import { calculateRefundAmount, isFullRefund, toRefundRequest } from '../lib/refund-selection';
import { REMARKS_MAX_LENGTH, type RefundFormInput, type RefundFormValues } from '../schemas/refund-form';
import { useRefundStore } from '../store/refund-store';
import { RefundItemList } from './RefundItemList';

const FORM_ID = 'refund-details-form';

const fieldClass =
  'mt-1 block h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-slate-900 aria-invalid:border-rose-500';

interface RefundReviewStepProps {
  order: Order;
  form: UseFormReturn<RefundFormInput, unknown, RefundFormValues>;
}

export function RefundReviewStep({ order, form }: RefundReviewStepProps) {
  const selection = useRefundStore((s) => s.selection);
  const goToStep = useRefundStore((s) => s.goToStep);
  const close = useRefundStore((s) => s.close);
  const showToast = useToastStore((s) => s.showToast);
  const reasons = useRefundReasons();
  const channels = useRefundChannels();
  const refund = useCreateRefund();
  const [confirmed, setConfirmed] = useState<RefundFormValues | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = form;
  const reason = watch('reason');
  const remarks = watch('remarks');

  const amount = formatMoney(calculateRefundAmount(order, selection), order.currency);
  const full = isFullRefund(order, selection);

  const openConfirm = handleSubmit((values) => {
    refund.reset();
    setConfirmed(values);
  });

  const submitRefund = () => {
    if (!confirmed) return;
    const channel = labelOf(channels.data, confirmed.channel);
    refund.mutate(toRefundRequest(order, selection, confirmed), {
      onSuccess: () => {
        setConfirmed(null);
        close();
        showToast({
          title: 'Refund successful',
          description: `${amount} refunded to ${channel} for order ${order.orderId}.`,
        });
      },
    });
  };

  return (
    <>
      <ModalBody>
        <section aria-labelledby="refund-summary-heading" className="space-y-3">
          <h3 id="refund-summary-heading" className="text-sm font-semibold text-slate-900">
            Refund summary
          </h3>
          <RefundItemList order={order} selection={selection} mode="summary" />
          <dl className="space-y-1 rounded-lg bg-slate-50 px-3 py-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Refund type</dt>
              <dd className="font-medium text-slate-900">{full ? 'Full refund' : 'Partial refund'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Refund amount</dt>
              <dd data-testid="refund-amount" className="text-base font-semibold text-slate-900 tabular-nums">
                {amount}
              </dd>
            </div>
          </dl>
        </section>

        <form id={FORM_ID} onSubmit={openConfirm} noValidate className="space-y-4">
          <div>
            <label htmlFor="refund-reason" className="text-sm font-medium text-slate-900">
              Reason
            </label>
            <select
              id="refund-reason"
              {...register('reason')}
              aria-invalid={Boolean(errors.reason)}
              aria-describedby={errors.reason ? 'refund-reason-error' : undefined}
              className={fieldClass}
            >
              <option value="" disabled>
                {reasons.isPending ? 'Loading…' : 'Select a reason'}
              </option>
              <Options options={reasons.data} />
            </select>
            <OptionsError name="reasons" query={reasons} />
            {errors.reason && (
              <p id="refund-reason-error" className="mt-1 text-xs text-rose-600">
                {errors.reason.message}
              </p>
            )}
          </div>

          {reason === 'other' && (
            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="refund-remarks" className="text-sm font-medium text-slate-900">
                  Remarks
                </label>
                <span className="text-xs text-slate-500 tabular-nums">
                  {remarks.length}/{REMARKS_MAX_LENGTH}
                </span>
              </div>
              <input
                id="refund-remarks"
                type="text"
                maxLength={REMARKS_MAX_LENGTH}
                placeholder="Tell us what went wrong"
                {...register('remarks')}
                aria-invalid={Boolean(errors.remarks)}
                aria-describedby={errors.remarks ? 'refund-remarks-error' : undefined}
                className={fieldClass}
              />
              {errors.remarks && (
                <p id="refund-remarks-error" className="mt-1 text-xs text-rose-600">
                  {errors.remarks.message}
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="refund-channel" className="text-sm font-medium text-slate-900">
              Channel
            </label>
            <select
              id="refund-channel"
              {...register('channel')}
              aria-invalid={Boolean(errors.channel)}
              aria-describedby={errors.channel ? 'refund-channel-error' : undefined}
              className={fieldClass}
            >
              <option value="" disabled>
                {channels.isPending ? 'Loading…' : 'Select a channel'}
              </option>
              <Options options={channels.data} />
            </select>
            <OptionsError name="channels" query={channels} />
            {errors.channel && (
              <p id="refund-channel-error" className="mt-1 text-xs text-rose-600">
                {errors.channel.message}
              </p>
            )}
          </div>
        </form>
      </ModalBody>

      <ModalFooter>
        <Button variant="secondary" onClick={() => goToStep('select')}>
          Back
        </Button>
        <Button type="submit" form={FORM_ID} className="ml-auto">
          Confirm
        </Button>
      </ModalFooter>

      <ConfirmDialog
        open={confirmed !== null}
        onOpenChange={(open) => !open && setConfirmed(null)}
        title="Confirm refund"
        description={
          confirmed && (
            <>
              <p>
                You are about to refund <strong className="text-slate-900">{amount}</strong> for order{' '}
                <strong className="text-slate-900">{order.orderId}</strong>.
              </p>
              <p className="mt-2">
                Reason: <strong className="text-slate-900">{labelOf(reasons.data, confirmed.reason)}</strong>
                {confirmed.reason === 'other' && ` (${confirmed.remarks})`}
              </p>
              <p className="mt-1">
                Channel: <strong className="text-slate-900">{labelOf(channels.data, confirmed.channel)}</strong>
              </p>
            </>
          )
        }
        confirmLabel="Confirm refund"
        pendingLabel="Refunding…"
        tone="danger"
        onConfirm={submitRefund}
        isPending={refund.isPending}
        error={refund.isError ? getErrorMessage(refund.error) : null}
      />
    </>
  );
}

function Options({ options }: { options?: SelectOption[] }) {
  return options?.map((option) => (
    <option key={option.value} value={option.value}>
      {option.label}
    </option>
  ));
}

function OptionsError({ name, query }: { name: string; query: { isError: boolean; error: unknown; refetch: () => unknown } }) {
  if (!query.isError) return null;
  return (
    <p role="alert" className="mt-1 text-xs text-rose-600">
      Could not load the {name}: {getErrorMessage(query.error)}{' '}
      <button type="button" onClick={() => query.refetch()} className="font-medium underline">
        Try again
      </button>
    </p>
  );
}
