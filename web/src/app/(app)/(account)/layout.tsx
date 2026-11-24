import { TabbedSpace } from '@/components/layout/app-shell';

export default function AccountSpace({ children }: LayoutProps<'/'>) {
  return (
    <TabbedSpace
      eyebrow="Your account"
      title="Account"
      items={[
        { href: '/account', label: 'Home', icon: 'home', exact: true },
        { href: '/security', label: 'Sign-in and security', icon: 'lock' },
      ]}
    >
      {children}
    </TabbedSpace>
  );
}
