'use client';
import { useRef } from 'react';
import { Icon } from './ui/icon';

interface Route {
  id: string;
  kind: 'phone' | 'email' | 'website';
  label: string;
  value: string;
  reviewedOn: string;
}

function hrefFor(r: Route): string | null {
  if (r.kind === 'email') return `mailto:${r.value}`;
  if (r.kind === 'phone') return `tel:${r.value.replace(/[^\d+]/g, '')}`;
  return /^https:\/\//.test(r.value) ? r.value : null;
}

/**
 * Reviewed contact routes behind an explicit confirmation (FR09). Opening a route is not an enquiry,
 * booking or enrolment. In the synthetic environment no real contact action exists.
 */
export function ContactAction({
  routes,
  schoolName,
  synthetic,
}: {
  routes: Route[];
  schoolName: string;
  synthetic: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  if (routes.length === 0) {
    return (
      <p className="rounded-[12px] bg-warn-bg px-4 py-3 text-xs leading-5 text-warn-ink">
        No reviewed contact route is published for this campus yet. Scour only shows contacts that have been
        checked.
      </p>
    );
  }
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[12px] border border-line bg-field text-[13px] font-extrabold hover:bg-soft"
      >
        School&apos;s own contact details
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="contact-title"
        className="m-auto w-[min(92vw,520px)] rounded-[18px] border border-line bg-surface p-0 text-ink backdrop:bg-ink/40"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id="contact-title" className="text-xl">
              Before you contact {schoolName}
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="grid size-11 place-items-center rounded-[12px] hover:bg-soft"
              aria-label="Close"
            >
              <Icon name="close" />
            </button>
          </div>
          <p className="mt-3 text-sm">
            Ask the school to confirm current fees, available places and entry requirements. Scour doesn’t
            send messages for you, and opening a contact is not a booking or an application.
          </p>
          <ul className="mt-4 space-y-3">
            {routes.map((r) => {
              const href = hrefFor(r);
              return (
                <li key={r.id} className="rounded-[12px] border border-line p-3 text-sm">
                  <p className="font-bold">{r.label}</p>
                  <p className="break-all text-muted">{r.value}</p>
                  <p className="text-xs text-muted">Reviewed {r.reviewedOn}</p>
                  {synthetic ? (
                    <p className="mt-2 text-xs font-bold text-warn-ink">
                      Demo profile: this is not a real contact and cannot be opened.
                    </p>
                  ) : (
                    href && (
                      <a
                        href={href}
                        rel="noopener noreferrer"
                        target={r.kind === 'website' ? '_blank' : undefined}
                        className="mt-2 inline-flex items-center gap-1 font-extrabold text-teal-dark hover:underline"
                      >
                        Open {r.kind === 'website' ? 'website' : r.kind} <Icon name="external" />
                      </a>
                    )
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </dialog>
    </>
  );
}
