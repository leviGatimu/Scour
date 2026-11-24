'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { callApi, useAction, useLatestVersion } from '@/lib/action-client';
import { Button } from '../ui/button';
import { SelectField, TextArea } from '../ui/form';
import { Notice } from '../ui/notice';
import { ActionForm, ConfirmAction, Failure, str } from '../commission/action-form';

/** Records overdue acknowledgments and ended introduction periods; reports the counts actually changed. */
export function SweepButton() {
  const router = useRouter();
  const { run, busy, failure } = useAction();
  const [counts, setCounts] = useState<{ acknowledgmentOverdue: number; attributionExpired: number } | null>(
    null,
  );
  return (
    <div className="grid gap-2">
      <Failure failure={failure} />
      {counts && (
        <Notice role="status">
          Recorded {counts.acknowledgmentOverdue} overdue acknowledgment
          {counts.acknowledgmentOverdue === 1 ? '' : 's'} and {counts.attributionExpired} ended introduction
          period{counts.attributionExpired === 1 ? '' : 's'}.
        </Notice>
      )}
      <div>
        <Button
          disabled={busy}
          onClick={async () => {
            const r = await run(() =>
              callApi<{ acknowledgmentOverdue: number; attributionExpired: number }>(
                'admin/referrals/sweep',
                { body: {} },
              ),
            );
            if (r) {
              setCounts(r);
              router.refresh();
            }
          }}
        >
          {busy ? 'Checking deadlines…' : 'Record overdue and ended introductions'}
        </Button>
      </div>
    </div>
  );
}

const STATEMENTS = [
  { value: 'confirmed', label: 'Family confirmed the learner enrolled' },
  { value: 'did_not_enrol', label: 'Family said the learner did not enrol' },
  { value: 'incorrect_details', label: 'Family said the details are wrong' },
  { value: 'need_help', label: 'Family asked for help' },
];

export function ReviewActions({
  referralId,
  version,
  canReviewAttribution,
  canReviewEnrolment,
  canAssist,
  erased,
}: {
  referralId: string;
  version: number;
  canReviewAttribution: boolean;
  canReviewEnrolment: boolean;
  canAssist: boolean;
  erased: boolean;
}) {
  const path = `referrals/${referralId}`;
  const [v, recordVersion] = useLatestVersion(version);
  return (
    <div className="grid gap-6">
      {canReviewAttribution && (
        <section className="grid gap-3 rounded-[16px] border border-line bg-field p-5">
          <h2 className="text-lg">Attribution decision</h2>
          <p className="text-sm text-muted">
            Decide whether this counts as a Scour introduction. Compare the school&apos;s evidence of an
            earlier application with the registration date.
          </p>
          <ActionForm
            path={path}
            onDone={recordVersion}
            submitLabel="Record attribution decision"
            success="Attribution decision recorded."
            build={(f) => ({
              action: 'review_attribution',
              expectedVersion: v,
              decision: str(f, 'decision'),
              reason: str(f, 'reason'),
            })}
          >
            <SelectField
              label="Decision"
              name="decision"
              required
              options={[
                { value: 'accepted', label: 'Count as a Scour introduction' },
                { value: 'not_attributed', label: 'Do not count (learner already known to the school)' },
              ]}
            />
            <TextArea
              label="Reason and evidence checked"
              name="reason"
              required
              minLength={10}
              maxLength={2000}
            />
          </ActionForm>
        </section>
      )}
      {canReviewEnrolment && (
        <section className="grid gap-3 rounded-[16px] border border-line bg-field p-5">
          <h2 className="text-lg">Enrolment decision</h2>
          <p className="text-sm text-muted">
            Confirming needs an accepted introduction, the school&apos;s enrolment report and the
            family&apos;s own confirmation made after it. The database refuses confirmation otherwise.
          </p>
          <ActionForm
            path={path}
            onDone={recordVersion}
            submitLabel="Record enrolment decision"
            success="Enrolment decision recorded."
            build={(f) => ({
              action: 'review_enrolment',
              expectedVersion: v,
              decision: str(f, 'decision'),
              reason: str(f, 'reason'),
            })}
          >
            <SelectField
              label="Decision"
              name="decision"
              required
              options={[
                { value: 'confirmed_eligible', label: 'Enrolment confirmed by evidence' },
                { value: 'not_eligible', label: 'Not counted' },
                { value: 'disputed', label: 'Keep disputed (more information needed)' },
              ]}
            />
            <TextArea
              label="Reason and evidence checked"
              name="reason"
              required
              minLength={10}
              maxLength={2000}
            />
          </ActionForm>
        </section>
      )}
      {canAssist && (
        <section className="grid gap-3 rounded-[16px] border border-line bg-field p-5">
          <h2 className="text-lg">Record a staff-assisted family statement</h2>
          <p className="text-sm text-muted">
            Use only when the family cannot use their own account. It is stored as staff-assisted with your
            name and method, never as the family&apos;s own confirmation.
          </p>
          <ActionForm
            path={path}
            onDone={recordVersion}
            submitLabel="Record staff-assisted statement"
            success="Staff-assisted statement recorded."
            variant="secondary"
            build={(f) => ({
              action: 'assisted_statement',
              expectedVersion: v,
              statement: str(f, 'statement'),
              methodNote: str(f, 'methodNote'),
            })}
          >
            <SelectField label="What the family told you" name="statement" required options={STATEMENTS} />
            <TextArea
              label="How you confirmed their identity and what they said"
              name="methodNote"
              required
              minLength={10}
              maxLength={2000}
              hint="For example: phone call to the number on the introduction, date and time."
            />
          </ActionForm>
        </section>
      )}
      {!erased && (
        <ConfirmAction
          label="Erase personal details"
          title="Erase this family's personal details?"
          impact={
            <>
              The contact name, email, phone and message are removed permanently, and the learner&apos;s first
              name if no other introduction uses it. The introduction, its history and any commission or
              invoice records remain, without these details. This cannot be undone.
            </>
          }
          confirmLabel="Erase details"
          path={path}
          build={(reason) => ({ action: 'erase', reason })}
          success="Personal details erased."
        />
      )}
    </div>
  );
}
