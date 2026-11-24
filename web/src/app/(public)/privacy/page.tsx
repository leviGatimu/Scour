import type { Metadata } from 'next';
import Link from 'next/link';
import { Notice } from '@/components/ui/notice';
import { PageHeading } from '@/components/ui/page-heading';

export const metadata: Metadata = { title: 'Privacy and your data' };

const GROUPS: { title: string; flows: [string, string][] }[] = [
  {
    title: 'Searching (no account needed)',
    flows: [
      [
        'Your request text',
        'Sent to Scour’s server only to read your needs, then discarded. It is not stored in a database, written to logs or put in links. This tab can restore it for up to 30 minutes.',
      ],
      [
        'Your needs (level, area, budget…)',
        'Sent in the body of each search to evaluate schools, and not stored. Server logs record only that a search happened, its result counts and timing.',
      ],
      [
        'Saved schools and comparison',
        'Kept only in this browser tab (session storage): the school identifiers and names you choose. Never sent to analytics.',
      ],
    ],
  },
  {
    title: 'With an account',
    flows: [
      [
        'Your account',
        'Managed authentication stores your email and password securely. Sessions use protected cookies. In this build, accounts are fictional demonstration accounts.',
      ],
      [
        'Introductions you send to a school',
        'Stored with the sharing notice version you accepted. The school’s approved admissions staff see only the details you chose to share; Scour reviewers see them when checking an outcome.',
      ],
      [
        'Teacher profile, CVs and applications',
        'Your profile is private. A school sees a snapshot of what you sent with an application, not later edits. CVs (PDF or DOCX, up to 2 MB) are kept in private storage, checked for safety, and opened only through short-lived links after access is authorised.',
      ],
      [
        'School claims, drafts and reviews',
        'Authority claims, draft changes, import rows and decision reasons are stored within the school or reviewer scope. Published changes keep version history and an audit trail.',
      ],
      [
        'This device',
        'If you were in the middle of something when asked to sign in, the page you were heading to and its title are remembered on this device for up to 7 days so you can continue. Your optional “What brings you to Scour?” choice is stored the same way. You can clear both in Settings.',
      ],
    ],
  },
  {
    title: 'Everywhere',
    flows: [
      [
        'Correction reports',
        'The offering reference and description enter a private reviewer queue. We do not ask for learner or reporter contact details.',
      ],
      [
        'Request limits',
        'Short-lived request counters expire after ten minutes. Guest requests share a counter; signed-in requests use the account identifier.',
      ],
      ['AI services', 'None are connected. Sentences are read by a simple keyword reader on Scour’s server.'],
      ['Analytics and tracking', 'None are enabled.'],
      [
        'Fonts and photos',
        'Served by Scour itself; no third-party font or photo requests. Photos are illustrative.',
      ],
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageHeading
        title="Privacy and your data"
        description="What happens to the information you give Scour in this build. You do not need an account, a learner’s name or report cards to search."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Privacy' }]}
      />
      <div className="container-page grid max-w-4xl gap-10 py-10">
        <Notice tone="warn" title="Draft for a development build">
          This page describes how the current software behaves. It is not a legal privacy notice. Hosting,
          providers and retention for real users need qualified review before Scour processes real personal
          data.
        </Notice>
        {GROUPS.map((g) => (
          <section key={g.title} aria-labelledby={`g-${g.title}`}>
            <h2 id={`g-${g.title}`} className="text-xl">
              {g.title}
            </h2>
            <dl className="mt-4 divide-y divide-line overflow-hidden rounded-[18px] border border-line bg-field">
              {g.flows.map(([k, v]) => (
                <div key={k} className="grid gap-1 px-5 py-4 md:grid-cols-[220px_minmax(0,1fr)] md:gap-6">
                  <dt className="font-bold">{k}</dt>
                  <dd className="text-sm leading-6 text-muted">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <p className="text-sm leading-6">
          Even without an account, a request can contain personal details. Please leave out names, phone
          numbers or health details; Scour doesn’t need them.{' '}
          <Link href="/settings" className="font-bold text-teal-dark underline">
            Clear what this browser holds
          </Link>
          .
        </p>
      </div>
    </>
  );
}
