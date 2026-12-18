interface StepsProps {
  steps: readonly string[];
  current: number;
}

export function Steps({ steps, current }: StepsProps) {
  return (
    <ol aria-label="Progress" className="flex items-center gap-2 text-sm">
      {steps.map((label, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'upcoming';
        return (
          <li key={label} aria-current={state === 'current' ? 'step' : undefined} className="flex items-center gap-2">
            {index > 0 && <span aria-hidden="true" className="h-px w-8 bg-slate-300" />}
            <span
              className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold ${
                state === 'upcoming' ? 'bg-slate-100 text-slate-500' : 'bg-slate-900 text-white'
              }`}
            >
              {state === 'done' ? '✓' : index + 1}
            </span>
            <span className={state === 'current' ? 'font-medium text-slate-900' : 'text-slate-500'}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
