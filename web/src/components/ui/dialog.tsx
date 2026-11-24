'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from './button';

/**
 * Native modal dialog: the browser traps focus and handles Escape. Focus returns to the opener on close.
 * Use for confirmations with an impact summary; substantial tasks belong on their own page.
 */
export function Dialog({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      opener.current = document.activeElement;
      d.showModal();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onClose={() => {
        onClose();
        (opener.current as HTMLElement | null)?.focus?.();
      }}
      className="m-auto w-[min(560px,calc(100vw-32px))] rounded-[18px] border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-ink/40"
    >
      <div className="grid gap-4 p-6">
        <h2 id="dialog-title" className="text-xl">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}

/** Confirmation with an explicit impact statement. The confirm action runs only on the explicit button. */
export function ConfirmDialog({
  open,
  title,
  impact,
  confirmLabel,
  busy,
  onConfirm,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  impact: ReactNode;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  return (
    <Dialog open={open} title={title} onClose={onClose}>
      <div className="text-sm leading-6 text-muted">{impact}</div>
      {children}
      <div className="flex flex-wrap justify-end gap-2">
        <Button onClick={onClose} disabled={busy}>
          Go back
        </Button>
        <Button variant="primary" onClick={onConfirm} disabled={busy}>
          {busy ? 'Please wait…' : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
