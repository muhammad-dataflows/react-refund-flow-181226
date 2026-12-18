import { useHealth } from '../api/health';

export function HomePage() {
  const { data, isPending, isError } = useHealth();

  const apiStatus = isPending ? 'Checking…' : isError ? 'Unreachable' : data.status;

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-semibold text-slate-900">Refund Flow</h1>
      <p className="mt-2 text-slate-600">
        API status: <span data-testid="api-status">{apiStatus}</span>
      </p>
    </main>
  );
}
