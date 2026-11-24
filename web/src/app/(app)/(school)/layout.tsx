import { TabbedSpace } from '@/components/layout/app-shell';

/** Claims, profile-fact proposals and staged imports: the school-authority tasks outside one school's home. */
export default function SchoolClaimsSpace({ children }: LayoutProps<'/'>) {
  return (
    <TabbedSpace
      eyebrow="School access"
      title="Your school access"
      items={[
        { href: '/workspace', label: 'Claims and changes', icon: 'clipboard' },
        { href: '/imports', label: 'Bulk import', icon: 'upload' },
      ]}
    >
      {children}
    </TabbedSpace>
  );
}
