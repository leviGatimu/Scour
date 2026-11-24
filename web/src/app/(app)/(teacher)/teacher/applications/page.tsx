import type { Metadata } from 'next';
import { TaskHeading } from '@/components/layout/app-shell';
import type { TeacherApplicationSummary } from '@/components/recruitment/types';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState, RecordList, StatusPill } from '@/components/ui/data';
import { Icon } from '@/components/ui/icon';
import { APPLICATION_STATUS, VACANCY_STATUS } from '@/domain/recruitment';
import { requireAccount } from '@/server/auth/account';

export const metadata: Metadata = { title: 'Your applications', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function TeacherApplications() {
  const { db } = await requireAccount('/teacher/applications');
  const { data, error } = await db.rpc('teacher_applications_list');
  if (error) throw new Error('applications_unavailable');
  const apps = (data as unknown as TeacherApplicationSummary[]) ?? [];
  return (
    <>
      <TaskHeading
        title="Applications"
        description="Only you can see this list. Status updates come from the school you applied to."
        actions={
          apps.length > 0 && (
            <ButtonLink href="/jobs">
              <Icon name="search" /> Explore jobs
            </ButtonLink>
          )
        }
      />
      {apps.length === 0 ? (
        <EmptyState title="You have not applied yet" action={{ href: '/jobs', label: 'Explore jobs' }} guide>
          Applications you send appear here with the school&apos;s updates.
        </EmptyState>
      ) : (
        <RecordList
          label="Your applications"
          items={apps.map((a) => ({
            key: a.applicationId,
            href: `/teacher/applications/${a.applicationId}`,
            title: a.title,
            meta: `${a.institution.name} · sent ${new Date(a.submittedAt).toLocaleDateString('en-GB', { timeZone: 'Africa/Kigali' })}`,
            status: (
              <>
                <StatusPill map={APPLICATION_STATUS} value={a.applicationStatus} />
                {a.status !== 'published' && <StatusPill map={VACANCY_STATUS} value={a.status} />}
              </>
            ),
          }))}
        />
      )}
    </>
  );
}
