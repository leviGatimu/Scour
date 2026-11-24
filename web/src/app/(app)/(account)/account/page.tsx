import type { Metadata } from 'next';
import Link from 'next/link';
import { AccountNext, type NextStep } from '@/components/account/account-next';
import { SignOutButton } from '@/components/auth/auth-forms';
import { Facts, Panel } from '@/components/ui/data';
import { Icon, type IconName } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { Pill } from '@/components/ui/pill';
import type { TeacherApplicationSummary, TeacherWorkspace } from '@/components/recruitment/types';
import { isStaff, PERMISSION_LABEL } from '@/domain/account';
import { nextStep, type ReferralSummary } from '@/domain/referrals';
import { requireAccount } from '@/server/auth/account';

export const metadata: Metadata = { title: 'Your account', robots: { index: false } };
export const dynamic = 'force-dynamic';

interface SpaceRow {
  key: string;
  icon: IconName;
  title: string;
  status: string;
  href: string;
  action: string;
  /** Something here is waiting for this person. */
  attention: boolean;
  tags?: string[];
}

const link = 'text-sm font-bold text-teal-dark underline-offset-4 hover:underline';

/**
 * Account home: one next step and only the spaces this person actually uses, with their live state. It is
 * not a directory of every role; other destinations stay one quiet link away.
 */
