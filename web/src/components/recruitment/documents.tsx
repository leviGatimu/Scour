'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { callApi, useAction } from '@/lib/action-client';
import { SCAN_STATUS } from '@/domain/recruitment';
import { Button } from '../ui/button';
import { StatusPill } from '../ui/data';
import { ConfirmDialog } from '../ui/dialog';
import { ErrorSummary } from '../ui/form';
import { Notice } from '../ui/notice';
import { fileSize, type DocumentJson } from './types';

const MAX = 2 * 1024 * 1024;

/** Uploads one CV. The server checks type, size and content; the result's safety status is shown as-is. */
export function CvUpload({
  onUploaded,
}: {
  onUploaded?: (doc: { id: string; name: string; scanStatus: string }) => void;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const { run, busy, failure, setFailure, success } = useAction();
  const [last, setLast] = useState<{ name: string; scanStatus: string } | null>(null);
  return (
    <div className="grid gap-3">
      {failure && <ErrorSummary message={failure.message} />}
      {success && last && (
        <Notice
          role="status"
          tone={last.scanStatus === 'rejected' ? 'error' : last.scanStatus === 'pending' ? 'warn' : 'info'}
        >
          {last.name} uploaded.{' '}
          {last.scanStatus === 'clean'
            ? 'It passed the safety check.'
            : last.scanStatus === 'rejected'
              ? 'It failed the safety check and cannot be sent to schools. Upload a different file.'
              : 'Its safety check is still pending; schools cannot open it until it passes.'}
        </Notice>
      )}
      <label className="grid gap-1.5 text-sm font-bold">
        Upload a CV
        <span className="text-xs font-normal text-muted">
          PDF or Word (.docx), up to 2 MB. Stored privately.
        </span>
        <input
          ref={input}
          type="file"
          name="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          disabled={busy}
          className="min-h-11 px-3 py-2 text-sm font-normal"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (file.size > MAX) {
              setFailure({
                code: 'too_large',
                message: 'Choose a file of 2 MB or less.',
                fieldErrors: [],
                retryable: false,
              });
              e.target.value = '';
              return;
            }
            const form = new FormData();
            form.append('file', file);
            const r = await run(
              () => callApi<{ id: string; name: string; scanStatus: string }>('private-documents', { form }),
              'Uploaded.',
            );
            if (input.current) input.current.value = '';
            if (r) {
              setLast(r);
              onUploaded?.(r);
              router.refresh();
            }
          }}
        />
      </label>
      {busy && (
        <p role="status" className="text-sm text-muted">
          Uploading and checking the file…
        </p>
      )}
    </div>
  );
}

/** The teacher's own CV list: open, check status, remove. */
export function DocumentList({ documents }: { documents: DocumentJson[] }) {
  const router = useRouter();
  const { run, busy, failure } = useAction();
  const [removing, setRemoving] = useState<DocumentJson | null>(null);
  const [notice, setNotice] = useState('');
  if (documents.length === 0) return <p className="text-sm text-muted">No CVs uploaded yet.</p>;
  return (
    <>
      {failure && <ErrorSummary message={failure.message} />}
      {notice && <Notice role="status">{notice}</Notice>}
      <ul className="grid gap-2">
        {documents.map((d) => (
          <li
            key={d.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-line bg-surface px-4 py-3"
          >
            <span className="min-w-0">
              <span className="block text-sm font-bold break-all">{d.name}</span>
              <span className="text-xs text-muted">
                {fileSize(d.byteSize)} · uploaded {new Date(d.createdAt).toLocaleDateString('en-GB')}
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <StatusPill map={SCAN_STATUS} value={d.scanStatus} />
              {d.scanStatus !== 'rejected' && (
                <Button
                  disabled={busy}
                  onClick={async () => {
                    const r = await run(() => callApi<{ url: string }>(`private-documents/${d.id}`));
                    if (r) window.open(r.url, '_blank', 'noopener');
                  }}
                >
                  Open<span className="sr-only"> {d.name}</span>
                </Button>
              )}
              <Button disabled={busy} onClick={() => setRemoving(d)}>
                Remove<span className="sr-only"> {d.name}</span>
              </Button>
            </span>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={removing !== null}
        title="Remove this CV?"
        impact={
          <>
            <strong className="break-all">{removing?.name}</strong> will no longer be offered for new
            applications. If you already sent it with an application, that school keeps access to the
            submitted copy for that application.
          </>
        }
        confirmLabel="Remove CV"
        busy={busy}
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          const r = await run(() =>
            callApi<{ retainedForApplications: boolean }>(`private-documents/${removing.id}`, {
              method: 'DELETE',
            }),
          );
          setRemoving(null);
          if (r) {
            setNotice(
              r.retainedForApplications
                ? 'Removed from your list. The copy inside your submitted applications is kept for those schools.'
                : 'Removed and deleted.',
            );
            router.refresh();
          }
        }}
      />
    </>
  );
}
