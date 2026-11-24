import type { ReactNode } from 'react';
import { LinkTabs } from './data';

/**
 * Task tabs addressed by a ?tab= query parameter, so the router owns the state: deep links, refresh after an
 * action, reload and back/forward all keep the same task. Only the active panel is rendered; it keeps its id.
 */
export function QueryTabs({
  label,
  basePath,
  active,
  sections,
}: {
  label: string;
  basePath: string;
  active: string | undefined;
  sections: { id: string; label: string; count?: number; content: ReactNode }[];
}) {
  const current = sections.find((s) => s.id === active) ?? sections[0];
  if (!current) return null;
  return (
    <div className="grid gap-6">
      <LinkTabs
        label={label}
        tabs={sections.map((s) => ({
          href: `${basePath}?tab=${s.id}`,
          label: s.label,
          count: s.count,
          current: s.id === current.id,
        }))}
      />
      <section id={current.id} aria-label={current.label}>
        {current.content}
      </section>
    </div>
  );
}
