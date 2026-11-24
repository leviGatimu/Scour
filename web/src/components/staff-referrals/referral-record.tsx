import { Facts, Panel, StatusPill, Timeline } from '../ui/data';
import {
  ATTRIBUTION,
  DELIVERY,
  ENROLMENT,
  EVENT_LABEL,
  PROGRESS,
  SHARED_FIELD_LABEL,
  STATEMENT_LABEL,
  type ReferralDetail,
} from '@/domain/referrals';
import { LEVEL_LABEL } from '@/lib/format';

export function dateTime(iso: string | null | undefined): string {
  if (!iso) return 'Not recorded';
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Kigali',
  });
}

const ACTOR: Record<string, string> = {
  family: 'Family',
  school: 'School',
  staff: 'Scour staff',
  system: 'Scour system',
};

/** Read-only referral record for staff: the three separate histories plus evidence, statements and reviews. */
export function ReferralRecord({ r }: { r: ReferralDetail }) {
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap gap-2">
        <StatusPill map={ATTRIBUTION} value={r.attributionStatus} />
        <StatusPill map={DELIVERY} value={r.deliveryStatus} />
        <StatusPill map={PROGRESS} value={r.progress} />
        <StatusPill map={ENROLMENT} value={r.enrolmentStatus} />
      </div>
      <Panel title="Introduction">
        <Facts
          items={[
            { label: 'School', value: `${r.institution.name} · ${r.campus}` },
            {
              label: 'Programme',
              value: `${r.offering.programme} (${LEVEL_LABEL[r.offering.level] ?? r.offering.level})`,
            },
            { label: 'Intake', value: r.intake.label },
            { label: 'Learner', value: r.erased ? 'Erased' : (r.learner.givenName ?? 'Erased') },
            { label: 'Registered', value: dateTime(r.createdAt) },
            { label: 'Consent', value: `${r.consentTextVersion}, ${dateTime(r.consentedAt)}` },
            { label: 'Acknowledgment due', value: dateTime(r.acknowledgmentDueAt) },
            {
              label: 'Introduction period ends',
              value: r.attributionExpiresOn ?? 'No commercial window (non-partner)',
            },
            {
              label: 'Shared with the school',
              value: r.sharedFields.map((f) => SHARED_FIELD_LABEL[f] ?? f).join(', '),
            },
            {
              label: 'Contact',
              value: r.contact
                ? [r.contact.name, r.contact.email, r.contact.phone, `prefers ${r.contact.preferred}`]
                    .filter(Boolean)
                    .join(' · ')
                : 'Erased',
            },
          ]}
        />
      </Panel>
      <Panel title="Commercial terms">
        {r.agreement ? (
          <Facts
            items={[
              { label: 'Agreement', value: `${r.agreement.reference}, version ${r.agreement.version}` },
              {
                label: 'Basis',
                value: r.agreement.feeBasis === 'fixed' ? 'Fixed fee' : 'Percentage of collected tuition',
              },
              { label: 'Introduction window', value: `${r.agreement.attributionWindowDays} days` },
            ]}
          />
        ) : (
          <p className="text-sm text-muted">
            {r.commissionable
              ? 'Terms saved on the introduction.'
              : 'Non-partner introduction: no commission applies.'}
          </p>
        )}
      </Panel>
      <Panel title="School enrolment reports">
        {r.enrolmentReports.length === 0 ? (
          <p className="text-sm text-muted">The school has not reported an outcome.</p>
        ) : (
          <ul className="grid gap-3">
            {r.enrolmentReports.map((x) => (
              <li key={x.at} className="rounded-[12px] border border-line p-3 text-sm">
                <p className="font-bold">
                  {x.outcome === 'enrolled' ? `Enrolled on ${x.enrolledOn}` : 'Not enrolled'} ·{' '}
                  {dateTime(x.at)}
                </p>
                {x.evidenceSummary && <p className="mt-1">{x.evidenceSummary}</p>}
                {x.evidenceReference && (
                  <p className="text-xs text-muted">Reference: {x.evidenceReference}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="Family statements">
        {r.familyStatements.length === 0 ? (
          <p className="text-sm text-muted">No family response. A missing response stays unconfirmed.</p>
        ) : (
          <ul className="grid gap-3">
            {r.familyStatements.map((s) => (
              <li key={s.at} className="rounded-[12px] border border-line p-3 text-sm">
                <p className="font-bold">{STATEMENT_LABEL[s.statement] ?? s.statement}</p>
                <p className="text-xs text-muted">
                  {s.method === 'staff_assisted'
                    ? 'Staff-assisted statement'
                    : "From the family's own account"}{' '}
                  · {dateTime(s.at)}
                </p>
                {s.note && <p className="mt-1">{s.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="Scour reviews">
        {r.reviews.length === 0 ? (
          <p className="text-sm text-muted">No review decisions yet.</p>
        ) : (
          <ul className="grid gap-3">
            {r.reviews.map((v) => (
              <li key={v.at} className="rounded-[12px] border border-line p-3 text-sm">
                <p className="font-bold">
                  {v.kind === 'attribution' ? 'Attribution' : 'Enrolment'}: {v.decision.replaceAll('_', ' ')}
                </p>
                <p className="text-xs text-muted">{dateTime(v.at)}</p>
                <p className="mt-1">{v.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="History">
        <Timeline
          items={r.events.map((e, i) => ({
            key: `${i}-${e.at}`,
            title: EVENT_LABEL[e.event] ?? e.event.replaceAll('_', ' '),
            meta: `${ACTOR[e.actorKind] ?? e.actorKind} · ${dateTime(e.at)}${e.afterDeadline ? ' · after the deadline' : ''}`,
            body:
              e.reason ??
              (e.statement
                ? STATEMENT_LABEL[e.statement]
                : e.outcome
                  ? `Outcome: ${e.outcome.replaceAll('_', ' ')}`
                  : undefined),
          }))}
        />
      </Panel>
    </div>
  );
}
