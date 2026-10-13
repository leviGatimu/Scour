import Link from 'next/link';
import { GuideMark } from '../ui/guide';

const COLUMNS = [
  {
    title: 'Find your fit',
    links: [
      ['/search', 'Ask Scour'],
      ['/schools', 'Explore schools'],
      ['/compare', 'Compare schools'],
      ['/shortlist', 'Your shortlist'],
    ],
  },
  {
    title: 'Helpful information',
    links: [
      ['/guides', 'Choosing a school'],
      ['/visit', 'Prepare a visit'],
      ['/coverage', 'Coverage & sources'],
      ['/privacy', 'Privacy & your data'],
      ['/settings', 'Clear this tab’s data'],
    ],
  },
  { title: 'For institutions', links: [['/for-schools', 'School pages']] },
] as const;

export function Footer({ environment }: { environment: 'synthetic' | 'production' }) {
  return (
    <footer className="mt-16 bg-teal-deep text-[#e9f3ee]">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <p className="flex items-center gap-2 font-heading text-2xl font-black">
            <GuideMark size={40} tile /> Scour
          </p>
          <p className="mt-4 max-w-sm text-sm leading-7">
            Useful school information, clearer choices. Public and private institutions, built around your
            needs.
          </p>
          <p className="mt-3 text-sm">Core school search stays free.</p>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="font-heading text-sm font-black">{c.title}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {c.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="underline-offset-2 hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="container-page border-t border-white/15 py-5 text-xs">
        {environment === 'synthetic'
          ? 'All school names and facts here are fictional demonstration data. Scour does not decide admission or guarantee places.'
          : 'Scour shows published facts with their sources and dates. Schools decide admission and confirm current fees and places.'}
      </div>
    </footer>
  );
}
