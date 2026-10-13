import Link from 'next/link';
import type { CostSummaryJson } from '@/domain/matching/cost';
import type { ConstraintOutcome } from '@/domain/matching/evaluate';
import { LEVEL_LABEL, MODE_LABEL, TYPE_LABEL, costHeadline } from '@/lib/format';
import { SelectionControls } from './selection-controls';
import { Icon } from './ui/icon';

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

/** School option card. The landscape header is illustrative; no photograph implies a real campus. */
export function OfferingCard({
  data,
  headingLevel = 'h3',
}: {
  data: OfferingCardData;
  headingLevel?: 'h2' | 'h3';
}) {
  const Heading = headingLevel;
  const cost = costHeadline(data.cost);
  const href = `/schools/${data.slug}?offering=${data.offeringId}`;
  return (
    <article className="flex flex-col overflow-hidden rounded-[16px] border border-line bg-field">
      <div
        aria-hidden
        className="h-16 bg-[linear-gradient(170deg,var(--color-cream)_45%,#9bcfc4_46%,#9bcfc4_68%,var(--color-teal)_69%)]"
      />
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-extrabold tracking-wide text-teal-dark uppercase">
          {TYPE_LABEL[data.institutionType]} · {LEVEL_LABEL[data.level]} · {MODE_LABEL[data.mode]}
        </p>
        <Heading className="mt-1.5 text-lg">
          <Link href={href} className="underline-offset-2 hover:underline">
            {data.institutionName}
          </Link>
        </Heading>
        <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
          <Icon name="pin" className="size-3.5" />
          {data.areaLabel}
        </p>
        <p className="mt-1 text-[13px] text-muted">{data.programmeName}</p>

        <div className="mt-4 rounded-[12px] bg-[#f0f4ee] px-4 py-3">
          <p className="text-xs text-muted">{cost.label}</p>
          <p className="font-heading text-[22px] font-extrabold">{cost.value}</p>
          {cost.note && <p className="text-xs text-warn-ink">{cost.note}. Affordability is not confirmed.</p>}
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
            className="inline-flex min-h-10 items-center gap-1.5 text-[13px] font-extrabold text-teal-dark hover:underline"
          >
            View school <Icon name="arrow" />
            <span className="sr-only">: {data.institutionName}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
