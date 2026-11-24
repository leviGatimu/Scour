'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { callApi, useAction } from '@/lib/action-client';
import { Button } from '../ui/button';
import { ErrorSummary, TextArea } from '../ui/form';
import { Notice } from '../ui/notice';

export function ModerationDecision({ versionId, authorIsYou }: { versionId: string; authorIsYou: boolean }) {
  const router = useRouter();
  const [reason, setReason] = useState('');
  const { run, busy, failure, success } = useAction();
  if (authorIsYou)
    return <Notice tone="warn">You wrote this version, so another moderator must review it.</Notice>;
  const decide = async (decision: 'approve' | 'return' | 'reject') => {
    const done = await run(
      () => callApi('admin/vacancies', { body: { versionId, decision, reason: reason.trim() } }),
      decision === 'approve'
        ? 'Approved and published.'
        : decision === 'return'
          ? 'Returned to the school.'
          : 'Rejected.',
    );
    if (done) router.refresh();
  };
  return (
    <div className="grid gap-3">
      {failure && (
        <ErrorSummary
          message={
            failure.code === 'stale_or_closed'
              ? `${failure.message} Reload to see the current queue.`
              : failure.message
          }
          fields={failure.fieldErrors}
        />
      )}
      {success && <Notice role="status">{success}</Notice>}
      <TextArea
        label="Decision reason"
        hint="Recorded with your decision. A returned vacancy shows this reason to the school."
        required
        minLength={10}
        maxLength={2000}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="teal" disabled={busy || reason.trim().length < 10} onClick={() => decide('approve')}>
          Approve and publish
        </Button>
        <Button disabled={busy || reason.trim().length < 10} onClick={() => decide('return')}>
          Return for changes
        </Button>
        <Button disabled={busy || reason.trim().length < 10} onClick={() => decide('reject')}>
          Reject
        </Button>
      </div>
    </div>
  );
}
