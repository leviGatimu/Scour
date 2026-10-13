'use client';
import { useState } from 'react';
import { Button } from './ui/button';
const questions = [
  'Confirm the exact campus, programme and intake.',
  'Ask for all compulsory charges and their currency and period.',
  'Check the published entry minimum and application documents with the school.',
  'Ask about day or boarding arrangements and any support you need.',
  'Confirm who to meet, opening times and how to reach the campus.',
];
export function VisitChecklist() {
  const [checked, setChecked] = useState<string[]>([]);
  return (
    <fieldset className="grid gap-4 rounded-[18px] border border-line bg-field p-5">
      <legend className="px-2 font-bold">Questions to take with you</legend>
      {questions.map((q) => (
        <label key={q} className="flex min-h-11 items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={checked.includes(q)}
            onChange={(e) => setChecked(e.target.checked ? [...checked, q] : checked.filter((x) => x !== q))}
            className="mt-1 size-5 shrink-0"
          />
          <span>{q}</span>
        </label>
      ))}
      <p role="status" className="text-sm text-muted">
        {checked.length} of {questions.length} prepared. This checklist stays only in the open page.
      </p>
      <Button onClick={() => window.print()}>Print visit questions</Button>
    </fieldset>
  );
}
