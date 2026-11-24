'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState, type ReactNode } from 'react';
import { callApi, newKey, useAction } from '@/lib/action-client';
import { Button } from '../ui/button';
import { ConfirmDialog } from '../ui/dialog';
import { ErrorSummary, TextArea } from '../ui/form';
import { Notice } from '../ui/notice';

type Variant = 'primary' | 'secondary' | 'teal' | 'quiet';

/** Failure display shared by staff and billing forms; a stale record gets a concrete refresh instruction. */
export function Failure({
  failure,
}: {
  failure: { message: string; code: string; fieldErrors: { field: string; message: string }[] } | null;
}) {
  if (!failure) return null;
  return (
    <div className="grid gap-2">
      <ErrorSummary message={failure.message} fields={failure.fieldErrors} />
      {(failure.code === 'stale_or_closed' || failure.code === 'duplicate') && (
        <p className="text-xs text-muted">
          Reload this page to see the current record before deciding again.
        </p>
      )}
    </div>
  );
}

/**
 * A form whose success comes from the committed server result. Each form keeps one idempotency key until it
 * succeeds, so a retry after a lost response replays instead of creating a second record.
 */
export function ActionForm({
  path,
  method = 'POST',
  build,
  success,
  submitLabel,
  children,
  variant = 'teal',
  disabled,
  className = 'grid gap-3',
  onDone,
}: {
  path: string;
  method?: 'POST' | 'PUT';
  build: (form: FormData, key: string) => unknown;
  success: string;
  submitLabel: string;
  children?: ReactNode;
  variant?: Variant;
  disabled?: boolean;
  className?: string;
  onDone?: (result: unknown) => void;
}) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [key, setKey] = useState(newKey);
  const { run, busy, failure, success: done } = useAction();
  return (
    <form
      ref={ref}
      className={className}
      onSubmit={async (e) => {
        e.preventDefault();
        const body = build(new FormData(e.currentTarget), key);
        const result = await run(() => callApi(path, { method, body }), success);
        if (result !== undefined) {
          setKey(newKey());
          ref.current?.reset();
          onDone?.(result);
          router.refresh();
        }
      }}
    >
      <Failure failure={failure} />
      {done && <Notice role="status">{done}</Notice>}
      {children}
      <div>
        <Button type="submit" variant={variant} disabled={busy || disabled}>
          {busy ? 'Please wait…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** A consequential action behind a confirmation that states its impact and asks for a reason. */
export function ConfirmAction({
  label,
  title,
  impact,
  confirmLabel,
  path,
  build,
  body,
  success,
  variant = 'secondary',
  reasonLabel = 'Reason (recorded with your name)',
}: {
  label: string;
  title: string;
  impact: ReactNode;
  confirmLabel: string;
  path: string;
  /** Client callers may build the body; server pages pass a plain `body` and the reason is added to it. */
  build?: (reason: string) => unknown;
  body?: Record<string, unknown>;
  success: string;
  variant?: Variant;
  reasonLabel?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const { run, busy, failure, success: done, setFailure } = useAction();
  return (
    <div className="grid gap-2">
      {done && <Notice role="status">{done}</Notice>}
      <div>
        <Button variant={variant} onClick={() => setOpen(true)}>
          {label}
        </Button>
      </div>
      <ConfirmDialog
        open={open}
        title={title}
        impact={impact}
        confirmLabel={confirmLabel}
        busy={busy}
        onClose={() => {
          setOpen(false);
          setFailure(null);
        }}
        onConfirm={async () => {
          const r = await run(
            () => callApi(path, { body: build ? build(reason) : { ...body, reason } }),
            success,
          );
          if (r !== undefined) {
            setOpen(false);
            setReason('');
            router.refresh();
          }
        }}
      >
        <Failure failure={failure} />
        <TextArea
          label={reasonLabel}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          minLength={10}
          maxLength={2000}
          required
        />
      </ConfirmDialog>
    </div>
  );
}

export function str(f: FormData, name: string): string {
  return String(f.get(name) ?? '').trim();
}
export function strOrNull(f: FormData, name: string): string | null {
  const v = str(f, name);
  return v === '' ? null : v;
}
