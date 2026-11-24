import { TabbedSpace } from '@/components/layout/app-shell';

export default function FamilySpace({ children }: LayoutProps<'/'>) {
  return (
    <TabbedSpace
      eyebrow="Families"
      title="School introductions"
      items={[{ href: '/referrals', label: 'Your introductions', icon: 'inbox' }]}
    >
      {children}
    </TabbedSpace>
  );
}
