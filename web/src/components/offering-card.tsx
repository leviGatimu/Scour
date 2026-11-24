import Link from 'next/link';
import type { EducationLevel } from '@/domain/catalogue';
import type { CostSummaryJson } from '@/domain/matching/cost';
import type { ConstraintOutcome } from '@/domain/matching/evaluate';
import { photoFor } from '@/lib/imagery';
import { LEVEL_LABEL, MODE_LABEL, TYPE_LABEL, costHeadline } from '@/lib/format';
import { SelectionControls } from './selection-controls';
import { Icon } from './ui/icon';
import { Photo } from './ui/photo';

export interface OfferingCardData {
  offeringId: string;
  slug: string;
  institutionName: string;
  institutionType: string;
  level: string;
  mode: string;
  areaLabel: string;
  programmeName: string;
  cost: CostSummaryJson;
  constraints?: ConstraintOutcome[];
}

const OUTCOME_ICON = { met: 'check', not_met: 'close', unknown: 'question' } as const;
const OUTCOME_TEXT = { met: 'Met', not_met: 'Not met', unknown: 'Needs confirmation' } as const;

/**
 * School option card. The photo is illustrative (labelled) and chosen by level, never a claim about the
 * real campus. Cost never shows a missing fee as a number.
 */
export function OfferingCard({
  data,
  headingLevel = 'h3',
  priority = false,
}: {
  data: OfferingCardData;
  headingLevel?: 'h2' | 'h3';
  priority?: boolean;
}) {
  const Heading = headingLevel;
  const cost = costHeadline(data.cost);
  const href = `/schools/${data.slug}?offering=${data.offeringId}`;
  return (
    <article className="group/card flex flex-col overflow-hidden rounded-[18px] border border-line bg-field transition-shadow hover:shadow-[0_18px_40px_-28px_rgba(16,46,67,0.45)]">
      <Link href={href} tabIndex={-1} aria-hidden className="block">
        <Photo
          photo={photoFor(data.level as EducationLevel, data.slug)}
          sizes="(min-width: 1280px) 380px, (min-width: 768px) 45vw, 100vw"
          priority={priority}
          decorative
          className="transition-transform duration-300 group-hover/card:scale-[1.01]"
        />
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-extrabold tracking-wide text-teal-dark uppercase">
          {TYPE_LABEL[data.institutionType]} · {LEVEL_LABEL[data.level]} · {MODE_LABEL[data.mode]}
        </p>
        <Heading className="mt-1.5 text-[19px] leading-snug">
          <Link href={href} className="underline-offset-2 hover:underline">
            {data.institutionName}
          </Link>
        </Heading>
        <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted">
          <Icon name="pin" className="size-3.5" />
          {data.areaLabel}
        </p>
        <p className="mt-0.5 text-[13px] text-muted">{data.programmeName}</p>

        <div className="mt-4 rounded-[12px] bg-soft/70 px-4 py-3">
          <p className="text-xs text-muted">{cost.label}</p>
          <p className="font-heading text-[22px] leading-tight font-black">{cost.value}</p>
          {cost.note && (
            <p className="mt-0.5 text-xs text-warn-ink">{cost.note}. Affordability is not confirmed.</p>
          )}
        </div>

        {data.constraints && data.constraints.length > 0 && (
          <ul className="mt-4 space-y-1.5 text-[13px]" aria-label="How this option meets your needs">
            {data.constraints.map((c) => (
              <li key={c.need} className="flex items-start gap-2">
                <Icon
                  name={OUTCOME_ICON[c.outcome]}
                  className={`mt-0.5 size-4 ${c.outcome === 'met' ? 'text-teal' : c.outcome === 'unknown' ? 'text-warn-ink' : 'text-stop-ink'}`}
                />
                <span>
                  <span className="sr-only">{OUTCOME_TEXT[c.outcome]}: </span>
                  {c.message}
                  {c.priority === 'preference' && <span className="text-muted"> (preference)</span>}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 [margin-top:max(1rem,auto)]">
          <SelectionControls
            compact
            option={{ offeringId: data.offeringId, slug: data.slug, name: data.institutionName }}
          />
          <Link
            href={href}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] px-2 text-[13px] font-extrabold text-teal-dark hover:bg-soft"
          >
            View <Icon name="arrow" />
            <span className="sr-only"> {data.institutionName}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
