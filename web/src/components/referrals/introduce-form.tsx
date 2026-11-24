'use client';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { callApi, newKey, useAction } from '@/lib/action-client';
import { REFERRAL_CONSENT_VERSION, REQUIRED_SHARED_FIELDS, SHARED_FIELD_LABEL } from '@/domain/referrals';
import { LEVEL_LABEL, LEVELS } from '@/lib/format';
import { Button, ButtonLink } from '../ui/button';
import { Checkbox, SelectField, TextArea, TextField } from '../ui/form';
import { Notice } from '../ui/notice';
import { ActionFeedback, PassCode } from './feedback';

export interface IntroduceOffering {
  id: string;
  programme: string;
  level: string;
  campus: string;
  intakes: { periodId: string; intake: string; startsOn: string; partner: boolean }[];
}
export interface Learner {
  id: string;
  givenName: string;
  level: string;
}

const panel = 'grid gap-4 rounded-[20px] border border-line bg-field p-5 md:p-6';

function StepTitle({ id, n, children }: { id: string; n: number; children: string }) {
  return (
    <h2 id={id} className="flex items-center gap-3 text-lg">
      <span
        aria-hidden
        className="grid size-8 shrink-0 place-items-center rounded-full bg-teal text-sm font-black text-white"
      >
        {n}
      </span>
      <span>
        <span className="sr-only">Step {n}: </span>
        {children}
      </span>
    </h2>
  );
}

