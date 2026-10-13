'use client';
import { useState } from 'react';
import { comparison, shortlist, type AddResult, type SelectedOption } from '@/lib/selection';
import { Icon } from './ui/icon';

const COMPARE_MESSAGES: Record<AddResult, string> = {
  added: 'Added to comparison.',
  already: 'Already in your comparison.',
  full: 'You can compare three options at a time. Remove one first; your current three are kept.',
};

/** Save and Compare are separate actions (blueprint interaction contract). */
export function SelectionControls({
  option,
  compact = false,
}: {
  option: SelectedOption;
  compact?: boolean;
}) {
  const saved = shortlist.use().some((o) => o.offeringId === option.offeringId);
  const compared = comparison.use().some((o) => o.offeringId === option.offeringId);
  const [message, setMessage] = useState('');

  const size = compact ? 'min-h-10 px-3 text-xs' : 'min-h-11 px-4 text-[13px]';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={saved}
        onClick={() => {
          if (saved) {
            shortlist.remove(option.offeringId);
            setMessage('Removed from your shortlist.');
          } else {
            const r = shortlist.add(option);
            setMessage(
              r === 'full'
                ? 'Your shortlist holds 20 options. Remove one to save another.'
                : 'Saved to your shortlist.',
            );
          }
        }}
        className={`inline-flex items-center gap-1.5 rounded-[12px] border font-extrabold ${size} ${saved ? 'border-teal bg-soft text-teal-dark' : 'border-line bg-surface hover:bg-soft'}`}
      >
        <Icon name="heart" />
        {saved ? 'Saved' : 'Save'}
        <span className="sr-only"> {option.name}</span>
      </button>
      <button
        type="button"
        aria-pressed={compared}
        onClick={() => {
          if (compared) {
            comparison.remove(option.offeringId);
            setMessage('Removed from comparison.');
          } else {
            setMessage(COMPARE_MESSAGES[comparison.add(option)]);
          }
        }}
        className={`inline-flex items-center gap-1.5 rounded-[12px] border font-extrabold ${size} ${compared ? 'border-teal bg-soft text-teal-dark' : 'border-line bg-surface hover:bg-soft'}`}
      >
        <Icon name="compare" />
        {compared ? 'In comparison' : 'Compare'}
        <span className="sr-only"> {option.name}</span>
      </button>
      <p role="status" aria-live="polite" className="w-full text-xs text-muted empty:hidden">
        {message}
      </p>
    </div>
  );
}
