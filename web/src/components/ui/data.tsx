import Link from 'next/link';
import type { ReactNode } from 'react';
import { GuideMark } from './guide';
import { Icon, type IconName } from './icon';
import { Pill } from './pill';

type Tone = 'neutral' | 'teal' | 'ok' | 'warn' | 'stop';

/** A status shown as words first; colour only reinforces it. */
export function StatusPill({
  map,
  value,
}: {
  map: Record<string, { label: string; tone: Tone }>;
  value: string;
}) {
  const s = map[value] ?? { label: value.replaceAll('_', ' '), tone: 'neutral' as const };
  return <Pill tone={s.tone}>{s.label}</Pill>;
}

/** Chronological history. Each entry says what happened, who acted and when. */
export function Timeline({
  items,
  empty = 'Nothing has happened yet.',
}: {
  items: { key: string; title: ReactNode; meta?: ReactNode; body?: ReactNode }[];
  empty?: string;
}) {
  if (items.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ol className="grid gap-0">
      {items.map((i) => (
        <li
          key={i.key}
          className="relative border-l-2 border-line pb-5 pl-5 last:border-transparent last:pb-0"
        >
          <span
            aria-hidden
            className="absolute top-1.5 -left-[7px] size-3 rounded-full border-2 border-surface bg-teal"
          />
          <p className="text-sm font-bold">{i.title}</p>
          {i.meta && <p className="text-xs text-muted">{i.meta}</p>}
          {i.body && <div className="mt-1 text-sm leading-6">{i.body}</div>}
        </li>
      ))}
    </ol>
  );
}

/**
 * Progress through known stages. The current stage is announced; later stages are shown as not reached so
 * nobody reads a pending step as done.
 */
