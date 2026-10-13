import type { ReactNode } from 'react';

type Tone = 'neutral' | 'teal' | 'ok' | 'warn' | 'stop';
const tones: Record<Tone, string> = {
  neutral: 'bg-[#eff1e9] text-[#4d655c]',
  teal: 'bg-soft text-teal-dark',
  ok: 'bg-ok-bg text-ok-ink',
  warn: 'bg-warn-bg text-warn-ink',
  stop: 'bg-stop-bg text-stop-ink',
};

export function Pill({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1 text-xs font-bold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
