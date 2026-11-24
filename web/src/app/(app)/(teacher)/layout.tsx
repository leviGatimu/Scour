import { TabbedSpace } from '@/components/layout/app-shell';

export default function TeacherSpace({ children }: LayoutProps<'/'>) {
  return (
    <TabbedSpace
      eyebrow="Teaching"
      title="Your teaching space"
      items={[
        { href: '/teacher', label: 'Home', icon: 'home', exact: true },
        { href: '/teacher/profile', label: 'Profile and CVs', icon: 'user' },
        { href: '/teacher/applications', label: 'Applications', icon: 'clipboard' },
        { href: '/jobs', label: 'Explore jobs', icon: 'search' },
      ]}
    >
      {children}
    </TabbedSpace>
  );
}
