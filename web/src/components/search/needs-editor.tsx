'use client';
// Structured needs form. It edits the same canonical needs the sentence reader produces, so guided and
// sentence entry always reach the same matching contract (FR02). Every change is an explicit user action.
import { useId, useState, type ReactNode } from 'react';
import type { EducationLevel, InstitutionType, TeachingLanguage } from '@/domain/catalogue';
import type { CanonicalNeeds, ClarificationField, NeedPriority } from '@/domain/needs';
import { MAX_UNSUPPORTED_NEEDS, MAX_UNSUPPORTED_NEED_LENGTH } from '@/domain/needs';
import { LANGUAGE_LABEL, LEVELS, LEVEL_LABEL, TYPE_LABEL } from '@/lib/format';
import { Icon } from '../ui/icon';

export interface AreaChoice {
  id: string;
  label: string;
  kind: 'province' | 'district';
}

type Patch = Partial<Omit<CanonicalNeeds, 'needsVersion' | 'partialAcknowledgedForVersion'>>;

export function NeedsEditor({
  needs,
  areas,
  missing,
  fieldErrors,
  budgetHint,
  resetKey,
  onChange,
}: {
  needs: CanonicalNeeds;
  /** Changes only when needs are replaced from outside (a new sentence was read, or state restored). */
  resetKey: number;
  areas: AreaChoice[];
  missing: ClarificationField[];
  fieldErrors: Record<string, string>;
  budgetHint: { amount: string; currency: 'RWF' | 'USD' } | null;
  onChange: (patch: Patch) => void;
}) {
  const isMissing = (f: ClarificationField) => missing.includes(f);
  return (
    <div className="@container grid gap-4">
      <fieldset className="grid gap-4 rounded-[16px] border border-line bg-field p-4 @xl:grid-cols-2">
        <legend className="px-1 font-heading text-base font-black">Where your next chapter starts</legend>
        <Field label="Education level" missing={isMissing('level')} error={fieldErrors.level}>
          {(id, describedBy) => (
            <select
              id={id}
              aria-describedby={describedBy}
              value={needs.level ?? ''}
              onChange={(e) => onChange({ level: (e.target.value || null) as EducationLevel | null })}
              className="min-h-11 w-full px-3"
            >
              <option value="">Choose a level</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {LEVEL_LABEL[l]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Area" missing={isMissing('area')} error={fieldErrors.area}>
          {(id, describedBy) => (
            <select
              id={id}
              aria-describedby={describedBy}
              value={needs.area ? (needs.area.kind === 'anywhere' ? 'anywhere' : needs.area.areaId) : ''}
              onChange={(e) => {
                const v = e.target.value;
                onChange({
                  area:
                    v === '' ? null : v === 'anywhere' ? { kind: 'anywhere' } : { kind: 'area', areaId: v },
                });
              }}
              className="min-h-11 w-full px-3"
            >
              <option value="">Choose an area</option>
              <option value="anywhere">Anywhere in Rwanda</option>
              <optgroup label="Provinces and Kigali City">
                {areas
                  .filter((a) => a.kind === 'province')
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Districts">
                {areas
                  .filter((a) => a.kind === 'district')
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
              </optgroup>
            </select>
          )}
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 rounded-[16px] border border-line bg-field p-4 @xl:grid-cols-2">
        <legend className="px-1 font-heading text-base font-black">Budget and everyday life</legend>
        <BudgetField
          // Local draft fields reset only on external replacement, never while the visitor is typing.
          key={resetKey}
          budget={needs.budget}
          hint={budgetHint}
          missing={isMissing('budget')}
          error={fieldErrors.budget}
          level={needs.level}
          onChange={(budget) => onChange({ budget })}
        />
        <div className="grid gap-4">
          <Field label="Day or boarding" missing={isMissing('mode')} error={fieldErrors.mode}>
            {(id, describedBy) => (
              <select
                id={id}
                aria-describedby={describedBy}
                value={needs.mode ?? ''}
                onChange={(e) => onChange({ mode: (e.target.value || null) as CanonicalNeeds['mode'] })}
                className="min-h-11 w-full px-3"
              >
                <option value="">Choose one</option>
                <option value="day">Day school</option>
                <option value="boarding">Boarding</option>
                <option value="any">Either day or boarding</option>
              </select>
            )}
          </Field>
          {needs.mode && needs.mode !== 'any' && (
            <PriorityChoice
              name="mode-priority"
              value={needs.modePriority}
              onChange={(modePriority) => onChange({ modePriority })}
            />
          )}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 rounded-[16px] border border-line bg-field p-4 @xl:grid-cols-2">
        <legend className="px-1 font-heading text-base font-black">What else matters</legend>
        <div>
          <p className="text-sm font-bold" id="types-label">
            Type of institution <span className="font-normal text-muted">(optional)</span>
          </p>
          <div role="group" aria-labelledby="types-label" className="mt-2 flex flex-wrap gap-2">
            {(Object.keys(TYPE_LABEL) as InstitutionType[]).map((t) => {
              const values = needs.institutionTypes?.values ?? [];
              const checked = values.includes(t);
              return (
                <label
                  key={t}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-line px-3 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const next = checked ? values.filter((v) => v !== t) : [...values, t];
                      onChange({
                        institutionTypes: next.length
                          ? { values: next, priority: needs.institutionTypes?.priority ?? 'preference' }
                          : null,
                      });
                    }}
                    className="size-4 accent-teal"
                  />
                  {TYPE_LABEL[t]}
                </label>
              );
            })}
          </div>
          {needs.institutionTypes && (
            <div className="mt-2">
              <PriorityChoice
                name="type-priority"
                value={needs.institutionTypes.priority}
                onChange={(priority) =>
                  onChange({ institutionTypes: { ...needs.institutionTypes!, priority } })
                }
              />
            </div>
          )}
        </div>
        <div className="grid gap-2">
          <Field label="Teaching language (optional)">
            {(id) => (
              <select
                id={id}
                value={needs.teachingLanguage?.value ?? ''}
                onChange={(e) =>
                  onChange({
                    teachingLanguage: e.target.value
                      ? {
                          value: e.target.value as TeachingLanguage,
                          priority: needs.teachingLanguage?.priority ?? 'preference',
                        }
                      : null,
                  })
                }
                className="min-h-11 w-full px-3"
              >
                <option value="">No preference</option>
                {Object.entries(LANGUAGE_LABEL).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {needs.teachingLanguage && (
            <PriorityChoice
              name="language-priority"
              value={needs.teachingLanguage.priority}
              onChange={(priority) =>
                onChange({ teachingLanguage: { ...needs.teachingLanguage!, priority } })
              }
            />
          )}
        </div>
        <OtherNeeds
          values={needs.unsupportedNeeds}
          onChange={(unsupportedNeeds) => onChange({ unsupportedNeeds })}
        />
      </fieldset>
    </div>
  );
}

function Field({
  label,
  missing = false,
  error,
  children,
}: {
  label: string;
  missing?: boolean;
  error?: string;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}) {
  const id = useId();
  const msgId = `${id}-msg`;
  const message = error ?? (missing ? 'Needed before we can search.' : null);
  return (
    <div>
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <div className={`mt-1.5 ${message ? '[&_select]:border-[#c8452f] [&_input]:border-[#c8452f]' : ''}`}>
        {children(id, message ? msgId : undefined)}
      </div>
      {message && (
        <p id={msgId} className="mt-1 flex items-center gap-1 text-xs font-bold text-stop-ink">
          <Icon name="alert" className="size-3.5" />
          {message}
        </p>
      )}
    </div>
  );
}

function PriorityChoice({
  name,
  value,
  onChange,
}: {
  name: string;
  value: NeedPriority;
  onChange: (v: NeedPriority) => void;
}) {
  return (
    <div role="radiogroup" aria-label="How important is this?" className="flex flex-wrap gap-3 text-xs">
      {(
        [
          ['essential', 'Must have'],
          ['preference', 'Nice to have'],
        ] as const
      ).map(([v, label]) => (
        <label key={v} className="inline-flex min-h-8 items-center gap-1.5">
          <input
            type="radio"
            name={name}
            checked={value === v}
            onChange={() => onChange(v)}
            className="accent-teal"
          />
          {label}
        </label>
      ))}
    </div>
  );
}

function BudgetField({
  budget,
  hint,
  missing,
  error,
  level,
  onChange,
}: {
  budget: CanonicalNeeds['budget'];
  hint: { amount: string; currency: 'RWF' | 'USD' } | null;
  missing: boolean;
  error?: string;
  level: EducationLevel | null;
  onChange: (b: CanonicalNeeds['budget']) => void;
}) {
  const limit = budget?.kind === 'limit' ? budget : null;
  const [anyBudget, setAnyBudget] = useState(budget?.kind === 'any');
  const [amount, setAmount] = useState(limit?.amount ?? hint?.amount ?? '');
  const [currency, setCurrency] = useState<'RWF' | 'USD'>(limit?.currency ?? hint?.currency ?? 'RWF');
  const [period, setPeriod] = useState<'' | 'per_term' | 'per_year'>(limit?.period ?? '');
  const amountId = useId();
  const msgId = `${amountId}-msg`;

  const commit = (next: {
    any?: boolean;
    amount?: string;
    currency?: 'RWF' | 'USD';
    period?: '' | 'per_term' | 'per_year';
  }) => {
    const a = next.any ?? anyBudget;
    const am = (next.amount ?? amount).replace(/[,\s]/g, '');
    const cu = next.currency ?? currency;
    const pe = next.period ?? period;
    if (a) return onChange({ kind: 'any' });
    // Only a complete amount + period is a budget. Anything less stays unstated and is asked for (BR01).
    if (/^\d{1,15}(\.\d{1,3})?$/.test(am) && pe)
      return onChange({ kind: 'limit', amount: am, currency: cu, period: pe });
    onChange(null);
  };

  const needsPeriod = !anyBudget && amount && !period;
  const message =
    error ??
    (needsPeriod ? 'Is this per term or per year?' : missing ? 'Needed before we can search.' : null);

  return (
    <div>
      <label htmlFor={amountId} className="text-sm font-bold">
        Most you can pay for compulsory costs
      </label>
      <div className="mt-1.5 grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input
          id={amountId}
          inputMode="decimal"
          autoComplete="off"
          disabled={anyBudget}
          value={amount}
          aria-describedby={message ? msgId : undefined}
          aria-invalid={message ? true : undefined}
          onChange={(e) => {
            setAmount(e.target.value);
            commit({ amount: e.target.value });
          }}
          placeholder={level === 'university' ? 'e.g. 1,000,000' : 'e.g. 250,000'}
          className={`min-h-11 w-full px-3 ${message ? 'border-[#c8452f]' : ''}`}
        />
        <select
          aria-label="Currency"
          disabled={anyBudget}
          value={currency}
          onChange={(e) => {
            const v = e.target.value as 'RWF' | 'USD';
            setCurrency(v);
            commit({ currency: v });
          }}
          className="min-h-11 px-2"
        >
          <option value="RWF">RWF</option>
          <option value="USD">USD</option>
        </select>
        <select
          aria-label="Budget period"
          disabled={anyBudget}
          value={period}
          onChange={(e) => {
            const v = e.target.value as '' | 'per_term' | 'per_year';
            setPeriod(v);
            commit({ period: v });
          }}
          className="col-span-2 min-h-11 px-2 sm:col-span-1"
        >
          <option value="">Per term or year?</option>
          <option value="per_term">per term</option>
          <option value="per_year">per year</option>
        </select>
      </div>
      <label className="mt-2 inline-flex min-h-8 items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={anyBudget}
          onChange={(e) => {
            setAnyBudget(e.target.checked);
            commit({ any: e.target.checked });
          }}
          className="size-4 accent-teal"
        />
        Any budget — show costs but don’t filter by them
      </label>
      {message && (
        <p id={msgId} className="mt-1 flex items-center gap-1 text-xs font-bold text-stop-ink">
          <Icon name="alert" className="size-3.5" />
          {message}
        </p>
      )}
      <p className="mt-1 text-xs text-muted">
        Scour never converts between term and year or between currencies.
      </p>
    </div>
  );
}

function OtherNeeds({ values, onChange }: { values: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = useState('');
  const id = useId();
  const full = values.length >= MAX_UNSUPPORTED_NEEDS;
  return (
    <div className="md:col-span-2">
      <label htmlFor={id} className="text-sm font-bold">
        Anything else?{' '}
        <span className="font-normal text-muted">Scour can’t check these yet, but keeps them in view.</span>
      </label>
      {values.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {values.map((v) => (
            <li
              key={v}
              className="inline-flex items-center gap-1 rounded-[8px] bg-warn-bg py-1 pr-1 pl-2.5 text-xs font-bold text-warn-ink"
            >
              {v}
              <button
                type="button"
                onClick={() => onChange(values.filter((x) => x !== v))}
                className="grid size-7 place-items-center rounded-[6px] hover:bg-white/60"
                aria-label={`Remove “${v}”`}
              >
                <Icon name="close" className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex gap-2">
        <input
          id={id}
          value={draft}
          maxLength={MAX_UNSUPPORTED_NEED_LENGTH}
          disabled={full}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={full ? 'You have added the maximum' : 'e.g. learning support, sports, meals'}
          className="min-h-11 flex-1 px-3"
        />
        <button
          type="button"
          onClick={add}
          disabled={full || !draft.trim()}
          className="min-h-11 rounded-[12px] border border-line px-4 text-sm font-extrabold hover:bg-soft disabled:opacity-50"
        >
          Add
        </button>
      </div>
    </div>
  );

  function add() {
    const v = draft.trim();
    if (!v || full || values.some((x) => x.toLowerCase() === v.toLowerCase())) return;
    onChange([...values, v]);
    setDraft('');
  }
}
