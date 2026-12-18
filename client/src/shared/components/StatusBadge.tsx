const TONES: Record<string, string> = {
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  refunded: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  partially_refunded: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

const toLabel = (status: string) => {
  const words = status.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export function StatusBadge({ status }: { status: string }) {
  const tone = TONES[status] ?? TONES.cancelled;
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${tone}`}>
      {toLabel(status)}
    </span>
  );
}
