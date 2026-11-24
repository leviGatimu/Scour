import Link from 'next/link';
import { Icon } from '../ui/icon';

/** Shown when the person is signed in but lacks the permission for this task. Never names private records. */
export function PermissionNeeded({ task, who }: { task: string; who: string }) {
  return (
    <div className="grid max-w-2xl gap-3 rounded-[18px] border border-line bg-field p-6 md:p-8" role="alert">
      <span className="grid size-11 place-items-center rounded-[12px] bg-soft text-teal-dark">
        <Icon name="lock" className="size-5" />
      </span>
      <h1 className="text-2xl">You don&apos;t have access to {task}</h1>
      <p className="text-sm leading-6 text-muted">
        {who} Permissions are granted separately and checked again on every action, so a shared screen or
        account is not a substitute.
      </p>
      <div className="flex flex-wrap gap-3 pt-1 text-sm font-bold">
        <Link href="/account" className="text-teal-dark underline underline-offset-4">
          Go to your account
        </Link>
        <Link href="/schools" className="text-teal-dark underline underline-offset-4">
          Explore schools
        </Link>
      </div>
    </div>
  );
}

/** Staff decisions need a verified authenticator in this session; this is the step-up prompt. */
export function StepUpNeeded({ returnTo }: { returnTo: string }) {
  return (
    <div
      className="flex max-w-2xl flex-col gap-4 rounded-[18px] border border-[#e5c27a] bg-warn-bg p-6 text-warn-ink sm:flex-row sm:items-start"
      role="alert"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-white/60">
        <Icon name="shield" className="size-5" />
      </span>
      <div className="grid gap-2">
        <h2 className="text-xl text-warn-ink">Verify your authenticator to continue</h2>
        <p className="text-sm leading-6">
          Staff queues and decisions need two-factor authentication in this session. Until then the queues
          stay hidden and the database refuses every staff action.
        </p>
        <Link
          href={`/security?next=${encodeURIComponent(returnTo)}`}
          className="mt-1 inline-flex min-h-11 w-fit items-center gap-2 rounded-[12px] bg-ink px-4 text-[13px] font-extrabold text-white hover:bg-teal-deep"
        >
          Verify now <Icon name="arrow" />
        </Link>
      </div>
    </div>
  );
}
