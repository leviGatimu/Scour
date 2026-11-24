import type { Metadata } from 'next';
import { SidebarSpace, type NavItem } from '@/components/layout/app-shell';
import { PermissionNeeded } from '@/components/workspace/denied';
import { Pill } from '@/components/ui/pill';
import { isStaff, STAFF_ROLE_LABEL } from '@/domain/account';
import { currentAccount } from '@/server/auth/account';

export const metadata: Metadata = { title: 'Staff workspace' };

/**
 * Staff frame. Navigation follows the person's actual roles; there is no universal administrator. Signed-out
 * visitors fall through to the page, which redirects to sign-in with its own return path.
 */
export default async function StaffLayout({ children }: LayoutProps<'/'>) {
  const ctx = await currentAccount();
  if (!ctx.user || !ctx.account)
    return (
      <main id="main" className="container-app flex-1 py-8">
        {children}
      </main>
    );
  const account = ctx.account;
  if (!isStaff(account))
    return (
      <main id="main" className="container-app flex-1 py-10">
        <PermissionNeeded
          task="the staff workspace"
          who="This area is for Scour reviewers, finance and vacancy moderators."
        />
      </main>
    );
  const roles = account.staffRoles;
  const groups: { label?: string; items: NavItem[] }[] = [
    { items: [{ href: '/admin', label: 'Overview', icon: 'home', exact: true }] },
  ];
  if (account.reviewerInstitutions.length > 0)
    groups.push({
      label: 'Catalogue review',
      items: [
        { href: '/review', label: 'Claims and publication', icon: 'clipboard', exact: true },
        { href: '/review/evidence', label: 'Source evidence', icon: 'file' },
        { href: '/review/corrections', label: 'Corrections', icon: 'edit' },
        { href: '/imports', label: 'Imports', icon: 'upload' },
        { href: '/admin/access', label: 'School access', icon: 'users' },
      ],
    });
  if (roles.includes('referral_reviewer'))
    groups.push({
      label: 'Referrals',
      items: [{ href: '/admin/referral-reviews', label: 'Referral reviews', icon: 'inbox' }],
    });
  if (roles.includes('referral_reviewer') || roles.includes('finance'))
    groups.push({
      label: 'Commission',
      items: [
        { href: '/admin/agreements', label: 'Partner agreements', icon: 'file' },
        { href: '/admin/commission', label: 'Commission and invoices', icon: 'money' },
      ],
    });
  if (roles.includes('vacancy_moderator'))
    groups.push({
      label: 'Recruitment',
      items: [{ href: '/admin/vacancy-reviews', label: 'Vacancy moderation', icon: 'briefcase' }],
    });
  const verified = account.aal === 'aal2';
  const roleNames = [
    ...roles.map((r) => STAFF_ROLE_LABEL[r]),
    ...(account.reviewerInstitutions.length ? ['Catalogue review'] : []),
  ];
  return (
    <SidebarSpace
      eyebrow="Scour staff"
      title="Staff workspace"
      context={
        <span className="grid gap-1.5">
          <span>{roleNames.join(' · ')}</span>
          <span>
            <Pill tone={verified ? 'ok' : 'warn'}>
              {verified ? 'Authenticator verified' : 'Authenticator not verified'}
            </Pill>
          </span>
        </span>
      }
      groups={groups}
    >
      {children}
    </SidebarSpace>
  );
}
