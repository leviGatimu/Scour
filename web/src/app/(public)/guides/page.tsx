import type { Metadata } from 'next';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { PageHeading } from '@/components/ui/page-heading';
import { Photo } from '@/components/ui/photo';
import { PHOTOS } from '@/lib/imagery';

export const metadata: Metadata = { title: 'Choosing a school' };

const STEPS: { icon: IconName; title: string; text: string; link?: [string, string] }[] = [
  {
    icon: 'pin',
    title: 'Start with your essentials',
    text: 'Name the education stage, area, day or boarding arrangement and your budget period. Keep needs that cannot be checked yet visible; you decide whether to look at a partial result.',
    link: ['/search', 'Describe what you need'],
  },
  {
    icon: 'money',
    title: 'Check the full compulsory cost',
    text: 'Compare amounts only in the same currency and period. An unknown charge is not free. Fees can differ by campus, programme and intake, so ask the school to confirm the current schedule.',
    link: ['/compare', 'Compare up to three schools'],
  },
  {
    icon: 'file',
    title: 'Read what the evidence can tell you',
    text: 'A source and review date show where a published fact comes from. They do not guarantee a place, admission or teaching quality. Entry minimums are published rules, not admission chances.',
    link: ['/coverage', 'See what Scour covers'],
  },
  {
    icon: 'question',
    title: 'Prepare the conversation',
    text: 'Take your comparison and your questions about costs, entry, support and daily life. Arrange any visit directly with the school using a reviewed contact.',
    link: ['/visit', 'Prepare visit questions'],
  },
];

export default function GuidesPage() {
  return (
    <>
      <PageHeading
        eyebrow="Guide"
        title="Choosing a school with clearer information"
        description="Four habits that keep the decision yours: use facts, keep uncertainty visible, and confirm the details with each school."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Choosing a school' }]}
        guide
      />
      <div className="container-page grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_380px]">
        <ol className="grid gap-5">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-5 rounded-[20px] border border-line bg-field p-6">
              <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-soft text-teal-dark">
                <Icon name={s.icon} className="size-6" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-teal-dark">Step {i + 1}</p>
                <h2 className="mt-0.5 text-xl">{s.title}</h2>
                <p className="mt-2 text-sm leading-7 text-muted">{s.text}</p>
                {s.link && (
                  <Link
                    href={s.link[0]}
                    className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-extrabold text-teal-dark hover:underline"
                  >
                    {s.link[1]} <Icon name="arrow" />
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ol>
        <aside className="grid h-fit gap-5 lg:sticky lg:top-24">
          <Photo
            photo={PHOTOS.teacherInstructs}
            ratio="aspect-[4/3]"
            sizes="380px"
            className="rounded-[20px]"
          />
          <div className="rounded-[20px] bg-teal-deep p-6 text-white">
            <p className="font-heading text-xl font-black">Ready to look?</p>
            <p className="mt-2 text-sm leading-6 text-[#cfe3dc]">
              Searching is free and needs no account. Your request is not stored.
            </p>
            <ButtonLink href="/search" variant="primary" className="mt-4 w-full">
              Find your options
            </ButtonLink>
          </div>
          <p className="text-xs leading-5 text-muted">
            General guidance for this development build. Specific admissions, language and policy content
            needs qualified review before release.
          </p>
        </aside>
      </div>
    </>
  );
}
