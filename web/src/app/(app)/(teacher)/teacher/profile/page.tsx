import type { Metadata } from 'next';
import { TaskHeading } from '@/components/layout/app-shell';
import { CvUpload, DocumentList } from '@/components/recruitment/documents';
import { ProfileForm, Qualifications } from '@/components/recruitment/profile-form';
import type { TeacherWorkspace } from '@/components/recruitment/types';
import { ButtonLink } from '@/components/ui/button';
import { Panel } from '@/components/ui/data';
import { Icon } from '@/components/ui/icon';
import { safeReturnPath } from '@/domain/return-path';
import { requireAccount } from '@/server/auth/account';
import { fetchAreas } from '@/server/catalogue/repository';

export const metadata: Metadata = { title: 'Profile and CVs', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function TeacherProfilePage({ searchParams }: PageProps<'/teacher/profile'>) {
  const raw = (await searchParams).next;
  const returnTo =
    typeof raw === 'string' && raw.startsWith('/jobs/') ? safeReturnPath(raw, '') || null : null;
  const { db } = await requireAccount(`/teacher/profile`);
  const [ws, areas] = await Promise.all([db.rpc('teacher_workspace'), fetchAreas().catch(() => [])]);
  if (ws.error) throw new Error('teacher_workspace_unavailable');
  const workspace = ws.data as unknown as TeacherWorkspace;
  return (
    <>
      <TaskHeading
        title="Profile and CVs"
        description="Private to you. Schools see a copy only when you apply, and later edits never change what you already sent."
      />
      {returnTo && (
        <div className="mb-6 flex flex-col gap-3 rounded-[18px] border border-teal bg-soft p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-6">
            <strong>You were applying for a vacancy.</strong>{' '}
            {workspace.profile
              ? 'Your profile is saved. Go back to choose a CV and send your application.'
              : 'Save your profile below and you will return to the application.'}
          </p>
          {workspace.profile && (
            <ButtonLink href={returnTo} variant="primary" className="shrink-0">
              Return to your application <Icon name="arrow" />
            </ButtonLink>
          )}
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <Panel title="Your profile">
          <ProfileForm profile={workspace.profile} areas={areas} returnTo={returnTo} />
        </Panel>
        {workspace.profile ? (
          <div className="grid content-start gap-6">
            <section id="cvs" className="scroll-mt-24">
              <Panel
                title="CVs"
                description="Every file is checked for safety. A school can open a CV only after it passes and only for an application you sent to that school."
              >
                <DocumentList documents={workspace.documents} />
                <CvUpload />
              </Panel>
            </section>
            <section id="qualifications" className="scroll-mt-24">
              <Panel
                title="Qualifications"
                description="Listed as self-reported. Scour has no credential-verification process yet, so no qualification is marked verified."
              >
                <Qualifications items={workspace.qualifications} />
              </Panel>
            </section>
          </div>
        ) : (
          <Panel title="CVs and qualifications">
            <p className="text-sm leading-6 text-muted">
              Save your profile first, then add a CV and qualifications here.
            </p>
          </Panel>
        )}
      </div>
    </>
  );
}
