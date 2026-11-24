'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { callApi, useAction } from '@/lib/action-client';
import { NEXT_STATUSES, TRANSITION_VERB } from '@/domain/recruitment';
import { Button } from '../ui/button';
import { ErrorSummary, TextArea } from '../ui/form';
import { Notice } from '../ui/notice';

/** Opens the applicant's CV through an audited, 60-second link. Pending or failed scans stay closed. */
export function OpenCv({
  documentId,
  applicationId,
  scanStatus,
}: {
  documentId: string;
  applicationId: string;
  scanStatus: string;
}) {
  const { run, busy, failure } = useAction();
  if (scanStatus !== 'clean')
    return (
      <Notice tone="warn">
        {scanStatus === 'rejected'
          ? 'This file failed the safety check and cannot be opened.'
          : 'This CV is waiting for its safety check. It can be opened once it passes.'}
      </Notice>
    );
  return (
    <div className="grid gap-2">
      {failure && <ErrorSummary message={failure.message} />}
      <Button
        variant="teal"
        className="justify-self-start"
        disabled={busy}
        onClick={async () => {
          const r = await run(() =>
            callApi<{ url: string }>(`private-documents/${documentId}?application=${applicationId}`),
          );
          if (r) window.open(r.url, '_blank', 'noopener');
        }}
      >
        {busy ? 'Opening…' : 'Open CV'}
      </Button>
      <p className="text-xs text-muted">Each opening is recorded. The link expires after 60 seconds.</p>
    </div>
  );
}

export function StatusActions({
  applicationId,
  status,
  version,
}: {
  applicationId: string;
  status: string;
  version: number;
}) {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const { run, busy, failure, success } = useAction();
  const [current, setCurrent] = useState({ status, version });
  // A newer server render wins; otherwise keep the result of our own last committed change.
  const live = version > current.version ? { status, version } : current;
  const next = NEXT_STATUSES[live.status] ?? [];
  if (next.length === 0)
    return (
      <p className="text-sm text-muted">No further status changes are available for this application.</p>
    );
  return (
    <div className="grid gap-3">
      {failure && (
        <ErrorSummary
          message={
            failure.code === 'stale_or_closed'
              ? 'This application changed since you opened it (for example, the teacher withdrew). Reload to see the current status.'
              : failure.message
          }
        />
      )}
      {success && <Notice role="status">{success}</Notice>}
      <TextArea
        label="Message to the applicant"
        optional
        hint="Shown to the teacher with the new status. Write actual details only, such as a confirmed interview time."
        maxLength={1000}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        {next.map((to) => (
          <Button
            key={to}
            variant={to === 'rejected' ? 'secondary' : 'teal'}
            disabled={busy}
            onClick={async () => {
              const done = await run(
                () =>
                  callApi(`applications/${applicationId}`, {
                    body: {
                      action: 'transition',
                      expectedVersion: live.version,
                      to,
                      message: message.trim() || null,
                    },
                  }),
                'Status updated.',
              );
              if (done) {
                const v = (done as { version?: number }).version;
                if (typeof v === 'number') setCurrent({ status: to, version: v });
                setMessage('');
                router.refresh();
              }
            }}
          >
            {TRANSITION_VERB[to] ?? to}
          </Button>
        ))}
      </div>
    </div>
  );
}

export function PrivateNote({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const { run, busy, failure, success } = useAction();
  return (
    <form
      className="grid gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const done = await run(
          () => callApi(`applications/${applicationId}`, { body: { action: 'note', note: note.trim() } }),
          'Note saved.',
        );
        if (done) {
          setNote('');
          router.refresh();
        }
      }}
    >
      {failure && <ErrorSummary message={failure.message} />}
      {success && <Notice role="status">{success}</Notice>}
      <TextArea
        label="Add a private note"
        hint="Only your school's hiring staff see notes. The applicant never does."
        required
        maxLength={2000}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <Button type="submit" className="justify-self-start" disabled={busy || !note.trim()}>
        Save note
      </Button>
    </form>
  );
}
