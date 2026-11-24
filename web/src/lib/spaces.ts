// The workspaces a signed-in person can move between. Built from what the server reported (memberships and
// staff status); an entry here is a navigation shortcut only. Each page re-checks authority itself.
import type { IconName } from '@/components/ui/icon';

export interface Space {
  key: string;
  label: string;
  detail: string;
  href: string;
  icon: IconName;
}

export interface SpaceSource {
  schools: { id: string; name: string }[];
  staff: boolean;
}

export function spacesFor({ schools, staff }: SpaceSource): Space[] {
  const list: Space[] = [
    {
      key: 'family',
      label: 'School introductions',
      detail: 'Schools you contacted through Scour',
      href: '/referrals',
      icon: 'inbox',
    },
    {
      key: 'teacher',
      label: 'Teaching',
      detail: 'Your teacher profile and applications',
      href: '/teacher',
      icon: 'briefcase',
    },
  ];
  for (const s of schools)
    list.push({
      key: `school:${s.id}`,
      label: s.name,
      detail: 'School workspace',
      href: `/school/${s.id}`,
      icon: 'school',
    });
  if (staff)
    list.push({
      key: 'staff',
      label: 'Scour staff',
      detail: 'Reviews and queues',
      href: '/admin',
      icon: 'shield',
    });
  return list;
}

/** Which space a private path belongs to, for the header's "current space" label. */
export function spaceKeyFor(path: string): string {
  const school = /^\/school\/([0-9a-f-]{36})/.exec(path);
  if (school) return `school:${school[1]}`;
  if (path.startsWith('/admin') || path.startsWith('/review')) return 'staff';
  if (path.startsWith('/teacher') || /^\/jobs\/[^/]+\/apply/.test(path)) return 'teacher';
  if (path.startsWith('/referrals') || /^\/schools\/[^/]+\/introduce/.test(path)) return 'family';
  if (path.startsWith('/workspace') || path.startsWith('/imports')) return 'claims';
  return 'account';
}
