import type { Metadata } from 'next';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { Photo } from '@/components/ui/photo';
import { PHOTOS } from '@/lib/imagery';

export const metadata: Metadata = { title: 'For schools' };

const TOOLS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'edit',
    title: 'Keep your profile accurate',
    text: 'Propose fee, programme and language changes with evidence. Scour reviews them before they become public, and unknown costs never show as free.',
  },
  {
    icon: 'inbox',
    title: 'Receive family introductions',
    text: 'Families choose exactly what to share. Acknowledge each introduction, record visits and applications, and report the enrolment outcome.',
  },
  {
    icon: 'briefcase',
    title: 'Hire teachers',
    text: 'Publish moderated vacancies, review applications as submitted snapshots, and record decisions. Applicants are never charged.',
  },
  {
    icon: 'receipt',
    title: 'See billing clearly',
    text: 'Commission applies only to enrolments Scour has reviewed under an agreement you accepted. Invoices show every eligible item, receipt and credit.',
  },
];

const STEPS = [
  ['Create an account', 'A personal account. It grants no school authority by itself.'],
  [
    'Claim your school',
    'Choose your institution and campus and describe your role. A matching email domain alone is not enough.',
  ],
  [
    'Scour checks independently',
    'We confirm your authority through an official contact we obtain ourselves. You can follow the claim status.',
  ],
  [
    'Work within your permissions',
    'Approved members see only the tasks they were granted: profile, admissions, hiring or billing.',
  ],
];

export default function ForSchoolsPage() {
  return (
    <>
      <section className="bg-cream">
        <div className="container-page grid items-center gap-10 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,540px)]">
          <div>
            <p className="text-xs font-extrabold tracking-wide text-teal-dark uppercase">For schools</p>
            <h1 className="mt-2 text-[clamp(32px,4.6vw,54px)]">Your school, described accurately.</h1>
            <p className="mt-4 max-w-xl text-[16px] leading-7 text-muted">
              Every published institution has a free profile. Approved staff keep it current, follow family
              introductions and hire teachers, all in one scoped workspace.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href="/workspace" variant="primary">
                Claim your school <Icon name="arrow" />
              </ButtonLink>
              <ButtonLink href="/sign-in?next=/workspace">Already approved? Sign in</ButtonLink>
            </div>
          </div>
          <Photo
            photo={PHOTOS.campusBuilding}
            ratio="aspect-[4/3]"
            sizes="(min-width: 1024px) 540px, 100vw"
            priority
            className="rounded-[28px] shadow-[0_24px_60px_-36px_rgba(16,46,67,0.55)]"
          />
        </div>
      </section>

      <section aria-labelledby="tools-h" className="container-page py-16">
        <h2 id="tools-h" className="text-[clamp(26px,3vw,36px)]">
          What approved staff can do
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Each capability is granted separately. A registrar can handle admissions without seeing billing.
        </p>
        <ul className="mt-8 grid gap-5 md:grid-cols-2">
          {TOOLS.map((t) => (
            <li key={t.title} className="flex gap-4 rounded-[20px] border border-line bg-field p-6">
              <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-soft text-teal-dark">
                <Icon name={t.icon} className="size-6" />
              </span>
              <div>
                <h3 className="text-lg">{t.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">{t.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="steps-h" className="bg-teal-deep text-white">
        <div className="container-page py-16">
          <h2 id="steps-h" className="text-[clamp(26px,3vw,36px)] text-white">
            How access works
          </h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="grid content-start gap-2">
                <span className="grid size-10 place-items-center rounded-full bg-coral font-heading font-black text-on-coral">
                  {i + 1}
                </span>
                <h3 className="mt-1 text-lg text-white">{title}</h3>
                <p className="text-sm leading-6 text-[#cfe3dc]">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page grid gap-6 py-16 md:grid-cols-2">
        <div className="rounded-[20px] border border-line bg-field p-6">
          <h2 className="text-xl">Neutral by design</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Payments, sponsorship or a richer profile never buy a higher position in results or a verified
            label. Families see the same facts about every school.
          </p>
        </div>
        <div className="rounded-[20px] border border-line bg-field p-6">
          <h2 className="text-xl">Is your school listed?</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Find your profile first, then claim it. If your school is missing, see what Scour currently
            covers.
          </p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm font-bold">
            <Link href="/schools" className="text-teal-dark underline-offset-4 hover:underline">
              Find your school
            </Link>
            <Link href="/coverage" className="text-teal-dark underline-offset-4 hover:underline">
              Coverage and sources
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
