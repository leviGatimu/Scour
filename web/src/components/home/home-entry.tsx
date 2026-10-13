'use client';
import { useRouter } from 'next/navigation';
import { useId, useState, type ReactNode } from 'react';
import { MAX_REQUEST_TEXT } from '@/domain/basic-reader';
import type { EducationLevel } from '@/domain/catalogue';
import { emptyNeeds } from '@/domain/needs';
import { LEVELS, LEVEL_LABEL } from '@/lib/format';
import { setHandoff } from '@/lib/search-handoff';
import { Icon } from '../ui/icon';

export interface AreaOption {
  id: string;
  label: string;
}

export function HomeEntry({ areas }: { areas: AreaOption[] }) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const errorId = useId();

  return (
    <div className="mx-auto mt-8 max-w-[790px]">
      <form
        className="flex flex-col gap-2 rounded-[18px] border border-line bg-field p-2 shadow-[0_8px_24px_#123d3514] sm:flex-row sm:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          const value = text.trim();
          if (value.length < 3) {
            setError('Describe the school you need in a few words, or use the choices below.');
            return;
          }
          setHandoff({ kind: 'text', text: value });
          router.push('/search');
        }}
      >
        <label htmlFor="home-request" className="sr-only">
          Describe the school you need
        </label>
        <div className="flex flex-1 items-center gap-3 px-3">
          <Icon name="search" className="size-5 text-muted" />
          <input
            id="home-request"
            maxLength={MAX_REQUEST_TEXT}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError('');
            }}
            placeholder="e.g. a day secondary school in Kigali under 250,000 RWF per term"
            aria-describedby={error ? errorId : undefined}
            aria-invalid={error ? true : undefined}
            className="min-h-12 w-full border-0 bg-transparent text-[15px] outline-none focus:border-0"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[12px] bg-coral px-6 font-extrabold text-on-coral hover:bg-coral-hover"
        >
          Search <Icon name="arrow" />
        </button>
      </form>
      {error && (
        <p id={errorId} role="alert" className="mt-2 text-left text-sm text-stop-ink">
          {error}
        </p>
      )}
      <noscript>
        <p className="mt-3 text-sm">
          Search needs JavaScript. You can still browse the catalogue using the Schools link.
        </p>
      </noscript>
      <PresetNeeds areas={areas} />
    </div>
  );
}

function PresetNeeds({ areas }: { areas: AreaOption[] }) {
  const router = useRouter();
  const [level, setLevel] = useState<EducationLevel>('secondary');
  const [area, setArea] = useState(areas[0]?.id ?? 'anywhere');
  const [budget, setBudget] = useState('250000');
  const period = level === 'university' ? 'per_year' : 'per_term';

  return (
    <form
      aria-label="Start with a few choices"
      className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        setHandoff({
          kind: 'needs',
          needs: {
            ...emptyNeeds(1),
            level,
            area: area === 'anywhere' ? { kind: 'anywhere' } : { kind: 'area', areaId: area },
            budget: budget ? { kind: 'limit', amount: budget, currency: 'RWF', period } : { kind: 'any' },
            // Mode is left unstated on purpose so the search page asks for it rather than assuming.
            mode: null,
          },
        });
        router.push('/search');
      }}
    >
      <PresetSelect label="Location" icon="pin" value={area} onChange={setArea}>
        {areas.map((a) => (
          <option key={a.id} value={a.id}>
            {a.label}
          </option>
        ))}
        <option value="anywhere">Anywhere in Rwanda</option>
      </PresetSelect>
      <PresetSelect
        label={`Budget ${period === 'per_year' ? 'per year' : 'per term'}`}
        icon="file"
        value={budget}
        onChange={setBudget}
      >
        {(level === 'university'
          ? ['1000000', '2000000', '3000000']
          : ['150000', '250000', '350000', '500000']
        ).map((v) => (
          <option key={v} value={v}>
            Up to {Number(v).toLocaleString('en-US')} RWF
          </option>
        ))}
        <option value="">Any budget</option>
      </PresetSelect>
      <PresetSelect
        label="School level"
        icon="school"
        value={level}
        onChange={(v) => {
          setLevel(v as EducationLevel);
          setBudget(v === 'university' ? '1000000' : '250000');
        }}
      >
        {LEVELS.map((l) => (
          <option key={l} value={l}>
            {LEVEL_LABEL[l]}
          </option>
        ))}
      </PresetSelect>
      <button
        type="submit"
        className="inline-flex min-h-[60px] items-center justify-center gap-2 rounded-[12px] border border-line bg-field px-4 text-[13px] font-extrabold hover:bg-soft"
      >
        Use these needs <Icon name="arrow" />
      </button>
    </form>
  );
}

function PresetSelect({
  label,
  icon,
  value,
  onChange,
  children,
}: {
  label: string;
  icon: 'pin' | 'file' | 'school';
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="rounded-[12px] border border-line bg-field px-3 py-1.5 text-left">
      <label htmlFor={id} className="flex items-center gap-1.5 text-[11px] text-muted">
        <Icon name={icon} className="size-3" />
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-8 w-full border-0 bg-transparent px-0 text-[13px] font-bold focus:border-0"
      >
        {children}
      </select>
    </div>
  );
}
