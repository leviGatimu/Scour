'use client';
import { useState } from 'react';
import { clearGuestData } from '@/lib/selection';
import { Button } from './ui/button';

export function ClearData() {
  const [done, setDone] = useState(false);
  return (
    <div>
      <Button
        variant="teal"
        onClick={() => {
          clearGuestData();
          setDone(true);
        }}
      >
        Clear this tab’s Scour data
      </Button>
      <p role="status" className="mt-2 text-sm text-muted">
        {done ? 'Cleared: your request, needs, shortlist and comparison in this tab have been removed.' : ''}
      </p>
    </div>
  );
}
