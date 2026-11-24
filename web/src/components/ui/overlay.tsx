'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Icon } from './icon';

/**
 * Disclosure dropdown (button + panel of links), not an ARIA menu: links stay ordinary tab stops, which is
 * what keyboard and screen-reader users expect for navigation. Closes on Escape, outside click and navigation.
 */
export function Dropdown({
  label,
  button,
  align = 'end',
  width = 'w-72',
  children,
}: {
  /** Accessible name when the visible button content is not descriptive enough. */
  label?: string;
  button: ReactNode;
  align?: 'start' | 'end';
  width?: string;
  children: ReactNode;
}) {
  const path = usePathname();
  // Remember where it was opened: any navigation closes it without an extra state update.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const setOpen = (next: boolean | ((o: boolean) => boolean)) =>
    setOpenOn((cur) => ((typeof next === 'function' ? next(cur === path) : next) ? path : null));
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpenOn(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenOn(null);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-[12px] px-2.5 text-[13px] font-extrabold hover:bg-soft aria-expanded:bg-soft"
      >
        {button}
        <Icon name="chevron" className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div
        id={panelId}
        hidden={!open}
        onClick={(e) => {
          // Any link activation inside the panel closes it, including same-page links.
          if ((e.target as HTMLElement).closest('a')) setOpen(false);
        }}
        className={`absolute top-full z-50 mt-2 ${width} max-w-[calc(100vw-32px)] animate-pop rounded-[16px] border border-line bg-field p-2 shadow-[0_18px_44px_-18px_rgba(16,46,67,0.35)] ${align === 'end' ? 'right-0' : 'left-0'}`}
      >
        {children}
      </div>
    </div>
  );
}

/** One row inside a Dropdown or Drawer list. */
export function MenuHeading({ children }: { children: ReactNode }) {
  return (
    <p className="px-3 pt-2 pb-1 text-[11px] font-extrabold tracking-wide text-muted uppercase">{children}</p>
  );
}

/**
 * Side drawer for mobile navigation on the native modal dialog: the browser traps focus, Escape closes it,
 * and focus returns to the opener. Closes itself after navigation.
 */
export function Drawer({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    if (ref.current?.open) onClose();
    // Only route changes should close it; onClose identity is irrelevant.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-0 h-dvh max-h-dvh w-[min(340px,88vw)] max-w-none animate-slide-in border-0 bg-surface p-0 text-ink backdrop:bg-ink/40"
    >
      <div className="flex min-h-full flex-col">
        <div className="flex min-h-14 items-center justify-between border-b border-line px-4">
          <p id={titleId} className="font-heading text-lg font-black">
            {title}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="grid size-11 place-items-center rounded-[12px] hover:bg-soft"
          >
            <Icon name="close" className="size-5" label="Close menu" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">{children}</div>
      </div>
    </dialog>
  );
}
