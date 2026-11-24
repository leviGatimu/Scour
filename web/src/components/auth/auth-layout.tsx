import type { ReactNode } from 'react';
import { PHOTOS } from '@/lib/imagery';
import { GuideMark } from '../ui/guide';
import { Photo } from '../ui/photo';

/**
 * Auth page composition: the task card, with a quiet brand panel beside it on wide screens. `context` names
 * what the person was doing (a vacancy, a school) so they can see the task will resume.
 */
export function AuthLayout({
  title,
  intro,
  context,
  children,
}: {
  title: string;
  intro?: ReactNode;
  context?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid w-full max-w-[1040px] items-stretch gap-8 lg:grid-cols-[minmax(0,1fr)_440px]">
      <aside className="relative hidden overflow-hidden rounded-[28px] bg-teal-deep lg:block" aria-hidden>
        <Photo photo={PHOTOS.classroomTeacher} fill label={false} decorative priority />
        <div className="absolute inset-0 bg-gradient-to-t from-teal-deep via-teal-deep/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-8 text-white">
          <GuideMark size={72} />
          <p className="max-w-sm font-heading text-2xl leading-snug font-black">
            One account for families, teachers and school staff.
          </p>
        </div>
      </aside>
      <section
        aria-labelledby="auth-title"
        className="grid content-start gap-5 rounded-[24px] border border-line bg-field p-6 shadow-[0_24px_60px_-36px_rgba(16,46,67,0.45)] md:p-9"
      >
        {context && (
          <div className="flex items-start gap-2 rounded-[12px] bg-soft px-3 py-2.5 text-[13px] leading-5 text-teal-dark">
            {context}
          </div>
        )}
        <div>
          <h1 id="auth-title" className="text-[clamp(26px,3vw,32px)]">
            {title}
          </h1>
          {intro && <div className="mt-2 text-sm leading-6 text-muted">{intro}</div>}
        </div>
        {children}
      </section>
    </div>
  );
}
