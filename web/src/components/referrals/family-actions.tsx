'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { callApi, useAction, useLatestVersion } from '@/lib/action-client';
import type { ReferralDetail } from '@/domain/referrals';
import { Button } from '../ui/button';
import { ConfirmDialog } from '../ui/dialog';
import { Checkbox, SelectField, TextArea, TextField } from '../ui/form';
import { Disclosure, Panel } from '../ui/data';
import { ActionFeedback, PassCode } from './feedback';

/** Family controls: replace a lost pass, correct optional details, or cancel. */
export function FamilyActions({ r }: { r: ReferralDetail }) {
  const router = useRouter();
  const pass = useAction();
  const correct = useAction();
  const cancel = useAction();
  const [code, setCode] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [sharePhone, setSharePhone] = useState(Boolean(r.contact?.phone));
  const [shareMessage, setShareMessage] = useState(Boolean(r.contact?.message));
  const [version, recordVersion] = useLatestVersion(r.version);
  const closed = r.attributionStatus === 'cancelled' || r.erased;
  if (closed)
    return (
      <Panel title="This introduction is closed">
        <p className="text-sm text-muted">
          {r.erased ? 'Your contact details were removed.' : 'You cancelled this introduction.'} Its history
          is kept so everyone sees the same record.
        </p>
      </Panel>
    );
  return (
    <div className="grid gap-5">
      <Panel title="Visit pass">
        <p className="text-sm leading-6 text-muted">
          Lost your pass code? Replace it. The old code stops working straight away.
        </p>
        <ActionFeedback failure={pass.failure} />
        {code && <PassCode code={code} />}
        <Button
          className="justify-self-start"
          disabled={pass.busy}
          onClick={async () => {
            const res = await pass.run(() =>
              callApi<{ passCode: string }>(`referrals/${r.id}`, { body: { action: 'rotate_pass' } }),
            );
            if (res) setCode(res.passCode);
          }}
        >
          {pass.busy ? 'Replacing…' : 'Replace pass code'}
        </Button>
      </Panel>

      <Disclosure title="Correct your details" hint="Phone, preferred contact or message">
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const phone = sharePhone ? String(f.get('phone') ?? '').trim() || null : null;
            const message = shareMessage ? String(f.get('message') ?? '').trim() || null : null;
            const ok = await correct.run(
              () =>
                callApi(`referrals/${r.id}`, {
                  body: {
                    action: 'correct',
                    expectedVersion: version,
                    contactPhone: phone,
                    preferredContact: f.get('preferred'),
                    message,
                    reason: f.get('reason'),
                  },
                }),
              'Your details were updated and the school sees the corrected version.',
            );
            recordVersion(ok);
            if (ok) router.refresh();
          }}
        >
          <ActionFeedback failure={correct.failure} success={correct.success} />
          <Checkbox
            label="Share my phone number"
            checked={sharePhone}
            onChange={(e) => setSharePhone(e.target.checked)}
          />
          {sharePhone && (
            <TextField
              label="Phone number"
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={20}
              defaultValue={r.contact?.phone ?? ''}
            />
          )}
          <SelectField
            label="Preferred contact"
            name="preferred"
            defaultValue={r.contact?.preferred ?? 'email'}
            options={[
              { value: 'email', label: 'Email' },
              ...(sharePhone ? [{ value: 'phone', label: 'Phone' }] : []),
            ]}
          />
          <Checkbox
            label="Include a message"
            checked={shareMessage}
            onChange={(e) => setShareMessage(e.target.checked)}
          />
          {shareMessage && (
            <TextArea
              label="Message"
              name="message"
              maxLength={1000}
              defaultValue={r.contact?.message ?? ''}
            />
          )}
          <TextField
            label="Why are you changing this?"
            name="reason"
            required
            minLength={10}
            maxLength={2000}
          />
          <Button type="submit" className="justify-self-start" disabled={correct.busy}>
            {correct.busy ? 'Saving…' : 'Save corrections'}
          </Button>
        </form>
      </Disclosure>

      <Disclosure title="Cancel this introduction" hint="The school sees that you cancelled">
        <ActionFeedback failure={cancel.failure} />
        <TextField
          label="Reason for cancelling"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          minLength={10}
          maxLength={2000}
        />
        <Button
          variant="danger"
          className="justify-self-start"
          onClick={() => setConfirmCancel(true)}
          disabled={cancelReason.trim().length < 10}
        >
          Cancel introduction
        </Button>
        <ConfirmDialog
          open={confirmCancel}
          title="Cancel this introduction?"
          impact={`${r.institution.name} will see that you cancelled. The record and its history remain, your pass stops being useful, and this cannot be undone. You can still contact the school directly.`}
          confirmLabel="Yes, cancel it"
          busy={cancel.busy}
          onClose={() => setConfirmCancel(false)}
          onConfirm={async () => {
            const ok = await cancel.run(() =>
              callApi(`referrals/${r.id}`, {
                body: { action: 'cancel', expectedVersion: version, reason: cancelReason },
              }),
            );
            setConfirmCancel(false);
            if (ok) router.refresh();
          }}
        />
      </Disclosure>
    </div>
  );
}

const OPTIONS = [
  { value: 'confirmed', label: 'Yes, they enrolled in this programme and intake' },
  { value: 'did_not_enrol', label: 'No, they did not enrol' },
  { value: 'incorrect_details', label: 'The details are wrong (learner, programme or intake)' },
  { value: 'need_help', label: 'I need help from Scour' },
] as const;

/** The family's own answer about the exact learner and intake the school reported. */
export function ConfirmEnrolment({ r }: { r: ReferralDetail }) {
  const router = useRouter();
  const action = useAction();
  const [choice, setChoice] = useState('');
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const note = String(new FormData(e.currentTarget).get('note') ?? '').trim();
        const ok = await action.run(
          () =>
            callApi(`referrals/${r.id}`, {
              body: {
                action: 'family_statement',
                expectedVersion: r.version,
                statement: choice,
                note: note || null,
              },
            }),
          'Thank you. Your answer is recorded; Scour reviews it with the school’s evidence.',
        );
        if (ok) router.refresh();
      }}
    >
      <ActionFeedback failure={action.failure} success={action.success} />
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-bold">
          Did {r.learner.givenName ?? 'the learner'} enrol in {r.offering.programme}, {r.intake.label}, at{' '}
          {r.institution.name}?
        </legend>
        {OPTIONS.map((o) => (
          <label
            key={o.value}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[14px] border border-line bg-field px-4 py-2 text-sm has-[:checked]:border-teal has-[:checked]:bg-soft"
          >
            <input
              type="radio"
              name="statement"
              value={o.value}
              checked={choice === o.value}
              onChange={() => setChoice(o.value)}
              className="size-5 accent-[var(--color-teal)]"
            />
            {o.label}
          </label>
        ))}
      </fieldset>
      <TextArea label="Anything to add?" name="note" optional maxLength={1000} />
      <Button
        type="submit"
        variant="primary"
        className="justify-self-start"
        disabled={!choice || action.busy}
      >
        {action.busy ? 'Recording…' : 'Send my answer'}
      </Button>
    </form>
  );
}
