import { Facts, Panel, StatusPill, Stepper, Timeline } from '../ui/data';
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
import { LEVEL_LABEL, formatDate } from '@/lib/format';

const ACTOR: Record<string, string> = {
  family: 'Family',
  school: 'School',
  staff: 'Scour reviewer',
  system: 'Scour',
};

function when(iso: string) {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Kigali',
  });
}

type StepState = 'done' | 'current' | 'todo' | 'stopped';

/**
 * Where the introduction stands, in four stages that stay separate: the school's acknowledgment, visit and
 * application progress, the reported outcome, and Scour's review. A later stage is never shown as done
 * because an earlier one is.
 */
export function ReferralProgress({ r }: { r: ReferralDetail }) {
  const cancelled = r.attributionStatus === 'cancelled';
  const ack: StepState =
    r.attributionStatus === 'accepted'
      ? 'done'
      : ['awaiting_acknowledgment', 'acknowledgment_overdue'].includes(r.attributionStatus) && !cancelled
        ? 'current'
        : 'stopped';
  const progressed = ['visited', 'applied', 'offered'].includes(r.progress);
  const visit: StepState = cancelled
    ? 'stopped'
    : r.progress === 'declined'
      ? 'stopped'
      : progressed
        ? 'done'
        : ack === 'done' || r.progress === 'visit_arranged'
          ? 'current'
          : 'todo';
  const reported = r.enrolmentStatus !== 'not_reported';
  const outcome: StepState = cancelled
    ? 'stopped'
    : reported
      ? 'done'
      : visit === 'done'
        ? 'current'
        : 'todo';
  const review: StepState =
    r.enrolmentStatus === 'confirmed_eligible'
      ? 'done'
      : ['not_eligible'].includes(r.enrolmentStatus)
        ? 'stopped'
        : reported
          ? 'current'
          : 'todo';
  return (
    <Stepper
      label="Introduction progress"
      steps={[
        {
          label: 'School reply',
          state: ack,
          detail: ack === 'done' ? 'Acknowledged' : ack === 'current' ? 'Reply expected' : 'Not acknowledged',
        },
        {
          label: 'Visit or application',
          state: visit,
          detail: r.progress === 'introduced' ? 'Nothing recorded yet' : 'Recorded by the school',
        },
        {
          label: 'Outcome reported',
          state: outcome,
          detail: r.enrolmentStatus === 'not_reported' ? 'Not yet' : 'The school has reported',
        },
        {
          label: 'Checked by Scour',
          state: review,
          detail:
            review === 'done'
              ? 'Counted'
              : review === 'stopped'
                ? 'Not counted'
                : review === 'current'
                  ? 'In review'
                  : 'Not yet',
        },
      ]}
    />
  );
}

/**
 * The shared record view. Attribution, progress, enrolment evidence and review stay in separate panels so a
 * visit or offer is never read as enrolment, and a school statement is never read as the family's.
 */
