import { create } from 'zustand';
import type { Order } from '@/features/orders/types';
import { EMPTY_SELECTION, type RefundSelection, toggleAddon, toggleAll, toggleDeliveryFee, toggleLine, toggleUnit } from '../lib/refund-selection';

export type RefundStep = 'select' | 'review';

interface RefundState {
  order: Order | null;
  step: RefundStep;
  selection: RefundSelection;
  open: (order: Order) => void;
  close: () => void;
  goToStep: (step: RefundStep) => void;
  setAll: (selected: boolean) => void;
  setLine: (lineId: string, selected: boolean) => void;
  setUnit: (unitId: string, selected: boolean) => void;
  setAddon: (unitId: string, addonId: string, selected: boolean) => void;
  setDeliveryFee: (selected: boolean) => void;
}

const initial = { order: null, step: 'select' as const, selection: EMPTY_SELECTION };

export const useRefundStore = create<RefundState>()((set, get) => ({
  ...initial,
  open: (order) => set({ ...initial, order }),
  close: () => set(initial),
  goToStep: (step) => set({ step }),
  setAll: (selected) => {
    const { order, selection } = get();
    if (order) set({ selection: toggleAll(order, selection, selected) });
  },
  setLine: (lineId, selected) => {
    const { order, selection } = get();
    const item = order?.items.find((i) => i.lineId === lineId);
    if (item) set({ selection: toggleLine(item.units, selection, selected) });
  },
  setUnit: (unitId, selected) => set({ selection: toggleUnit(get().selection, unitId, selected) }),
  setAddon: (unitId, addonId, selected) => set({ selection: toggleAddon(get().selection, unitId, addonId, selected) }),
  setDeliveryFee: (selected) => set({ selection: toggleDeliveryFee(get().selection, selected) }),
}));
