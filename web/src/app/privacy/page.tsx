import type { Metadata } from 'next';
import { Notice } from '@/components/ui/notice';
import { PageHeading } from '@/components/ui/page-heading';

export const metadata: Metadata = { title: 'Privacy & your data' };

const FLOWS = [
  [
    'Your request text',
    'Sent to Scour’s server only to read your needs, then discarded. It is not stored in a database, written to logs, or put in links. This tab can restore it for up to 30 minutes. Expired values are discarded on the next read. The open form keeps your current input until you leave or clear it in Settings.',
  ],
  [
    'Your needs (level, area, budget…)',
    'Sent to Scour’s server in the body of each search, used to evaluate schools, and not stored. Server logs record only that a search happened, its result counts and timing.',
  ],
  [
    'Shortlist and comparison',
    'Kept only in this browser tab (session storage): the school identifiers and names you choose. Never sent to analytics.',
  ],
  [
    'School and reviewer accounts',
    'Managed authentication stores fictional account credentials in the local demonstration database. Sessions use protected cookies. Reviewer actions require authenticator verification and a scoped assignment.',
  ],
  [
    'Claims, evidence and review history',
    'Authority claims, drafts, import rows and decision reasons are stored privately within the applicable school or reviewer scope. Published changes retain version snapshots and an audit history. Use only fictional institutional information here.',
  ],
  [
    'Correction reports',
    'The offering reference and description you submit enter a private reviewer queue. We do not ask for learner or reporter contact details. Avoid personal information in the description.',
  ],
  [
    'Request controls',
    'Short-lived request counters expire after ten minutes. Guest requests share a counter; verified operator requests use the account identifier. No client-supplied IP address is trusted.',
  ],
  ['AI services', 'None are connected. Sentences are read by a simple keyword reader on Scour’s server.'],
  ['Analytics and tracking', 'None are enabled.'],
  ['Fonts and images', 'Served by Scour itself; no third-party font or photo requests.'],
];

export default function PrivacyPage() {
  return (
    <main id="main" className="container-page">
      <PageHeading
        title="Privacy & your data"
        description="What happens to the information you give Scour in this build. You do not need an account, a learner’s name or report cards to search."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Privacy' }]}
      />
      <div className="grid max-w-3xl gap-6 py-8">
        <Notice tone="warn" title="Draft for a development build">
          This page describes how the current software behaves. It is not a legal privacy notice. Hosting,
          providers and retention for real users need a qualified review before Scour processes real personal
          data.
        </Notice>
        <dl className="grid gap-4">
          {FLOWS.map(([k, v]) => (
            <div key={k} className="rounded-[14px] border border-line bg-field p-4">
              <dt className="font-bold">{k}</dt>
              <dd className="mt-1 text-sm text-muted">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm">
          Even without an account, a request can contain personal details. Please avoid names, phone numbers
          or health details — Scour doesn’t need them.
        </p>
      </div>
    </main>
  );
}
