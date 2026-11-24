import Link from 'next/link';
import { GuideMark } from '../ui/guide';

const COLUMNS = [
  {
    title: 'Families',
    links: [
      ['/schools', 'Find a school'],
      ['/search', 'Describe what you need'],
      ['/shortlist', 'Saved schools'],
      ['/compare', 'Compare schools'],
      ['/visit', 'Prepare a visit'],
    ],
  },
  {
    title: 'Teachers and schools',
    links: [
      ['/jobs', 'Explore jobs'],
      ['/teacher', 'Your teaching profile'],
      ['/for-schools', 'For schools'],
      ['/workspace', 'Claim your school'],
    ],
  },
  {
    title: 'Help and information',
    links: [
      ['/guides', 'Choosing a school'],
      ['/coverage', 'Coverage and sources'],
      ['/report', 'Report a fact'],
      ['/privacy', 'Privacy and your data'],
      ['/settings', 'Clear saved data'],
    ],
  },
] as const;

export function Footer({ environment }: { environment: 'synthetic' | 'production' }) {
  return (
    <footer className="mt-auto bg-teal-deep text-[#e9f3ee]">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.3fr_repeat(3,1fr)]">
        <div>
          <p className="flex items-center gap-2.5 font-heading text-2xl font-black">
            <GuideMark size={40} tile /> Scour
          </p>
          <p className="mt-4 max-w-xs text-sm leading-7 text-[#cfe3dc]">
            Clear school information for families in Rwanda, with costs, sources and gaps shown openly. Search
            is free and needs no account.
          </p>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="font-heading text-sm font-black text-white">{c.title}</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#cfe3dc]">
              {c.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="underline-offset-4 hover:text-white hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/15">
        <p className="container-page py-5 text-xs leading-5 text-[#cfe3dc]">
          {environment === 'synthetic'
            ? 'All school names, people and facts here are fictional demonstration data. Photos are illustrative. Scour does not decide admission or guarantee places.'
            : 'Scour shows published facts with their sources and dates. Schools decide admission and confirm current fees and places.'}
        </p>
      </div>
    </footer>
  );
}