export function Stepper({
  steps,
  label,
}: {
  steps: { label: string; state: 'done' | 'current' | 'todo' | 'stopped'; detail?: ReactNode }[];
  label: string;
}) {
  return (
    <ol aria-label={label} className="grid gap-3 sm:grid-flow-col sm:auto-cols-fr sm:gap-2">
      {steps.map((s, i) => (
        <li
          key={s.label}
          aria-current={s.state === 'current' ? 'step' : undefined}
          className="flex gap-3 sm:block"
        >
          <div className="flex items-center gap-2 sm:mb-2">
            <span
              aria-hidden
              className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-black ${
                s.state === 'done'
                  ? 'bg-teal text-white'
                  : s.state === 'current'
                    ? 'bg-coral text-on-coral'
                    : s.state === 'stopped'
                      ? 'bg-stop-bg text-stop-ink'
                      : 'border border-field-line bg-field text-muted'
              }`}
            >
              {s.state === 'done' ? <Icon name="check" className="size-3.5" /> : i + 1}
            </span>
            <span aria-hidden className="hidden h-0.5 flex-1 rounded bg-line sm:block" />
          </div>
          <div className="min-w-0">
            <p className={`text-sm font-extrabold ${s.state === 'todo' ? 'text-muted' : ''}`}>
              {s.label}
              <span className="sr-only">
                {s.state === 'done'
                  ? ' (done)'
                  : s.state === 'current'
                    ? ' (current)'
                    : s.state === 'stopped'
                      ? ' (stopped)'
                      : ' (not reached)'}
              </span>
            </p>
            {s.detail && <div className="text-xs leading-5 text-muted">{s.detail}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** A table that scrolls inside its own region on small screens instead of overflowing the page. */
export function ScrollTable({
  caption,
  children,
  minWidth = 'min-w-[640px]',
}: {
  caption: string;
  children: ReactNode;
  minWidth?: string;
}) {
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="relative overflow-x-auto rounded-[14px] border border-line bg-field"
    >
      <table
        className={`w-full ${minWidth} border-collapse text-left text-sm [&_td]:border-t [&_td]:border-line [&_td]:px-4 [&_td]:py-3 [&_td]:align-top [&_th]:bg-soft [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-xs [&_th]:font-extrabold [&_th]:tracking-wide [&_th]:text-teal-dark [&_th]:uppercase`}
      >
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

/**
 * Records as linked rows: reflows on any width without a horizontal scroll. Use for queues and lists where
 * each row opens a detail page; use ScrollTable when columns must be compared.
 */
export function RecordList({
  label,
  items,
}: {
  label: string;
  items: {
    key: string;
    href: string;
    title: ReactNode;
    meta?: ReactNode;
    status?: ReactNode;
    aside?: ReactNode;
  }[];
}) {
  return (
    <ul
      aria-label={label}
      className="divide-y divide-line overflow-hidden rounded-[16px] border border-line bg-field"
    >
      {items.map((i) => (
        <li key={i.key}>
          <Link
            href={i.href}
            className="group grid gap-x-4 gap-y-1.5 px-4 py-3.5 hover:bg-soft/60 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center md:px-5"
          >
            <span className="min-w-0">
              <span className="block font-extrabold break-words group-hover:text-teal-dark">{i.title}</span>
              {i.meta && <span className="mt-0.5 block text-xs leading-5 text-muted">{i.meta}</span>}
            </span>
            <span className="flex flex-wrap items-center gap-2 sm:justify-end">
              {i.status}
              {i.aside && <span className="text-xs text-muted">{i.aside}</span>}
              <Icon name="next" className="hidden size-4 text-muted group-hover:text-teal-dark sm:block" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function EmptyState({
  title,
  children,
  action,
  guide = false,
}: {
  title: string;
  children?: ReactNode;
  action?: { href: string; label: string };
  /** Skoo appears only in friendly first-use states, never in finance or review outcomes. */
  guide?: boolean;
}) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[18px] border border-dashed border-field-line bg-field px-6 py-8 sm:flex-row sm:items-center">
      {guide && <GuideMark size={72} tile className="-rotate-3" />}
      <div className="grid justify-items-start gap-2">
        <p className="font-heading text-lg font-black">{title}</p>
        {children && <div className="max-w-xl text-sm leading-6 text-muted">{children}</div>}
        {action && (
          <Link
            href={action.href}
            className="mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-[12px] bg-teal px-4 text-[13px] font-extrabold text-white hover:bg-teal-dark"
          >
            {action.label} <Icon name="arrow" />
          </Link>
        )}
      </div>
    </div>
  );
}

export function Panel({
  title,
  description,
  children,
  actions,
  tone = 'field',
}: {
  title?: string;
  description?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  tone?: 'field' | 'soft' | 'cream';
}) {
  const bg = tone === 'soft' ? 'bg-soft/60' : tone === 'cream' ? 'bg-cream' : 'bg-field';
  return (
    <section className={`grid gap-4 rounded-[18px] border border-line ${bg} p-5 md:p-6`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-lg">{title}</h2>}
            {description && <div className="mt-1 text-sm leading-6 text-muted">{description}</div>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** A secondary task folded away until needed; native details/summary keeps keyboard and AT behaviour. */
export function Disclosure({
  title,
  hint,
  children,
  defaultOpen = false,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen} className="group rounded-[18px] border border-line bg-field">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block font-heading font-black">{title}</span>
          {hint && <span className="block text-xs text-muted">{hint}</span>}
        </span>
        <Icon
          name="chevron"
          className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="grid gap-3 border-t border-line p-5">{children}</div>
    </details>
  );
}

/** Label/value pairs for record facts. */
export function Facts({
  items,
  columns = 2,
}: {
  items: { label: string; value: ReactNode }[];
  columns?: 2 | 3;
}) {
  return (
    <dl className={`grid gap-x-6 gap-y-3 sm:grid-cols-2 ${columns === 3 ? 'lg:grid-cols-3' : ''}`}>
      {items.map((i) => (
        <div key={i.label} className="min-w-0">
          <dt className="text-xs font-bold tracking-wide text-muted uppercase">{i.label}</dt>
          <dd className="mt-0.5 text-sm break-words">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * A task entry on a workspace home: what it is, the live count from the server, and where to go. A null
 * count means the number could not be loaded, which is said rather than shown as zero.
 */
export function TaskCard({
  href,
  icon,
  title,
  count,
  countLabel,
  children,
}: {
  href: string;
  icon: IconName;
  title: string;
  count?: number | null;
  countLabel?: string;
  children?: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-3 rounded-[18px] border border-line bg-field p-5 transition-colors hover:border-teal hover:bg-soft/40"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="grid size-10 place-items-center rounded-[12px] bg-soft text-teal-dark">
          <Icon name={icon} className="size-5" />
        </span>
        {count !== undefined && (
          <span className="text-right">
            <span className="block font-heading text-3xl leading-none font-black">
              {count === null ? '–' : count}
            </span>
            <span className="text-[11px] font-bold text-muted">
              {count === null ? 'Could not load' : countLabel}
            </span>
          </span>
        )}
      </span>
      <span className="font-heading text-lg leading-tight font-black group-hover:text-teal-dark">
        {title}
      </span>
      {children && <span className="text-sm leading-6 text-muted">{children}</span>}
    </Link>
  );
}

/** Link-based tabs: each tab is a real URL so refresh, back and deep links keep the selected view. */
export function LinkTabs({
  label,
  tabs,
}: {
  label: string;
  tabs: { href: string; label: string; current: boolean; count?: number }[];
}) {
  return (
    <nav aria-label={label} className="relative -mx-1 overflow-x-auto">
      <ul className="flex min-w-max gap-1 border-b border-line px-1">
        {tabs.map((t) => (
          <li key={t.href}>
            <Link
              href={t.href}
              aria-current={t.current ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center gap-2 px-3 text-sm font-bold whitespace-nowrap ${
                t.current
                  ? 'text-teal-dark shadow-[inset_0_-3px_0_var(--color-teal)]'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {t.label}
              {t.count !== undefined && (
                <span className="rounded-full bg-soft px-2 text-xs text-teal-dark">{t.count}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Placeholder blocks while data loads; announced once as busy, not read out line by line. */
export function Skeleton({ lines = 3, className = '' }: { lines?: number; className?: string }) {
  return (
    <div aria-busy="true" aria-label="Loading" className={`grid gap-3 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="skeleton h-14" style={{ opacity: 1 - i * 0.15 }} />
      ))}
    </div>
  );
}

/** Previous/next for cursor-paged lists. */
export function Pager({ prev, next, label }: { prev?: string; next?: string; label: string }) {
  if (!prev && !next) return null;
  const cls =
    'inline-flex min-h-11 items-center gap-2 rounded-[12px] border border-line bg-field px-4 text-[13px] font-extrabold hover:bg-soft';
  return (
    <nav aria-label={label} className="flex flex-wrap justify-between gap-3">
      {prev ? (
        <Link href={prev} className={cls}>
          <Icon name="back" /> First page
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={next} className={cls}>
          More results <Icon name="arrow" />
        </Link>
      )}
    </nav>
  );
}
