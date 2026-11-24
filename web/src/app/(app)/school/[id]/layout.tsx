import type { Metadata } from 'next';
import { SidebarSpace, type NavItem } from '@/components/layout/app-shell';
import { Pill } from '@/components/ui/pill';
import { PERMISSION_LABEL } from '@/domain/account';
import { requireSchool } from '@/server/auth/school';

export const metadata: Metadata = { title: 'School workspace' };
export const dynamic = 'force-dynamic';

/**
 * School workspace frame: the school (and campus) scope, and only the tasks this membership permits. The
 * route id is untrusted; requireSchool answers "not found" without an active membership.
 */
export default async function SchoolLayout({ children, params }: LayoutProps<'/school/[id]'>) {
  const { id } = await params;
  const { membership, account } = await requireSchool(id);
  const base = `/school/${membership.institutionId}`;
  const can = (p: (typeof membership.permissions)[number]) => membership.permissions.includes(p);
  const tasks: NavItem[] = [{ href: base, label: 'Overview', icon: 'home', exact: true }];
  if (can('admissions'))
    tasks.push({ href: `${base}/referrals`, label: 'Admissions introductions', icon: 'inbox' });
  if (can('hiring'))
    tasks.push({
      href: `${base}/jobs`,
      label: 'Vacancies and applicants',
      icon: 'briefcase',
      also: [`${base}/applications`],
    });
  if (can('billing')) tasks.push({ href: `${base}/billing`, label: 'Billing', icon: 'receipt' });
  if (can('profile')) tasks.push({ href: '/workspace', label: 'Profile facts and claims', icon: 'edit' });
  const groups: { label?: string; items: NavItem[] }[] = [{ items: tasks }];
  const others = account.memberships.filter((m) => m.institutionId !== membership.institutionId);
  if (others.length > 0)
    groups.push({
      label: 'Your other schools',
      items: others.map((m) => ({
        href: `/school/${m.institutionId}`,
        label: m.institutionName,
        icon: 'swap',
      })),
    });
  return (
    <SidebarSpace
      eyebrow="School workspace"
      title={membership.institutionName}
      context={
        <span className="flex flex-wrap gap-1.5">
          {membership.permissions.map((p) => (
            <Pill key={p} tone="teal">
              {PERMISSION_LABEL[p]}
            </Pill>
          ))}
          {membership.campusId && <Pill tone="warn">One campus only</Pill>}
        </span>
      }
      groups={groups}
    >
      {children}
    </SidebarSpace>
  );
}
