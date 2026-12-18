import { ModalBody, ModalFooter } from '@/shared/components/Modal';
import { Button } from '@/shared/components/Button';
import { Checkbox } from '@/shared/components/Checkbox';
import { formatMoney } from '@/shared/lib/format';
import type { Order } from '@/features/orders/types';
import { calculateRefundAmount, isFullRefund, isSelectionEmpty } from '../lib/refund-selection';
import { useRefundStore } from '../store/refund-store';
import { RefundItemList } from './RefundItemList';

export function RefundSelectStep({ order }: { order: Order }) {
  const selection = useRefundStore((s) => s.selection);
  const setAll = useRefundStore((s) => s.setAll);
  const setLine = useRefundStore((s) => s.setLine);
  const setUnit = useRefundStore((s) => s.setUnit);
  const setAddon = useRefundStore((s) => s.setAddon);
  const setDeliveryFee = useRefundStore((s) => s.setDeliveryFee);
  const goToStep = useRefundStore((s) => s.goToStep);

  const full = isFullRefund(order, selection);

  return (
    <>
      <ModalBody>
        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5">
          <Checkbox checked={full} onCheckedChange={setAll} aria-label="Select All" />
          <span className="text-sm font-medium text-slate-900">Select All</span>
          <span className="text-xs text-slate-500">(full refund)</span>
        </label>

        <RefundItemList
          order={order}
          selection={selection}
          mode="select"
          onLineChange={setLine}
          onUnitChange={setUnit}
          onAddonChange={setAddon}
          onDeliveryFeeChange={setDeliveryFee}
        />
      </ModalBody>

      <ModalFooter>
        <div className="text-sm text-slate-600">
          Refund total{' '}
          <span data-testid="refund-total" className="text-base font-semibold text-slate-900 tabular-nums">
            {formatMoney(calculateRefundAmount(order, selection), order.currency)}
          </span>
          {full && <span className="ml-2 rounded-full bg-slate-900 px-2 py-0.5 text-xs font-medium text-white">Full refund</span>}
        </div>
        <Button className="ml-auto" disabled={isSelectionEmpty(selection)} onClick={() => goToStep('review')}>
          Next
        </Button>
      </ModalFooter>
    </>
  );
}
