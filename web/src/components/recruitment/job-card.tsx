import Link from 'next/link';
import { Icon } from '../ui/icon';
import { Pill } from '../ui/pill';
import { LEVEL_LABEL } from '@/lib/format';
import { CONTRACT_LABEL, deadlineText, salaryText, type PublicVacancy } from '@/domain/recruitment';

/** One vacancy in a list. Facts come straight from the published version; nothing is inferred. */
export function JobCard({ job }: { job: Omit<PublicVacancy, 'questions'> }) {
  return (
    <article className="group relative grid gap-4 rounded-[18px] border border-line bg-field p-5 transition-colors hover:border-teal md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-extrabold tracking-wide text-teal-dark uppercase">
            {job.subject} · {LEVEL_LABEL[job.level] ?? job.level}
          </span>
          {!job.open && <Pill tone="neutral">Closed to applications</Pill>}
          {job.synthetic && <Pill tone="warn">Fictional</Pill>}
        </div>
        <h3 className="mt-1.5 text-[19px] leading-snug break-words">
          {/* The whole card is clickable through this link's stretched hit area. */}
          <Link
            href={`/jobs/${job.id}`}
            className="after:absolute after:inset-0 after:rounded-[18px] group-hover:text-teal-dark"
          >
            {job.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm break-words text-muted">
          {job.institution.name}
          {job.campus?.areaName && <> · {job.campus.areaName}</>}
        </p>
        <ul className="mt-3 flex flex-wrap gap-2 text-xs" aria-label="Role facts">
          <li className="rounded-full bg-soft px-2.5 py-1 font-bold text-teal-dark">
            {CONTRACT_LABEL[job.contract] ?? job.contract}
          </li>
          <li className="rounded-full bg-soft px-2.5 py-1 font-bold text-teal-dark">
            Pay: {salaryText(job.salary)}
          </li>
        </ul>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-line pt-3 md:block md:border-0 md:pt-0 md:text-right">
        <p className="text-xs text-muted">
          Apply by
          <span className="block text-sm font-bold text-ink">{deadlineText(job.deadline)}</span>
        </p>
        <span className="mt-2 inline-flex items-center gap-1 text-[13px] font-extrabold text-teal-dark">
          View role <Icon name="arrow" />
        </span>
      </div>
    </article>
  );
}
