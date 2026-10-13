import type { ReactNode } from 'react';
import { Icon } from './icon';

type Tone = 'info' | 'warn' | 'error';
const tones: Record<Tone, string> = {
  info: 'border-teal bg-soft text-teal-dark',
  warn: 'border-[#d9a441] bg-warn-bg text-warn-ink',
  error: 'border-[#c8452f] bg-stop-bg text-stop-ink',
};

/** Inline status message. Use role="alert" only for errors that need immediate attention. */
export function Notice({
  tone = 'info',
  title,
  children,
  role,
}: {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  role?: 'alert' | 'status';
}) {
  return (
    <div
      role={role}
      className={`flex gap-3 rounded-r-[12px] border-l-4 px-4 py-3 text-[13px] leading-relaxed ${tones[tone]}`}
    >
      <Icon name={tone === 'info' ? 'info' : 'alert'} className="mt-0.5 size-4" />
      <div>
        {title && <p className="font-extrabold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}
