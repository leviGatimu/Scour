'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { callApi, useAction, useLatestVersion } from '@/lib/action-client';
import type { ReferralDetail } from '@/domain/referrals';
import { Button } from '../ui/button';
import { Panel } from '../ui/data';
import { SelectField, TextArea, TextField } from '../ui/form';
import { ActionFeedback } from './feedback';

/** Admissions actions. Schools never record the family's statement or decide commission. */
export function SchoolActions({ r }: { r: ReferralDetail }) {
  const router = useRouter();
  const ack = useAction();
  const progress = useAction();
  const report = useAction();
  const [decision, setDecision] = useState<'accept' | 'dispute_preexisting'>('accept');
  const [outcome, setOutcome] = useState<'enrolled' | 'not_enrolled'>('enrolled');
  const closed = ['cancelled', 'not_attributed'].includes(r.attributionStatus);
  const canAck = ['awaiting_acknowledgment', 'acknowledgment_overdue'].includes(r.attributionStatus);
  const canReport = !closed && !['confirmed_eligible', 'not_eligible'].includes(r.enrolmentStatus);
  const [version, recordVersion] = useLatestVersion(r.version);
  const post = async (body: Record<string, unknown>) => {
    const result = await callApi(`referrals/${r.id}`, { body: { ...body, expectedVersion: version } });
    recordVersion(result);
    return result;
  };
  if (closed)
    return (
      <Panel title="No action needed">
        <p className="text-sm text-muted">This introduction is closed. Its history stays available here.</p>
      </Panel>
    );
  return (
    <div className="grid gap-5">
      {canAck && (
        <Panel title="Acknowledge this introduction">
          <form
            className="grid gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const reason = String(new FormData(e.currentTarget).get('reason') ?? '').trim();
              const ok = await ack.run(
                () =>
                  post({
                    action: 'acknowledge',
                    decision,
                    reason: decision === 'accept' ? reason || null : reason,
                  }),
                'Acknowledgment recorded.',
              );
              if (ok) router.refresh();
            }}
          >
            <ActionFeedback failure={ack.failure} success={ack.success} />
            <SelectField
              label="Your response"
              value={decision}
              onChange={(e) => setDecision(e.target.value as typeof decision)}
              options={[
                { value: 'accept', label: 'This is a new enquiry for us' },
                {
                  value: 'dispute_preexisting',
                  label: 'We already knew this learner before the introduction',
                },
              ]}
            />
            <TextArea
              label={decision === 'accept' ? 'Note' : 'Evidence that the learner was already known'}
              name="reason"
              optional={decision === 'accept'}
              required={decision !== 'accept'}
              minLength={decision === 'accept' ? undefined : 10}
              maxLength={2000}
              hint={
                decision === 'accept'
                  ? undefined
                  : 'For example the date of an earlier application in your register. Scour reviews this independently.'
              }
            />
            <Button type="submit" variant="teal" className="justify-self-start" disabled={ack.busy}>
              {ack.busy ? 'Saving…' : 'Record response'}
            </Button>
          </form>
        </Panel>
      )}

      <Panel title="Record progress">
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const ok = await progress.run(
              () =>
                post({
                  action: 'progress',
                  progress: f.get('progress'),
                  note: String(f.get('note') ?? '').trim() || null,
                }),
              'Progress recorded.',
            );
            if (ok) router.refresh();
          }}
        >
          <ActionFeedback failure={progress.failure} success={progress.success} />
          <SelectField
            label="Latest step"
            name="progress"
            defaultValue="visit_arranged"
            options={[
              { value: 'visit_arranged', label: 'Visit arranged' },
              { value: 'visited', label: 'Visited' },
              { value: 'applied', label: 'Applied' },
              { value: 'offered', label: 'Place offered' },
              { value: 'declined', label: 'Family declined' },
            ]}
          />
          <TextField label="Note for the record" name="note" optional maxLength={1000} />
          <p className="text-xs text-muted">Progress is not enrolment. Report enrolment separately below.</p>
          <Button type="submit" className="justify-self-start" disabled={progress.busy}>
            {progress.busy ? 'Saving…' : 'Save progress'}
          </Button>
        </form>
      </Panel>

      {canReport && (
        <Panel title="Report the enrolment outcome">
          <form
            className="grid gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const ok = await report.run(
                () =>
                  post({
                    action: 'enrolment_report',
                    outcome,
                    enrolledOn: outcome === 'enrolled' ? f.get('enrolledOn') || null : null,
                    evidenceSummary: f.get('evidenceSummary'),
                    evidenceReference: String(f.get('evidenceReference') ?? '').trim() || null,
                  }),
                'Outcome reported. The family is asked to confirm it, then Scour reviews both.',
              );
              if (ok) router.refresh();
            }}
          >
            <ActionFeedback failure={report.failure} success={report.success} />
            <SelectField
              label="Outcome"
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as typeof outcome)}
              options={[
                { value: 'enrolled', label: 'Enrolled' },
                { value: 'not_enrolled', label: 'Did not enrol' },
              ]}
            />
            {outcome === 'enrolled' && (
              <TextField label="Enrolment date" name="enrolledOn" type="date" required />
            )}
            <TextArea
              label="Evidence summary"
              name="evidenceSummary"
              required
              minLength={10}
              maxLength={1000}
              hint="Minimal evidence only, for example 'Admission register entry dated…'. Do not upload or paste documents."
            />
            <TextField label="Evidence reference" name="evidenceReference" optional maxLength={200} />
            <Button type="submit" variant="teal" className="justify-self-start" disabled={report.busy}>
              {report.busy ? 'Saving…' : 'Report outcome'}
            </Button>
          </form>
        </Panel>
      )}
      <p className="text-xs leading-5 text-muted">
        Only the family can confirm their own answer, and only Scour reviewers decide whether an enrolment
        counts. Schools cannot approve commission.
      </p>
    </div>
  );
}
