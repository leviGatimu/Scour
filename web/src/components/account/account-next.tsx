'use client';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { clearIntent, readIntent, readPurpose, savePurpose, type Intent, type Purpose } from '@/lib/intent';
import { GuideMark } from '../ui/guide';
import { Icon, type IconName } from '../ui/icon';

export interface NextStep {
  title: string;
  detail: string;
  href: string;
  action: string;
  icon: IconName;
}

const PURPOSES: {
  key: Purpose;
  title: string;
  detail: string;
  href: string;
  icon: IconName;
  step: NextStep;
}[] = [
  {
    key: 'family',
    title: 'Find a school',
    detail: 'Search by area, budget and level, then contact schools through Scour.',
    href: '/schools',
    icon: 'school',
    step: {
      title: 'Find a school that fits',
      detail: 'Start with your area, budget and level. Contact a school when you are ready.',
      href: '/schools',
      action: 'Find a school',
      icon: 'school',
    },
  },
  {
    key: 'teacher',
    title: 'Find a teaching job',
    detail: 'Prepare a private profile and CV, then apply to published vacancies.',
    href: '/teacher/profile',
    icon: 'briefcase',
    step: {
      title: 'Set up your teacher profile',
      detail: 'Add your subjects, levels and a CV once, then apply to vacancies in a few steps.',
      href: '/teacher/profile',
      action: 'Set up your profile',
      icon: 'briefcase',
    },
  },
  {
    key: 'school',
    title: 'Manage my school',
    detail: 'Claim your school. Scour checks your authority before granting access.',
    href: '/workspace',
    icon: 'shield',
    step: {
      title: 'Claim your school',
      detail: 'Tell us your role. Scour checks it independently before any school access is granted.',
      href: '/workspace',
      action: 'Start a claim',
      icon: 'shield',
    },
  },
];

/**
 * The single next step on the account home. A task remembered on this device (from sign-up on a vacancy or
 * school) wins; then the server's suggestion; for a brand-new account, an optional purpose choice. The
 * purpose is a navigation preference only and can be changed at any time.
 */
export function AccountNext({ suggestion, firstUse }: { suggestion: NextStep | null; firstUse: boolean }) {
  const [intent, setIntent] = useState<Intent | null>(null);
  const [purpose, setPurpose] = useState<Purpose | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Device storage is only readable after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIntent(readIntent());
    setPurpose(readPurpose());
    setReady(true);
  }, []);

  if (!ready) return <div className="skeleton h-[148px]" aria-hidden />;

  if (intent)
    return (
      <StepCard
        eyebrow="Continue where you left off"
        step={{
          title: intent.label,
          detail: 'You started this before creating or signing in to your account.',
          href: intent.path,
          action: 'Continue',
          icon: 'arrow',
        }}
        onFollow={clearIntent}
        secondary={
          <button
            type="button"
            onClick={() => {
              clearIntent();
              setIntent(null);
            }}
            className="min-h-11 rounded-[12px] px-3 text-[13px] font-bold text-teal-dark underline-offset-4 hover:underline"
          >
            Not now
          </button>
        }
      />
    );

  if (suggestion) return <StepCard eyebrow="Your next step" step={suggestion} />;

  if (!firstUse) return null;

  const chosen = PURPOSES.find((p) => p.key === purpose);
  if (chosen)
    return (
      <StepCard
        eyebrow="Your next step"
        step={chosen.step}
        secondary={
          <button
            type="button"
            onClick={() => {
              savePurpose(null);
              setPurpose(null);
            }}
            className="min-h-11 rounded-[12px] px-3 text-[13px] font-bold text-teal-dark underline-offset-4 hover:underline"
          >
            Choose something else
          </button>
        }
      />
    );

  return (
    <section aria-labelledby="purpose-h" className="rounded-[22px] border border-line bg-cream p-5 md:p-7">
      <div className="flex items-start gap-4">
        <GuideMark size={64} tile className="hidden -rotate-3 sm:grid" />
        <div>
          <h2 id="purpose-h" className="text-xl md:text-2xl">
            What brings you to Scour?
          </h2>
          <p className="mt-1 text-sm text-muted">
            Optional. It only sets where we point you first; you can do all three with this one account.
          </p>
        </div>
      </div>
      <ul className="mt-5 grid gap-3 md:grid-cols-3">
        {PURPOSES.map((p) => (
          <li key={p.key}>
            <Link
              href={p.href}
              onClick={() => savePurpose(p.key)}
              className="group flex h-full flex-col gap-2 rounded-[16px] border border-line bg-field p-4 transition-colors hover:border-teal"
            >
              <span className="grid size-10 place-items-center rounded-[12px] bg-soft text-teal-dark">
                <Icon name={p.icon} className="size-5" />
              </span>
              <span className="font-heading text-lg font-black group-hover:text-teal-dark">{p.title}</span>
              <span className="text-sm leading-6 text-muted">{p.detail}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function StepCard({
  eyebrow,
  step,
  secondary,
  onFollow,
}: {
  eyebrow: string;
  step: NextStep;
  secondary?: ReactNode;
  onFollow?: () => void;
}) {
  return (
    <section
      aria-labelledby="next-step-h"
      className="flex animate-rise flex-col gap-4 rounded-[22px] bg-teal-deep p-6 text-white md:flex-row md:items-center md:p-7"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-white/10">
        <Icon name={step.icon} className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-extrabold tracking-wide text-[#9bcfc4] uppercase">{eyebrow}</p>
        <h2 id="next-step-h" className="mt-1 text-xl break-words text-white md:text-2xl">
          {step.title}
        </h2>
        <p className="mt-1 text-sm leading-6 text-[#cfe3dc]">{step.detail}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {secondary && <span className="[&_button]:text-white">{secondary}</span>}
        <Link
          href={step.href}
          onClick={onFollow}
          className="inline-flex min-h-12 items-center gap-2 rounded-[12px] bg-coral px-5 text-sm font-extrabold text-on-coral hover:bg-coral-hover"
        >
          {step.action} <Icon name="arrow" />
        </Link>
      </div>
    </section>
  );
}
