'use client';
import { useState } from 'react';
import { Button } from './ui/button';
import { Icon } from './ui/icon';

const questions = [
  'Confirm the exact campus, programme and intake.',
  'Ask for all compulsory charges, with their currency and period.',
  'Check the published entry minimum and application documents with the school.',
  'Ask about day or boarding arrangements and any support you need.',
  'Confirm who to meet, opening times and how to reach the campus.',
];

/** Printable checklist. It stays only in the open page; nothing is saved or sent. */
export function VisitChecklist() {
  const [checked, setChecked] = useState<string[]>([]);
  return (
    <fieldset className="grid gap-2 rounded-[20px] border border-line bg-field p-5 md:p-6">
      <legend className="px-2 font-heading text-lg font-black">Questions to take with you</legend>
      {questions.map((q) => {
        const on = checked.includes(q);
        return (
          <label
            key={q}
            className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-[12px] px-3 py-2.5 text-sm transition-colors ${on ? 'bg-soft' : 'hover:bg-soft/50'}`}
          >
            <input
              type="checkbox"
              checked={on}
              onChange={(e) =>
                setChecked(e.target.checked ? [...checked, q] : checked.filter((x) => x !== q))
              }
              className="mt-0.5 size-5 shrink-0 accent-[var(--color-teal)]"
            />
            <span className={on ? 'text-muted line-through decoration-teal/50' : ''}>{q}</span>
          </label>
        );
      })}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p role="status" className="text-sm text-muted">
          {checked.length} of {questions.length} prepared · kept only on this page
        </p>
        <Button onClick={() => window.print()}>
          <Icon name="file" /> Print visit questions
        </Button>
      </div>
    </fieldset>
  );
}
