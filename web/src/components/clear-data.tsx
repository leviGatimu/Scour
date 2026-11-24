'use client';
import { useState } from 'react';
import { clearIntent, savePurpose } from '@/lib/intent';
import { clearGuestData } from '@/lib/selection';
import { Button } from './ui/button';
import { Icon } from './ui/icon';

const HELD = [
  ['This tab', 'Your search request and needs (up to 30 minutes), saved schools and comparison.'],
  [
    'This device',
    'A task you were continuing after sign-in (up to 7 days) and your optional starting choice.',
  ],
];

export function ClearData() {
  const [done, setDone] = useState(false);
  return (
    <div className="grid gap-5 rounded-[20px] border border-line bg-field p-6">
      <dl className="grid gap-3">
        {HELD.map(([k, v]) => (
          <div key={k} className="grid gap-0.5 sm:grid-cols-[120px_minmax(0,1fr)]">
            <dt className="text-sm font-bold">{k}</dt>
            <dd className="text-sm leading-6 text-muted">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <Button
          variant="teal"
          onClick={() => {
            clearGuestData();
            clearIntent();
            savePurpose(null);
            setDone(true);
          }}
        >
          <Icon name="close" /> Clear Scour data in this browser
        </Button>
        <p role="status" className="text-sm text-muted">
          {done
            ? 'Cleared. Your request, needs, saved schools, comparison and remembered task are removed.'
            : ''}
        </p>
      </div>
    </div>
  );
}