export function IntroduceForm({
  schoolName,
  offerings,
  initialOffering,
  learners: initialLearners,
  accountEmail,
}: {
  schoolName: string;
  offerings: IntroduceOffering[];
  initialOffering: string | null;
  learners: Learner[];
  accountEmail: string;
}) {
  const start =
    offerings.find((o) => o.id === initialOffering && o.intakes.length) ??
    offerings.find((o) => o.intakes.length);
  const [offeringId, setOfferingId] = useState(start?.id ?? '');
  const offering = offerings.find((o) => o.id === offeringId);
  const [periodId, setPeriodId] = useState(start?.intakes[0]?.periodId ?? '');
  const intake = offering?.intakes.find((i) => i.periodId === periodId);
  const [learners, setLearners] = useState(initialLearners);
  const [learnerId, setLearnerId] = useState(initialLearners[0]?.id ?? '');
  const [addingLearner, setAddingLearner] = useState(initialLearners.length === 0);
  const [newName, setNewName] = useState('');
  const [newLevel, setNewLevel] = useState(start?.level ?? 'secondary');
  const [name, setName] = useState('');
  const [sharePhone, setSharePhone] = useState(false);
  const [phone, setPhone] = useState('');
  const [shareMessage, setShareMessage] = useState(false);
  const [message, setMessage] = useState('');
  const [preferred, setPreferred] = useState<'email' | 'phone'>('email');
  const [adult, setAdult] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [receipt, setReceipt] = useState<{ id: string; passCode?: string; replayed: boolean } | null>(null);
  // One key per intended introduction: a retry after a network failure replays instead of duplicating.
  const key = useRef(newKey());
  const learnerAction = useAction();
  const submit = useAction();

  const shared = useMemo(() => {
    const f: string[] = [...REQUIRED_SHARED_FIELDS];
    if (sharePhone) f.push('contact_phone');
    if (shareMessage) f.push('message');
    return f;
  }, [sharePhone, shareMessage]);

  if (receipt)
    return (
      <div className="grid gap-5" role="status">
        <Notice
          title={receipt.replayed ? 'This introduction was already registered' : 'Introduction registered'}
        >
          {schoolName} can now see it in their Scour inbox. This is an introduction only: it is not a booked
          visit, an application or a place.
        </Notice>
        {receipt.passCode ? (
          <PassCode code={receipt.passCode} />
        ) : (
          <p className="text-sm leading-6">
            The pass code was shown when you first submitted. If you no longer have it, replace it from your
            introduction page.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`/referrals/${receipt.id}`} variant="teal">
            Open your introduction
          </ButtonLink>
          <ButtonLink href="/referrals">All your introductions</ButtonLink>
        </div>
      </div>
    );

  const learner = learners.find((l) => l.id === learnerId);
  return (
    <form
      className="grid gap-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await submit.run(() =>
          callApi<{ id: string; passCode?: string; replayed: boolean }>('referrals', {
            body: {
              idempotencyKey: key.current,
              learnerId,
              offeringId,
              periodId,
              contactName: name,
              contactPhone: sharePhone ? phone : null,
              preferredContact: preferred,
              message: shareMessage ? message : null,
              sharePhone,
              shareMessage,
              adultConfirmed: adult,
              guardianConfirmed: guardian,
              consentVersion: REFERRAL_CONSENT_VERSION,
            },
          }),
        );
        if (r) {
          setReceipt(r);
          key.current = newKey();
        }
      }}
    >
      <section className={panel} aria-labelledby="step-1">
        <StepTitle id="step-1" n={1}>
          Programme and intake
        </StepTitle>
        <SelectField
          label="Programme"
          value={offeringId}
          onChange={(e) => {
            setOfferingId(e.target.value);
            setPeriodId(offerings.find((o) => o.id === e.target.value)?.intakes[0]?.periodId ?? '');
          }}
          options={offerings
            .filter((o) => o.intakes.length)
            .map((o) => ({
              value: o.id,
              label: `${o.programme} (${LEVEL_LABEL[o.level] ?? o.level}) · ${o.campus}`,
            }))}
        />
        <SelectField
          label="Intake"
          value={periodId}
          onChange={(e) => setPeriodId(e.target.value)}
          options={(offering?.intakes ?? []).map((i) => ({ value: i.periodId, label: i.intake }))}
        />
        {intake &&
          (intake.partner ? (
            <Notice title="Partner school disclosure">
              Scour may receive a fee from this school if your child enrols through this introduction. It
              never changes search results, how schools are described, or what you pay. You never pay Scour.
            </Notice>
          ) : (
            <Notice title="No partner arrangement">
              This school has no partner agreement for this intake. Scour receives nothing if your child
              enrols; the introduction works the same way.
            </Notice>
          ))}
      </section>

      <section className={panel} aria-labelledby="step-2">
        <StepTitle id="step-2" n={2}>
          Learner
        </StepTitle>
        <p className="text-sm text-muted">
          Scour keeps only a first name and the level sought. Siblings each need their own entry.
        </p>
        {learners.length > 0 && (
          <SelectField
            label="Who is this enquiry for?"
            value={learnerId}
            onChange={(e) => setLearnerId(e.target.value)}
            options={learners.map((l) => ({
              value: l.id,
              label: `${l.givenName} (${LEVEL_LABEL[l.level] ?? l.level})`,
            }))}
          />
        )}
        {addingLearner ? (
          <div className="grid gap-3 rounded-[14px] border border-line bg-surface p-4">
            <ActionFeedback failure={learnerAction.failure} />
            <TextField
              label="Learner's first name"
              maxLength={60}
              autoComplete="off"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <SelectField
              label="Level sought"
              value={newLevel}
              onChange={(e) => setNewLevel(e.target.value)}
              options={LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l]! }))}
            />
            <Button
              className="justify-self-start"
              disabled={learnerAction.busy}
              onClick={async () => {
                const r = await learnerAction.run(() =>
                  callApi<{ id: string }>('learners', {
                    body: { id: null, givenName: newName, level: newLevel },
                  }),
                );
                if (r) {
                  setLearners((ls) => [...ls, { id: r.id, givenName: newName.trim(), level: newLevel }]);
                  setLearnerId(r.id);
                  setNewName('');
                  setAddingLearner(false);
                }
              }}
            >
              {learnerAction.busy ? 'Saving…' : 'Save learner'}
            </Button>
          </div>
        ) : (
          <Button className="justify-self-start" onClick={() => setAddingLearner(true)}>
            Add another learner
          </Button>
        )}
      </section>

      <section className={panel} aria-labelledby="step-3">
        <StepTitle id="step-3" n={3}>
          How the school can reach you
        </StepTitle>
        <TextField
          label="Your name"
          name="contactName"
          autoComplete="name"
          required
          maxLength={120}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <p className="text-sm">
          The school receives your verified account email:{' '}
          <strong className="break-all">{accountEmail}</strong>
        </p>
        <Checkbox
          label="Also share my phone number"
          checked={sharePhone}
          onChange={(e) => {
            setSharePhone(e.target.checked);
            if (!e.target.checked && preferred === 'phone') setPreferred('email');
          }}
        />
        {sharePhone && (
          <TextField
            label="Phone number"
            name="contactPhone"
            type="tel"
            autoComplete="tel"
            maxLength={20}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            hint="Not verified by Scour. Digits, spaces and an optional leading +."
          />
        )}
        <SelectField
          label="How would you prefer to be contacted?"
          value={preferred}
          onChange={(e) => setPreferred(e.target.value as 'email' | 'phone')}
          options={[
            { value: 'email', label: 'Email' },
            ...(sharePhone ? [{ value: 'phone', label: 'Phone' }] : []),
          ]}
        />
        <Checkbox
          label="Include a message to the school"
          checked={shareMessage}
          onChange={(e) => setShareMessage(e.target.checked)}
        />
        {shareMessage && (
          <TextArea
            label="Message"
            name="message"
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            hint="Do not include report cards, ID numbers or health details."
          />
        )}
      </section>

      <section className={panel} aria-labelledby="step-4">
        <StepTitle id="step-4" n={4}>
          Check what you share
        </StepTitle>
        <p className="text-sm">
          <strong>{schoolName}</strong> (admissions staff only) will receive, to answer this enquiry:
        </p>
        <ul className="grid gap-1.5 rounded-[14px] bg-soft/60 p-4 text-sm">
          {shared.map((f) => (
            <li key={f} className="flex gap-2">
              <span aria-hidden className="text-teal-dark">
                ✓
              </span>
              <span>
                {SHARED_FIELD_LABEL[f]}
                {f === 'learner_given_name' && learner ? `: ${learner.givenName}` : ''}
                {f === 'offering' && offering ? `: ${offering.programme}` : ''}
                {f === 'intake' && intake ? `: ${intake.intake}` : ''}
                {f === 'contact_email' ? `: ${accountEmail}` : ''}
                {f === 'contact_name' && name ? `: ${name}` : ''}
                {f === 'contact_phone' && phone ? `: ${phone}` : ''}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs leading-5 text-muted">
          Nothing else is shared. You can correct your phone or message, or cancel, from your introduction
          page.
        </p>
        <Checkbox
          label="I am an adult and I am allowed to make this enquiry."
          checked={adult}
          onChange={(e) => setAdult(e.target.checked)}
        />
        <Checkbox
          label="I am the learner's parent or guardian, or I have their permission to share these details."
          checked={guardian}
          onChange={(e) => setGuardian(e.target.checked)}
        />
      </section>

      <ActionFeedback failure={submit.failure} />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          variant="primary"
          disabled={submit.busy || !learnerId || !periodId || !adult || !guardian}
        >
          {submit.busy ? 'Sending introduction…' : `Send introduction to ${schoolName}`}
        </Button>
        <Link href="/referrals" className="text-sm font-bold text-teal-dark underline">
          Your introductions
        </Link>
      </div>
    </form>
  );
}
