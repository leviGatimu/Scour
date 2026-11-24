'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { callApi, newKey, useAction } from '@/lib/action-client';
import { APPLICATION_CONSENT_VERSION, SCAN_STATUS } from '@/domain/recruitment';
import { LEVEL_LABEL } from '@/lib/format';
import { Button } from '../ui/button';
import { Facts, Panel, StatusPill } from '../ui/data';
import { Checkbox, ErrorSummary, TextArea } from '../ui/form';
import { Notice } from '../ui/notice';
import { CvUpload } from './documents';
import { fileSize, type TeacherWorkspace } from './types';

/**
 * Application form: choose a CV, answer questions, review exactly what the school receives, then submit.
 * The idempotency key is fixed for this form, so a retry after a dropped connection cannot create a second one.
 */
export function ApplyForm({
  vacancyId,
  schoolName,
  questions,
  workspace,
}: {
  vacancyId: string;
  schoolName: string;
  questions: string[];
  workspace: TeacherWorkspace;
}) {
  const router = useRouter();
  const [key] = useState(newKey);
  const [docs, setDocs] = useState(workspace.documents.filter((d) => d.scanStatus !== 'rejected'));
  const [cv, setCv] = useState(docs.find((d) => d.scanStatus === 'clean')?.id ?? docs[0]?.id ?? '');
  const [answers, setAnswers] = useState<string[]>(questions.map(() => ''));
  const [consent, setConsent] = useState(false);
  const { run, busy, failure, setFailure } = useAction();
  const profile = workspace.profile!;
  const chosen = docs.find((d) => d.id === cv);
  return (
    <form
      className="grid gap-6"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!cv)
          return setFailure({
            code: 'cv',
            message: 'Choose or upload a CV.',
            fieldErrors: [],
            retryable: false,
          });
        if (answers.some((a) => !a.trim()))
          return setFailure({
            code: 'answers',
            message: 'Answer every question.',
            fieldErrors: [],
            retryable: false,
          });
        if (!consent)
          return setFailure({
            code: 'consent',
            message: 'Confirm what will be shared with the school.',
            fieldErrors: [],
            retryable: false,
          });
        const r = await run(() =>
          callApi<{ id: string; replayed: boolean }>(`jobs/${vacancyId}/applications`, {
            body: {
              cvDocumentId: cv,
              answers: answers.map((a) => a.trim()),
              consentVersion: APPLICATION_CONSENT_VERSION,
              idempotencyKey: key,
            },
          }),
        );
        if (r) router.replace(`/teacher/applications/${r.id}?submitted=1`);
      }}
    >
      {failure && (
        <div className="grid gap-2">
          <ErrorSummary message={failure.message} fields={failure.fieldErrors} />
          {failure.code === 'duplicate' && (
            <Link href="/teacher/applications" className="text-sm font-bold text-teal-dark underline">
              See your applications
            </Link>
          )}
          {failure.code === 'stale_or_closed' && (
            <p className="text-sm">
              Your answers are kept on this page. The school is no longer accepting applications for this
              vacancy.
            </p>
          )}
        </div>
      )}

      <Panel title="1. Choose a CV">
        {docs.length === 0 ? (
          <p className="text-sm text-muted">You have no usable CV yet. Upload one below.</p>
        ) : (
          <fieldset className="grid gap-2">
            <legend className="sr-only">CV to send</legend>
            {docs.map((d) => (
              <label
                key={d.id}
                className="flex flex-wrap items-center gap-3 rounded-[12px] border border-line bg-surface px-4 py-3 text-sm"
              >
                <input
                  type="radio"
                  name="cv"
                  value={d.id}
                  checked={cv === d.id}
                  onChange={() => setCv(d.id)}
                  className="size-5 accent-[var(--color-teal)]"
                />
                <span className="min-w-0 flex-1 font-bold break-all">{d.name}</span>
                <span className="text-xs text-muted">{fileSize(d.byteSize)}</span>
                <StatusPill map={SCAN_STATUS} value={d.scanStatus} />
              </label>
            ))}
          </fieldset>
        )}
        {chosen?.scanStatus === 'pending' && (
          <Notice tone="warn">
            This CV&apos;s safety check is still pending. You can apply, but the school cannot open the file
            until it passes.
          </Notice>
        )}
        <CvUpload
          onUploaded={(d) => {
            if (d.scanStatus === 'rejected') return;
            const doc = {
              id: d.id,
              name: d.name,
              scanStatus: d.scanStatus as 'pending' | 'clean',
              byteSize: 0,
              contentType: '',
              createdAt: new Date().toISOString(),
            };
            setDocs((x) => [doc, ...x]);
            setCv(d.id);
          }}
        />
      </Panel>

      {questions.length > 0 && (
        <Panel title="2. Answer the school's questions">
          {questions.map((q, i) => (
            <TextArea
              key={q}
              label={q}
              name={`answer-${i}`}
              required
              maxLength={2000}
              value={answers[i]}
              onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
            />
          ))}
        </Panel>
      )}

      <Panel title={`${questions.length > 0 ? '3' : '2'}. Review what ${schoolName} receives`}>
        <p className="text-sm leading-6 text-muted">
          Only this school&apos;s authorised hiring staff can see it. It is saved as a copy: editing your
          profile later does not change it.
        </p>
        <Facts
          items={[
            { label: 'Name', value: profile.displayName },
            { label: 'Email', value: <span className="break-all">{profile.contactEmail}</span> },
            { label: 'Phone', value: profile.contactPhone ?? 'Not included' },
            { label: 'Headline', value: profile.headline ?? 'Not included' },
            { label: 'Subjects', value: profile.subjects.join(', ') },
            { label: 'Levels', value: profile.levels.map((l) => LEVEL_LABEL[l] ?? l).join(', ') },
            {
              label: 'Experience',
              value: profile.experienceYears === null ? 'Not included' : `${profile.experienceYears} years`,
            },
            { label: 'CV', value: chosen ? <span className="break-all">{chosen.name}</span> : 'None chosen' },
          ]}
        />
        <div>
          <p className="text-xs font-bold tracking-wide text-muted uppercase">
            Qualifications (self-reported)
          </p>
          {workspace.qualifications.length ? (
            <ul className="mt-1 list-disc pl-5 text-sm">
              {workspace.qualifications.map((q) => (
                <li key={q.id}>
                  {q.title}, {q.institution}
                  {q.year ? ` (${q.year})` : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm">None listed</p>
          )}
        </div>
        {profile.about && (
          <div>
            <p className="text-xs font-bold tracking-wide text-muted uppercase">About you</p>
            <p className="mt-1 text-sm whitespace-pre-line">{profile.about}</p>
          </div>
        )}
        <Checkbox
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          label={`I want to send this application to ${schoolName}, and I agree that its hiring staff may see the details above.`}
        />
      </Panel>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Sending application…' : 'Send application'}
        </Button>
        <span className="text-xs text-muted">Applying is free. The school decides who it hires.</span>
      </div>
    </form>
  );
}
