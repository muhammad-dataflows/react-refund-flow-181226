import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/errors';
import { Button } from '@/shared/components/Button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { useResetOrders } from '../api/orders';

export function ResetDataButton() {
  const [open, setOpen] = useState(false);
  const reset = useResetOrders();

  const changeOpen = (next: boolean) => {
    setOpen(next);
    if (!next) reset.reset();
  };

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Reset Data
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={changeOpen}
        title="Reset data"
        description="This restores every order to the original sample data. All refunds made so far will be removed."
        confirmLabel="Reset data"
        pendingLabel="Resetting…"
        tone="danger"
        onConfirm={() => reset.mutate(undefined, { onSuccess: () => changeOpen(false) })}
        isPending={reset.isPending}
        error={reset.isError ? getErrorMessage(reset.error) : null}
      />
    </>
  );
}
