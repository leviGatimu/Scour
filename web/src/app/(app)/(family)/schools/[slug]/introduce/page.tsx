import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ContactAction } from '@/components/contact-action';
import { TaskHeading } from '@/components/layout/app-shell';
import { IntroduceForm, type IntroduceOffering, type Learner } from '@/components/referrals/introduce-form';
import { Notice } from '@/components/ui/notice';
import { Photo } from '@/components/ui/photo';
import { areaLabel } from '@/lib/card-data';
import { photoFor } from '@/lib/imagery';
import { requireAccount } from '@/server/auth/account';
import { fetchInstitutionOfferings } from '@/server/catalogue/repository';
import { publicDb } from '@/server/db/public-client';
import { kigaliToday } from '@/server/api/http';
import { serverEnv } from '@/server/env';

export const metadata: Metadata = { title: 'Contact a school through Scour', robots: { index: false } };
export const dynamic = 'force-dynamic';

const intakesSchema = z.array(
  z.object({ periodId: z.uuid(), intake: z.string(), startsOn: z.string(), partner: z.boolean() }),
);
const learnersSchema = z.array(z.object({ id: z.uuid(), givenName: z.string(), level: z.string() }));

export default async function IntroducePage({
  params,
  searchParams,
}: PageProps<'/schools/[slug]/introduce'>) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) notFound();
  const offeringParam = (await searchParams).offering;
  const initialOffering =
    typeof offeringParam === 'string' && z.uuid().safeParse(offeringParam).success ? offeringParam : null;
  const { db, user, account } = await requireAccount(
    `/schools/${slug}/introduce${initialOffering ? `?offering=${initialOffering}` : ''}`,
  );
  const records = await fetchInstitutionOfferings(slug, kigaliToday());
  if (records.length === 0) notFound();
  const school = records[0]!.institution;
  const focus = records.find((r) => r.offeringId === initialOffering) ?? records[0]!;
  const offerings: IntroduceOffering[] = await Promise.all(
    records.map(async (r) => {
      const { data } = await publicDb().rpc('referral_options', { p_offering: r.offeringId });
      const parsed = intakesSchema.safeParse(data ?? []);
      return {
        id: r.offeringId,
        programme: r.programmeName,
        level: r.level,
        campus: r.campus.name,
        intakes: parsed.success ? parsed.data : [],
      };
    }),
  );
  const contacts = [...new Map(records.flatMap((r) => r.campus.contacts).map((c) => [c.id, c])).values()];
  const { data: learnerData } = await db.rpc('family_learners_list');
  const learners: Learner[] = learnersSchema.safeParse(learnerData ?? []).data ?? [];
  const available = offerings.some((o) => o.intakes.length > 0);
  return (
    <>
      <TaskHeading
        crumbs={[
          { label: 'Find a school', href: '/schools' },
          {
            label: school.name,
            href: `/schools/${school.slug}${initialOffering ? `?offering=${initialOffering}` : ''}`,
          },
        ]}
        title={`Contact ${school.name} through Scour`}
        description="Scour sends a short, consented introduction to the school's admissions team and keeps a record you can follow. It does not book a visit, apply for you or reserve a place."
      />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          {!account.emailConfirmed ? (
            <Notice tone="warn" title="Confirm your email first">
              The school replies to your verified email, so confirm it before sending an introduction.{' '}
              <Link
                href={`/verify-email?email=${encodeURIComponent(user.email ?? '')}`}
                className="font-bold underline"
              >
                Send a confirmation link
              </Link>
            </Notice>
          ) : !available ? (
            <Notice tone="warn" title="No intake open for introductions">
              None of this school&apos;s programmes has a current intake listed in Scour. Use the
              school&apos;s own contact details instead.
            </Notice>
          ) : (
            <IntroduceForm
              schoolName={school.name}
              offerings={offerings}
              initialOffering={initialOffering}
              learners={learners}
              accountEmail={user.email ?? ''}
            />
          )}
        </div>
        <aside className="grid content-start gap-4 lg:sticky lg:top-[84px] lg:self-start">
          <div className="overflow-hidden rounded-[20px] border border-line bg-field">
            <Photo photo={photoFor(focus.level, school.slug)} sizes="340px" label="Illustrative photo" />
            <div className="p-5">
              <p className="font-heading text-lg leading-tight font-black">{school.name}</p>
              <p className="mt-1 text-sm text-muted">{areaLabel(focus)}</p>
            </div>
          </div>
          <div className="grid gap-3 rounded-[20px] border border-line bg-field p-5">
            <p className="font-bold">Prefer to contact the school directly?</p>
            <p className="text-sm leading-6 text-muted">
              You can always use the school&apos;s own reviewed contacts. Nothing is recorded in Scour when
              you do.
            </p>
            <ContactAction
              routes={contacts}
              schoolName={school.name}
              synthetic={serverEnv().SCOUR_ENVIRONMENT === 'synthetic'}
            />
          </div>
        </aside>
      </div>
    </>
  );
}