export function ReferralRecord({ r }: { r: ReferralDetail }) {
  return (
    <div className="grid gap-5">
      <Panel title="Introduction">
        <Facts
          items={[
            { label: 'School', value: `${r.institution.name} · ${r.campus}` },
            {
              label: 'Programme',
              value: `${r.offering.programme} (${LEVEL_LABEL[r.offering.level] ?? r.offering.level})`,
            },
            { label: 'Intake', value: r.intake.label },
            { label: 'Learner', value: r.learner.givenName ?? 'Details removed' },
            { label: 'Sent', value: when(r.createdAt) },
            { label: 'Delivery', value: <StatusPill map={DELIVERY} value={r.deliveryStatus} /> },
          ]}
        />
        {r.viewer !== 'family' && r.contact && (
          <Facts
            items={[
              { label: 'Contact name', value: r.contact.name },
              { label: 'Email', value: <span className="break-all">{r.contact.email}</span> },
              { label: 'Phone', value: r.contact.phone ?? 'Not shared' },
              { label: 'Prefers', value: r.contact.preferred === 'phone' ? 'Phone' : 'Email' },
              { label: 'Message', value: r.contact.message ?? 'No message' },
            ]}
          />
        )}
        <details className="text-sm">
          <summary className="cursor-pointer font-bold text-teal-dark">What was shared, and when</summary>
          <p className="mt-2 text-muted">
            Consented {when(r.consentedAt)} under notice {r.consentTextVersion}. Shared with the school&apos;s
            admissions team:
          </p>
          <ul className="mt-1 list-disc pl-5">
            {r.sharedFields.map((f) => (
              <li key={f}>{SHARED_FIELD_LABEL[f] ?? f}</li>
            ))}
          </ul>
        </details>
      </Panel>

      <div className="grid gap-5 md:grid-cols-2">
        <Panel title="School acknowledgment">
          <StatusPill map={ATTRIBUTION} value={r.attributionStatus} />
          {r.acknowledgmentDueAt && r.attributionStatus === 'awaiting_acknowledgment' && (
            <p className="text-sm text-muted">
              The school is asked to reply by {when(r.acknowledgmentDueAt)}.
            </p>
          )}
          <p className="text-xs leading-5 text-muted">
            A school may say the learner was already known to them; Scour reviews that independently. No reply
            never counts as acceptance.
          </p>
        </Panel>
        <Panel title="Visit and application progress">
          <StatusPill map={PROGRESS} value={r.progress} />
          <p className="text-xs leading-5 text-muted">
            Recorded by the school. A visit, application or offer is not an enrolment.
          </p>
        </Panel>
      </div>

      <Panel title="Enrolment">
        <StatusPill map={ENROLMENT} value={r.enrolmentStatus} />
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <h3 className="text-sm">What the school reported</h3>
            {r.enrolmentReports.length === 0 ? (
              <p className="mt-1 text-sm text-muted">Nothing reported.</p>
            ) : (
              <ul className="mt-1 grid gap-2 text-sm">
                {r.enrolmentReports.map((x) => (
                  <li key={x.at}>
                    {x.outcome === 'enrolled' ? `Enrolled on ${formatDate(x.enrolledOn)}` : 'Did not enrol'}
                    <span className="block text-xs text-muted">{when(x.at)}</span>
                    {x.evidenceSummary && (
                      <span className="block text-xs">Evidence: {x.evidenceSummary}</span>
                    )}
                    {x.evidenceReference && (
                      <span className="block text-xs">Reference: {x.evidenceReference}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="text-sm">What the family said</h3>
            {r.familyStatements.length === 0 ? (
              <p className="mt-1 text-sm text-muted">
                No response yet. This stays unconfirmed until the family answers.
              </p>
            ) : (
              <ul className="mt-1 grid gap-2 text-sm">
                {r.familyStatements.map((s) => (
                  <li key={s.at}>
                    {STATEMENT_LABEL[s.statement] ?? s.statement}
                    <span className="block text-xs text-muted">
                      {s.method === 'staff_assisted' ? 'Recorded with Scour staff help' : 'By the family'} ·{' '}
                      {when(s.at)}
                    </span>
                    {s.note && <span className="block text-xs">{s.note}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="text-sm">Scour&apos;s review</h3>
            {r.reviews.length === 0 ? (
              <p className="mt-1 text-sm text-muted">Not reviewed yet.</p>
            ) : (
              <ul className="mt-1 grid gap-2 text-sm">
                {r.reviews.map((v) => (
                  <li key={v.at}>
                    {v.kind === 'attribution' ? 'Introduction: ' : 'Enrolment: '}
                    {v.decision.replaceAll('_', ' ')}
                    <span className="block text-xs text-muted">{when(v.at)}</span>
                    <span className="block text-xs">{v.reason}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Panel>

      <Panel title="History">
        <Timeline
          items={r.events.map((e, i) => ({
            key: `${i}-${e.at}`,
            title: EVENT_LABEL[e.event] ?? e.event.replaceAll('_', ' '),
            meta: `${ACTOR[e.actorKind] ?? e.actorKind} · ${when(e.at)}${e.afterDeadline ? ' · after the reply deadline' : ''}`,
            body: e.reason ?? (e.statement ? STATEMENT_LABEL[e.statement] : undefined),
          }))}
        />
      </Panel>
    </div>
  );
}
