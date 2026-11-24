'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { callApi, useAction } from '@/lib/action-client';
import { LEVEL_LABEL, LEVELS } from '@/lib/format';
import { Button } from '../ui/button';
import { Checkbox, ErrorSummary, TextArea, TextField } from '../ui/form';
import { Notice } from '../ui/notice';
import type { QualificationJson, TeacherProfileJson } from './types';

const nullIfBlank = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim();
  return s === '' ? null : s;
};

export function ProfileForm({
  profile,
  areas,
  returnTo,
}: {
  profile: TeacherProfileJson | null;
  areas: { id: string; name: string; kind: string }[];
  returnTo: string | null;
}) {
  const router = useRouter();
  const { run, busy, failure, success } = useAction();
  const fieldError = (name: string) => failure?.fieldErrors.find((f) => f.field.endsWith(name))?.message;
  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const years = nullIfBlank(f.get('experienceYears'));
        const done = await run(
          () =>
            callApi('teacher/profile', {
              method: 'PUT',
              body: {
                expectedVersion: profile?.version ?? null,
                profile: {
                  displayName: String(f.get('displayName') ?? ''),
                  headline: nullIfBlank(f.get('headline')),
                  subjects: String(f.get('subjects') ?? '')
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                  levels: f.getAll('levels').map(String),
                  experienceYears: years === null ? null : Number(years),
                  preferredAreas: f.getAll('preferredAreas').map(String),
                  contactPhone: nullIfBlank(f.get('contactPhone')),
                  about: nullIfBlank(f.get('about')),
                },
              },
            }),
          'Profile saved.',
        );
        if (done) {
          if (returnTo) router.push(returnTo);
          router.refresh();
        }
      }}
    >
      {failure && (
        <ErrorSummary
          message={
            failure.code === 'stale_or_closed'
              ? 'Your profile changed in another tab. Reload the page and try again.'
              : failure.message
          }
          fields={failure.fieldErrors}
        />
      )}
      {success && <Notice role="status">{success}</Notice>}
      <TextField
        label="Name shown to schools"
        name="displayName"
        required
        minLength={2}
        maxLength={120}
        defaultValue={profile?.displayName ?? ''}
        error={fieldError('displayName')}
      />
      <TextField
        label="Headline"
        optional
        name="headline"
        maxLength={200}
        defaultValue={profile?.headline ?? ''}
        hint="For example: Secondary mathematics teacher, 6 years"
      />
      <TextField
        label="Subjects you teach"
        name="subjects"
        required
        defaultValue={profile?.subjects.join(', ') ?? ''}
        hint="Separate subjects with commas. Up to 10."
        error={fieldError('subjects')}
      />
      <fieldset className="grid gap-2">
        <legend className="text-sm font-bold">Education levels</legend>
        {fieldError('levels') && <p className="text-xs font-bold text-stop-ink">{fieldError('levels')}</p>}
        <div className="grid gap-2 sm:grid-cols-3">
          {LEVELS.map((l) => (
            <Checkbox
              key={l}
              name="levels"
              value={l}
              label={LEVEL_LABEL[l]}
              defaultChecked={profile?.levels.includes(l)}
            />
          ))}
        </div>
      </fieldset>
      <TextField
        label="Years of teaching experience"
        optional
        name="experienceYears"
        type="number"
        min={0}
        max={60}
        inputMode="numeric"
        defaultValue={profile?.experienceYears ?? ''}
      />
      <PreferredAreas areas={areas} selected={profile?.preferredAreas ?? []} />
      <TextField
        label="Phone number"
        optional
        name="contactPhone"
        type="tel"
        autoComplete="tel"
        defaultValue={profile?.contactPhone ?? ''}
        hint="Shared only inside applications you send. Your account email is always included."
        error={fieldError('contactPhone')}
      />
      <TextArea
        label="About you"
        optional
        name="about"
        maxLength={2000}
        defaultValue={profile?.about ?? ''}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Saving…' : profile ? 'Save profile' : 'Create teacher profile'}
        </Button>
      </div>
    </form>
  );
}

function PreferredAreas({
  areas,
  selected,
}: {
  areas: { id: string; name: string; kind: string }[];
  selected: string[];
}) {
  const [chosen, setChosen] = useState(selected);
  const provinces = areas.filter((a) => a.kind === 'province');
  return (
    <fieldset className="grid gap-2">
      <legend className="text-sm font-bold">
        Where you would like to work <span className="font-normal text-muted">(optional, up to 10)</span>
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {provinces.map((a) => (
          <Checkbox
            key={a.id}
            name="preferredAreas"
            value={a.id}
            label={a.name}
            checked={chosen.includes(a.id)}
            disabled={!chosen.includes(a.id) && chosen.length >= 10}
            onChange={(e) =>
              setChosen((c) => (e.target.checked ? [...c, a.id] : c.filter((x) => x !== a.id)))
            }
          />
        ))}
      </div>
      {chosen
        .filter((id) => !provinces.some((p) => p.id === id))
        .map((id) => (
          <input key={id} type="hidden" name="preferredAreas" value={id} />
        ))}
    </fieldset>
  );
}

export function Qualifications({ items }: { items: QualificationJson[] }) {
  const router = useRouter();
  const { run, busy, failure, success } = useAction();
  return (
    <div className="@container grid gap-4">
      {failure && <ErrorSummary message={failure.message} fields={failure.fieldErrors} />}
      {success && <Notice role="status">{success}</Notice>}
      {items.length === 0 ? (
        <p className="text-sm text-muted">No qualifications added yet.</p>
      ) : (
        <ul className="grid gap-2">
          {items.map((q) => (
            <li
              key={q.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-line bg-surface px-4 py-3"
            >
              <span className="min-w-0 text-sm">
                <span className="block font-bold break-words">{q.title}</span>
                <span className="text-muted">
                  {q.institution}
                  {q.year ? ` · ${q.year}` : ''} · Self-reported, not verified by Scour
                </span>
              </span>
              <Button
                disabled={busy}
                onClick={async () => {
                  const done = await run(
                    () => callApi('teacher/qualifications', { body: { action: 'remove', id: q.id } }),
                    'Qualification removed.',
                  );
                  if (done) router.refresh();
                }}
              >
                Remove<span className="sr-only"> {q.title}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="grid gap-3 rounded-[12px] border border-dashed border-field-line p-4 @2xl:grid-cols-[1fr_1fr_120px_auto] @2xl:items-end @md:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          const year = String(f.get('year') ?? '').trim();
          const done = await run(
            () =>
              callApi('teacher/qualifications', {
                body: {
                  action: 'add',
                  title: f.get('title'),
                  institution: f.get('institution'),
                  year: year ? Number(year) : null,
                },
              }),
            'Qualification added as self-reported.',
          );
          if (done) {
            form.reset();
            router.refresh();
          }
        }}
      >
        <TextField label="Qualification" name="title" required minLength={2} maxLength={200} />
        <TextField label="Awarded by" name="institution" required minLength={2} maxLength={200} />
        <TextField
          label="Year"
          optional
          name="year"
          type="number"
          min={1950}
          max={2100}
          inputMode="numeric"
        />
        <Button type="submit" disabled={busy}>
          Add
        </Button>
      </form>
    </div>
  );
}
