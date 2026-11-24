'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { callApi, useAction } from '@/lib/action-client';
import { CONTRACT_LABEL } from '@/domain/recruitment';
import { LEVEL_LABEL, LEVELS } from '@/lib/format';
import { Button } from '../ui/button';
import { Checkbox, ErrorSummary, SelectField, TextArea, TextField } from '../ui/form';
import { Notice } from '../ui/notice';
import { fromKigaliLocal, toKigaliLocal, type VacancyVersionJson } from './types';

const blank = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim();
  return s === '' ? null : s;
};

/**
 * Creates a vacancy or a new version of one. Saving never publishes: an independent Scour moderator reviews each
 * submitted version first, and the current public version stays live until then.
 */
export function VacancyForm({
  institutionId,
  vacancyId,
  campuses,
  fixedCampusId = null,
  initial,
}: {
  institutionId: string;
  vacancyId: string | null;
  campuses: { id: string; name: string }[];
  /** A campus-scoped hiring member can only create vacancies for their own campus. */
  fixedCampusId?: string | null;
  initial: VacancyVersionJson | null;
}) {
  const router = useRouter();
  const { run, busy, failure, success } = useAction();
  const [questions, setQuestions] = useState<string[]>(initial?.questions ?? []);
  const [submitIntent, setSubmitIntent] = useState(false);
  const fe = (name: string) => failure?.fieldErrors.find((f) => f.field.endsWith(name))?.message;
  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const salaryMin = blank(f.get('salaryMinMinor'));
        const fields = {
          title: String(f.get('title') ?? ''),
          subject: String(f.get('subject') ?? ''),
          level: String(f.get('level') ?? ''),
          contract: String(f.get('contract') ?? ''),
          requirements: String(f.get('requirements') ?? ''),
          description: blank(f.get('description')),
          questions: questions.map((q) => q.trim()).filter(Boolean),
          deadline: f.get('deadline') ? fromKigaliLocal(String(f.get('deadline'))) : '',
          salaryMinMinor: salaryMin,
          salaryMaxMinor: blank(f.get('salaryMaxMinor')),
          salaryCurrency: salaryMin ? 'RWF' : null,
          salaryPeriod: salaryMin ? blank(f.get('salaryPeriod')) : null,
          noApplicantFee: f.get('noApplicantFee') === 'on' ? true : false,
        };
        const submit = submitIntent;
        const r = await run(
          () =>
            vacancyId
              ? callApi<{ vacancyId: string }>(`school/${institutionId}/jobs/${vacancyId}`, {
                  body: { action: 'save', fields, submit },
                })
              : callApi<{ vacancyId: string }>(`school/${institutionId}/jobs`, {
                  body: { campusId: blank(f.get('campusId')), fields, submit },
                }),
          submit ? 'Submitted for moderation.' : 'Draft saved.',
        );
        if (r) {
          router.push(`/school/${institutionId}/jobs/${r.vacancyId}?saved=${submit ? 'submitted' : 'draft'}`);
          router.refresh();
        }
      }}
    >
      {failure && <ErrorSummary message={failure.message} fields={failure.fieldErrors} />}
      {success && <Notice role="status">{success}</Notice>}
      {initial?.reviewStatus === 'returned' && initial.moderationReason && (
        <Notice tone="warn" title="Returned by the moderator">
          {initial.moderationReason}
        </Notice>
      )}
      <TextField
        label="Job title"
        name="title"
        required
        minLength={3}
        maxLength={160}
        defaultValue={initial?.title ?? ''}
        error={fe('title')}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Subject"
          name="subject"
          required
          minLength={2}
          maxLength={80}
          defaultValue={initial?.subject ?? ''}
          error={fe('subject')}
        />
        <SelectField
          label="Education level"
          name="level"
          required
          defaultValue={initial?.level ?? ''}
          placeholder="Choose a level"
          options={LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] ?? l }))}
          error={fe('level')}
        />
        <SelectField
          label="Contract"
          name="contract"
          required
          defaultValue={initial?.contract ?? ''}
          placeholder="Choose a contract"
          options={Object.entries(CONTRACT_LABEL).map(([value, label]) => ({ value, label }))}
          error={fe('contract')}
        />
        {!vacancyId && !fixedCampusId && campuses.length > 1 ? (
          <SelectField
            label="Campus"
            optional
            name="campusId"
            defaultValue=""
            placeholder="Any campus of this school"
            options={campuses.map((c) => ({ value: c.id, label: c.name }))}
          />
        ) : (
          <input type="hidden" name="campusId" value={fixedCampusId ?? ''} />
        )}
      </div>
      <TextArea
        label="Requirements"
        name="requirements"
        required
        minLength={10}
        maxLength={4000}
        defaultValue={initial?.requirements ?? ''}
        hint="Qualifications and experience you require. Do not ask applicants for payment."
        error={fe('requirements')}
      />
      <TextArea
        label="About the role"
        optional
        name="description"
        maxLength={4000}
        defaultValue={initial?.description ?? ''}
      />
      <TextField
        label="Application deadline (Kigali time)"
        name="deadline"
        type="datetime-local"
        required
        defaultValue={initial ? toKigaliLocal(initial.deadline) : ''}
        hint="Must be in the future and within one year. Late applications are refused automatically."
        error={fe('deadline')}
      />
      <fieldset className="grid gap-3 rounded-[12px] border border-line p-4">
        <legend className="px-1 text-sm font-bold">Pay (optional)</legend>
        <p className="text-xs leading-5 text-muted">
          Leave blank to show &ldquo;Not disclosed&rdquo;. Amounts are whole Rwandan francs.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <TextField
            label="From (RWF)"
            optional
            name="salaryMinMinor"
            inputMode="numeric"
            pattern="[0-9]*"
            defaultValue={initial?.salaryMinMinor ?? ''}
            error={fe('salaryMinMinor')}
          />
          <TextField
            label="Up to (RWF)"
            optional
            name="salaryMaxMinor"
            inputMode="numeric"
            pattern="[0-9]*"
            defaultValue={initial?.salaryMaxMinor ?? ''}
            error={fe('salaryMaxMinor')}
          />
          <SelectField
            label="Per"
            optional
            name="salaryPeriod"
            defaultValue={initial?.salaryPeriod ?? 'month'}
            options={[
              { value: 'month', label: 'Month' },
              { value: 'year', label: 'Year' },
            ]}
          />
        </div>
      </fieldset>
      <fieldset className="grid gap-3">
        <legend className="text-sm font-bold">Questions for applicants (optional, up to 5)</legend>
        {questions.map((q, i) => (
          <div key={i} className="flex items-end gap-2">
            <div className="flex-1">
              <TextField
                label={`Question ${i + 1}`}
                value={q}
                minLength={5}
                maxLength={300}
                required
                onChange={(e) => setQuestions((x) => x.map((y, j) => (j === i ? e.target.value : y)))}
              />
            </div>
            <Button onClick={() => setQuestions((x) => x.filter((_, j) => j !== i))}>
              Remove<span className="sr-only"> question {i + 1}</span>
            </Button>
          </div>
        ))}
        {questions.length < 5 && (
          <Button className="justify-self-start" onClick={() => setQuestions((x) => [...x, ''])}>
            Add a question
          </Button>
        )}
      </fieldset>
      <Checkbox
        name="noApplicantFee"
        required
        defaultChecked={Boolean(initial)}
        label="Applicants are never charged a fee to apply, be interviewed or be hired."
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" disabled={busy} onClick={() => setSubmitIntent(true)}>
          {busy && submitIntent ? 'Submitting…' : 'Submit for moderation'}
        </Button>
        <Button type="submit" disabled={busy} onClick={() => setSubmitIntent(false)}>
          {busy && !submitIntent ? 'Saving…' : 'Save draft'}
        </Button>
      </div>
      <p className="text-xs leading-5 text-muted">
        A Scour moderator checks every submitted version before it is published. While a change is waiting,
        the version already published stays visible.
      </p>
    </form>
  );
}