export default async function AccountPage({ searchParams }: PageProps<'/account'>) {
  const p = await searchParams;
  const { user, account, db } = await requireAccount('/account');

  const [referrals, teacher, applications, claims] = await Promise.all([
    db.rpc('family_referrals'),
    db.rpc('teacher_workspace'),
    db.rpc('teacher_applications_list'),
    db
      .from('school_claims')
      .select('id,institution_id,status,decision_reason,created_at')
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  const spaces: SpaceRow[] = [];
  const unavailable: string[] = [];

  if (referrals.error) unavailable.push('school introductions');
  const intros = (referrals.data as ReferralSummary[] | null) ?? [];
  if (intros.length > 0) {
    const asked = intros.filter((r) => nextStep(r, 'family')?.startsWith('The school reported')).length;
    const open = intros.filter((r) => r.attributionStatus !== 'cancelled').length;
    spaces.push({
      key: 'family',
      icon: 'inbox',
      title: 'School introductions',
      status: asked
        ? `${asked} ${asked === 1 ? 'school is' : 'schools are'} asking you to confirm an outcome`
        : `${open} active · ${intros.length} in total`,
      href: '/referrals',
      action: asked ? 'Respond' : 'Open',
      attention: asked > 0,
    });
  }

  if (teacher.error || applications.error) unavailable.push('teaching');
  const ws = teacher.data as unknown as TeacherWorkspace | null;
  const apps = (applications.data as unknown as TeacherApplicationSummary[] | null) ?? [];
  if (ws?.profile || apps.length > 0) {
    const active = apps.filter(
      (a) => !['withdrawn', 'rejected', 'vacancy_cancelled'].includes(a.applicationStatus),
    );
    const offers = apps.filter(
      (a) => a.applicationStatus === 'offer' || a.applicationStatus === 'hired',
    ).length;
    spaces.push({
      key: 'teacher',
      icon: 'briefcase',
      title: 'Teaching',
      status:
        apps.length === 0
          ? 'Profile saved · no applications yet'
          : `${active.length} active ${active.length === 1 ? 'application' : 'applications'}${offers ? ` · ${offers} with an offer or hire` : ''}`,
      href: '/teacher',
      action: apps.length === 0 ? 'Find a vacancy' : 'Open',
      attention: offers > 0,
    });
  }

  for (const m of account.memberships)
    spaces.push({
      key: `school:${m.institutionId}`,
      icon: 'school',
      title: m.institutionName,
      status: m.campusId ? 'School workspace · one campus' : 'School workspace',
      href: `/school/${m.institutionId}`,
      action: 'Open',
      attention: false,
      tags: m.permissions.map((perm) => PERMISSION_LABEL[perm]),
    });

  if (claims.error) unavailable.push('school claims');
  const memberOf = new Set(account.memberships.map((m) => m.institutionId));
  const openClaims = (claims.data ?? []).filter(
    (c) => !(c.status === 'approved' && memberOf.has(c.institution_id)),
  );
  if (openClaims.length > 0) {
    const pending = openClaims.filter((c) => c.status === 'pending').length;
    const declined = openClaims.filter((c) => c.status === 'rejected').length;
    spaces.push({
      key: 'claims',
      icon: 'clipboard',
      title: 'School claims',
      status:
        [
          pending && `${pending} waiting for Scour review`,
          declined && `${declined} not approved, with a reason`,
        ]
          .filter(Boolean)
          .join(' · ') || 'No claim is waiting',
      href: '/workspace',
      action: 'View status',
      attention: declined > 0,
    });
  }

  if (isStaff(account))
    spaces.push({
      key: 'staff',
      icon: 'shield',
      title: 'Scour staff',
      status:
        account.aal === 'aal2'
          ? 'Authenticator verified for this session'
          : 'Verify your authenticator before opening any queue',
      href: account.aal === 'aal2' ? '/admin' : '/security?next=/admin',
      action: account.aal === 'aal2' ? 'Open queues' : 'Verify now',
      attention: account.aal !== 'aal2',
    });

  const attention = spaces.filter((s) => s.attention);
  const lead = spaces.length === 1 ? spaces[0] : attention.length === 1 ? attention[0] : undefined;
  const suggestion: NextStep | null = lead
    ? { title: lead.title, detail: lead.status, href: lead.href, action: lead.action, icon: lead.icon }
    : null;

  return (
    <div className="mx-auto grid max-w-5xl gap-8">
      <div>
        <h1 className="text-[clamp(26px,3vw,34px)]">Your account</h1>
        <p className="mt-1 text-sm break-all text-muted">
          Welcome{spaces.length === 0 ? ' to Scour' : ' back'}. Signed in as {user.email}
        </p>
      </div>

      {p.updated === 'password' && <Notice role="status">Your new password is saved.</Notice>}
      {!account.emailConfirmed && (
        <Notice tone="warn" title="Confirm your email address">
          You need a confirmed address before contacting a school through Scour.{' '}
          <Link
            href={`/verify-email?email=${encodeURIComponent(user.email ?? '')}`}
            className="font-bold underline"
          >
            Send a new link
          </Link>
        </Notice>
      )}
      {unavailable.length > 0 && (
        <Notice tone="warn" title="Some of your account could not be loaded">
          We couldn&apos;t load your {unavailable.join(', ')} just now, so they may be missing below. Refresh
          to try again.
        </Notice>
      )}

      <AccountNext suggestion={suggestion} firstUse={spaces.length === 0} />

      {spaces.length > 0 && (
        <section aria-labelledby="spaces-h" className="grid gap-3">
          <h2 id="spaces-h" className="text-xl">
            Your spaces
          </h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {spaces.map((s) => (
              <li key={s.key}>
                <Link
                  href={s.href}
                  className="group flex h-full items-start gap-4 rounded-[18px] border border-line bg-field p-5 transition-colors hover:border-teal"
                >
                  <span
                    className={`grid size-11 shrink-0 place-items-center rounded-[12px] ${s.attention ? 'bg-stop-bg text-stop-ink' : 'bg-soft text-teal-dark'}`}
                  >
                    <Icon name={s.icon} className="size-5" />
                  </span>
                  <span className="grid min-w-0 flex-1 gap-1">
                    <span className="font-heading text-lg leading-tight font-black break-words group-hover:text-teal-dark">
                      {s.title}
                    </span>
                    <span
                      className={`text-sm leading-6 ${s.attention ? 'font-bold text-stop-ink' : 'text-muted'}`}
                    >
                      {s.status}
                    </span>
                    {s.tags && (
                      <span className="flex flex-wrap gap-1.5 pt-1">
                        {s.tags.map((t) => (
                          <Pill key={t} tone="teal">
                            {t}
                          </Pill>
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="hidden items-center gap-1 self-center text-[13px] font-extrabold text-teal-dark sm:flex">
                    {s.action} <Icon name="next" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav
        aria-label="Other things you can do"
        className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-[16px] bg-soft/50 px-5 py-4"
      >
        <span className="text-sm font-bold text-muted">Something else?</span>
        <Link href="/schools" className={link}>
          Find a school
        </Link>
        <Link href="/jobs" className={link}>
          Explore teaching jobs
        </Link>
        {!spaces.some((s) => s.key === 'teacher') && (
          <Link href="/teacher/profile" className={link}>
            Create a teacher profile
          </Link>
        )}
        <Link href="/workspace" className={link}>
          Claim a school
        </Link>
      </nav>

      <Panel title="Sign-in and security">
        <Facts
          columns={3}
          items={[
            { label: 'Email', value: <span className="break-all">{user.email}</span> },
            { label: 'Email confirmed', value: account.emailConfirmed ? 'Yes' : 'Not yet' },
            {
              label: 'Two-factor authentication',
              value: account.aal === 'aal2' ? 'Verified this session' : 'Not verified this session',
            },
          ]}
        />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-4">
          <Link href="/security" className={link}>
            Manage two-factor authentication
          </Link>
          <Link href="/forgot-password" className={link}>
            Change password by email link
          </Link>
          <span className="sm:ml-auto">
            <SignOutButton />
          </span>
        </div>
      </Panel>
    </div>
  );
}
