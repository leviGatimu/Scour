'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { callApi, useAction } from '@/lib/action-client';
import { Button } from '../ui/button';
import { ConfirmDialog } from '../ui/dialog';
import { ErrorSummary, TextArea } from '../ui/form';
import { Notice } from '../ui/notice';

export function WithdrawApplication({
  id,
  version,
  school,
}: {
  id: string;
  version: number;
  school: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const { run, busy, failure, success } = useAction();
  return (
    <div className="grid gap-2">
      {failure && (
        <ErrorSummary
          message={
            failure.code === 'stale_or_closed'
              ? `${failure.message} Reload to see the latest status.`
              : failure.message
          }
        />
      )}
      {success && <Notice role="status">{success}</Notice>}
      <Button variant="danger" onClick={() => setOpen(true)} disabled={busy}>
        Withdraw application
      </Button>
      <ConfirmDialog
        open={open}
        title="Withdraw this application?"
        impact={`${school} will see that you withdrew. You cannot apply to this vacancy again, and your submitted copy stays in its records.`}
        confirmLabel="Withdraw"
        busy={busy}
        onClose={() => setOpen(false)}
        onConfirm={async () => {
          const done = await run(
            () =>
              callApi(`teacher/applications/${id}`, {
                body: { action: 'withdraw', expectedVersion: version, reason: reason.trim() || null },
              }),
            'Application withdrawn.',
          );
          setOpen(false);
          if (done) router.refresh();
        }}
      >
        <TextArea
          label="Reason for the school"
          optional
          maxLength={1000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </ConfirmDialog>
    </div>
  );
}

/** Teacher's own statement about a hire the school reported. Shown separately from the school's report. */
export function ConfirmHire({ id }: { id: string }) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const { run, busy, failure, success } = useAction();
  const send = async (statement: 'confirmed_employment' | 'disputed') => {
    const done = await run(
      () =>
        callApi(`teacher/applications/${id}`, {
          body: { action: 'confirm_hire', statement, note: note.trim() || null },
        }),
      statement === 'confirmed_employment'
        ? 'Thank you. Your confirmation is recorded.'
        : 'Your disagreement is recorded.',
    );
    if (done) router.refresh();
  };
  return (
    <div className="grid gap-3">
      {failure && <ErrorSummary message={failure.message} />}
      {success && <Notice role="status">{success}</Notice>}
      <p className="text-sm leading-6">
        The school reported that it hired you. Is that right? Accepting an offer and starting work are
        separate; confirm only if you are employed in this role.
      </p>
      <TextArea
        label="Note"
        optional
        maxLength={1000}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="teal" disabled={busy} onClick={() => send('confirmed_employment')}>
          Yes, I am employed in this role
        </Button>
        <Button disabled={busy} onClick={() => send('disputed')}>
          No, this is not right
        </Button>
      </div>
    </div>
  );
}
