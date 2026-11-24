'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { callApi, useAction } from '@/lib/action-client';
import { Button } from '../ui/button';
import { ConfirmDialog } from '../ui/dialog';
import { ErrorSummary, TextArea } from '../ui/form';
import { Notice } from '../ui/notice';

const OUTCOMES = {
  closed: {
    button: 'Close to new applications',
    title: 'Close this vacancy?',
    impact:
      'New applications stop immediately. Everyone who already applied keeps their application and you can keep reviewing them.',
  },
  filled: {
    button: 'Mark as filled',
    title: 'Mark this vacancy as filled?',
    impact:
      'New applications stop and the vacancy shows as filled. Existing applications stay; record each outcome yourself.',
  },
  cancelled: {
    button: 'Cancel vacancy',
    title: 'Cancel this vacancy?',
    impact:
      'The vacancy disappears from Teaching jobs. Every active applicant is told it was cancelled (with your reason) and their application is marked “Vacancy cancelled”, not rejected. This cannot be undone.',
  },
} as const;

export function CloseVacancy({
  institutionId,
  vacancyId,
  version,
}: {
  institutionId: string;
  vacancyId: string;
  version: number;
}) {
  const router = useRouter();
  const [outcome, setOutcome] = useState<keyof typeof OUTCOMES | null>(null);
  const [reason, setReason] = useState('');
  const { run, busy, failure, success } = useAction();
  return (
    <div className="grid gap-3">
      {failure && (
        <ErrorSummary
          message={
            failure.code === 'stale_or_closed'
              ? `${failure.message} Reload the page to see the current state.`
              : failure.message
          }
          fields={failure.fieldErrors}
        />
      )}
      {success && <Notice role="status">{success}</Notice>}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(OUTCOMES) as (keyof typeof OUTCOMES)[]).map((k) => (
          <Button key={k} onClick={() => setOutcome(k)} disabled={busy}>
            {OUTCOMES[k].button}
          </Button>
        ))}
      </div>
      <ConfirmDialog
        open={outcome !== null}
        title={outcome ? OUTCOMES[outcome].title : ''}
        impact={outcome ? OUTCOMES[outcome].impact : ''}
        confirmLabel={outcome ? OUTCOMES[outcome].button : ''}
        busy={busy}
        onClose={() => setOutcome(null)}
        onConfirm={async () => {
          if (!outcome) return;
          const done = await run(
            () =>
              callApi(`school/${institutionId}/jobs/${vacancyId}`, {
                body: { action: 'close', expectedVersion: version, outcome, reason: reason.trim() },
              }),
            'Vacancy updated.',
          );
          setOutcome(null);
          if (done) router.refresh();
        }}
      >
        <TextArea
          label="Reason (recorded; shown to applicants if you cancel)"
          required
          minLength={10}
          maxLength={2000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </ConfirmDialog>
    </div>
  );
}
