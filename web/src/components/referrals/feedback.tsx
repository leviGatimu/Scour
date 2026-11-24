'use client';
import { useRouter } from 'next/navigation';
import type { ActionFailure } from '@/lib/action-client';
import { Button } from '../ui/button';
import { ErrorSummary } from '../ui/form';
import { Notice } from '../ui/notice';

/** Failure summary plus a refresh action when the record changed underneath the person. */
export function ActionFeedback({ failure, success }: { failure: ActionFailure | null; success?: string }) {
  const router = useRouter();
  return (
    <>
      {failure && (
        <div className="grid gap-2">
          <ErrorSummary message={failure.message} fields={failure.fieldErrors} />
          {failure.code === 'stale_or_closed' && (
            <Button onClick={() => router.refresh()} className="justify-self-start">
              Refresh to see the current version
            </Button>
          )}
        </div>
      )}
      {success && <Notice role="status">{success}</Notice>}
    </>
  );
}

/** The one-time pass code, large and selectable. It is a lookup aid, never a key to private details. */
export function PassCode({ code }: { code: string }) {
  return (
    <div className="grid gap-2 rounded-[16px] border-2 border-dashed border-teal bg-soft p-5">
      <p className="text-xs font-extrabold tracking-wide text-teal-dark uppercase">Your visit pass</p>
      <p className="font-heading text-[clamp(26px,6vw,38px)] font-black tracking-[0.08em] break-all select-all">
        {code}
      </p>
      <p className="text-sm leading-6">
        Write this down or keep a screenshot now: Scour shows it only once. Show it at the school so they can
        match your visit to this introduction. The code reveals nothing about you to anyone outside the
        school&apos;s admissions team. If you lose it, replace it from your introduction page.
      </p>
    </div>
  );
}
