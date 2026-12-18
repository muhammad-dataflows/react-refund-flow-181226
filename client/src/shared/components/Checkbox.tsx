import { Checkbox as RadixCheckbox } from 'radix-ui';

interface CheckboxProps {
  checked: boolean | 'indeterminate';
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  'aria-label': string;
  id?: string;
}

export function Checkbox({ checked, onCheckedChange, disabled, id, 'aria-label': ariaLabel }: CheckboxProps) {
  return (
    <RadixCheckbox.Root
      id={id}
      checked={checked}
      // Clicking an indeterminate box selects everything, like a native "select all".
      onCheckedChange={(value) => onCheckedChange?.(value === true)}
      disabled={disabled}
      aria-label={ariaLabel}
      className="flex size-4 shrink-0 items-center justify-center rounded border border-slate-400 bg-white text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-50 data-[state=checked]:border-slate-900 data-[state=checked]:bg-slate-900 data-[state=indeterminate]:border-slate-900 data-[state=indeterminate]:bg-slate-900"
    >
      <RadixCheckbox.Indicator>
        {checked === 'indeterminate' ? (
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M4 8h8" strokeLinecap="round" />
          </svg>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  );
}
