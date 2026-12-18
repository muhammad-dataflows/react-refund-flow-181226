import { useOrderStatuses } from '../api/orders';
import type { OrderStatusFilter as StatusFilter } from '../schemas/order-list-params';

const ALL = 'all';

interface OrderStatusFilterProps {
  value?: StatusFilter;
  onChange: (status: StatusFilter | undefined) => void;
}

export function OrderStatusFilter({ value, onChange }: OrderStatusFilterProps) {
  const { data: options, isPending, isError } = useOrderStatuses();

  return (
    <div className="flex items-center gap-3">
      <label className="flex items-center gap-2 text-sm text-slate-600">
        Status
        <select
          value={value ?? ALL}
          disabled={!options}
          onChange={(e) => onChange(options?.find((option) => option.value === e.target.value)?.value)}
          className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-slate-900 disabled:bg-slate-50 disabled:text-slate-400"
        >
          <option value={ALL}>{isPending ? 'Loading…' : 'All'}</option>
          {options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {isError && (
        <span role="alert" className="text-sm text-rose-600">
          Could not load the statuses.
        </span>
      )}
    </div>
  );
}
