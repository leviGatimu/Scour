'use client';
import { useMemo, useState } from 'react';
import { Checkbox, SelectField, TextArea, TextField } from '../ui/form';
import { ActionForm, str, strOrNull } from './action-form';

export interface SchoolOption {
  id: string;
  name: string;
  offerings: { id: string; programme: string; intakes: { id: string; label: string }[] }[];
}

export interface AgreementDraftInitial {
  agreementId: string;
  institutionId: string;
  reference: string;
  terms: {
    validFrom: string;
    validTo: string | null;
    attributionWindowDays: number | null;
    acknowledgmentDays: number | null;
    feeBasis: string | null;
    fixedFeeMinor: string | null;
    percentageBp: number | null;
    capMinor: string | null;
    rounding: string | null;
    exclusions: string | null;
    qualifyingRule: string | null;
    cancellationRule: string | null;
    signedReference: string | null;
  };
  scopes: { offeringId: string; periodId: string }[];
}

const int = (f: FormData, n: string) => {
  const v = str(f, n);
  return v === '' ? null : Number.parseInt(v, 10);
};

/**
 * Drafts partner terms. Missing values are allowed in a draft and keep it "Not configured"; activation by a
 * second person is refused until every term is present. Percentages are entered in basis points (1% = 100).
 */
export function AgreementForm({
  schools,
  initial,
}: {
  schools: SchoolOption[];
  initial?: AgreementDraftInitial;
}) {
  const [schoolId, setSchoolId] = useState(initial?.institutionId ?? '');
  const [basis, setBasis] = useState(initial?.terms.feeBasis ?? '');
  const school = useMemo(() => schools.find((s) => s.id === schoolId), [schools, schoolId]);
  const chosen = new Set((initial?.scopes ?? []).map((s) => `${s.offeringId}|${s.periodId}`));
  const t = initial?.terms;
  return (
    <ActionForm
      path="agreements"
      submitLabel={initial ? 'Save draft revision' : 'Save draft agreement'}
      success="Draft saved. A second commission staff member must review and activate it."
      build={(f) => ({
        action: 'save_draft',
        agreementId: initial?.agreementId ?? null,
        institutionId: str(f, 'institutionId'),
        reference: str(f, 'reference').toUpperCase(),
        terms: {
          validFrom: str(f, 'validFrom'),
          validTo: strOrNull(f, 'validTo'),
          attributionWindowDays: int(f, 'attributionWindowDays'),
          acknowledgmentDays: int(f, 'acknowledgmentDays'),
          feeBasis: strOrNull(f, 'feeBasis'),
          fixedFeeMinor: basis === 'fixed' ? strOrNull(f, 'fixedFeeMinor') : null,
          percentageBp: basis === 'percentage' ? int(f, 'percentageBp') : null,
          currency: 'RWF',
          capMinor: strOrNull(f, 'capMinor'),
          rounding: strOrNull(f, 'rounding'),
          exclusions: strOrNull(f, 'exclusions'),
          qualifyingRule: strOrNull(f, 'qualifyingRule'),
          cancellationRule: strOrNull(f, 'cancellationRule'),
          signedReference: strOrNull(f, 'signedReference'),
        },
        scopes: f.getAll('scope').map((v) => {
          const [offeringId, periodId] = String(v).split('|');
          return { offeringId, periodId };
        }),
      })}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <SelectField
          label="School"
          name="institutionId"
          required
          value={schoolId}
          onChange={(e) => setSchoolId(e.target.value)}
          disabled={Boolean(initial)}
          placeholder="Choose a school"
          options={schools.map((s) => ({ value: s.id, label: s.name }))}
        />
        {initial && <input type="hidden" name="institutionId" value={initial.institutionId} />}
        <TextField
          label="Agreement reference"
          name="reference"
          required
          defaultValue={initial?.reference}
          readOnly={Boolean(initial)}
          pattern="[A-Za-z0-9][A-Za-z0-9-]{2,59}"
          hint="Capitals, digits and hyphens, for example SYN-PARTNER-01."
        />
        <TextField label="Valid from" name="validFrom" type="date" required defaultValue={t?.validFrom} />
        <TextField label="Valid until" name="validTo" type="date" optional defaultValue={t?.validTo ?? ''} />
        <TextField
          label="Introduction window (days)"
          name="attributionWindowDays"
          type="number"
          min={1}
          max={730}
          optional
          defaultValue={t?.attributionWindowDays ?? ''}
          hint="Enrolment must happen within this many days of the introduction."
        />
        <TextField
          label="School acknowledgment deadline (days)"
          name="acknowledgmentDays"
          type="number"
          min={1}
          max={60}
          optional
          defaultValue={t?.acknowledgmentDays ?? ''}
        />
        <SelectField
          label="Fee basis"
          name="feeBasis"
          optional
          value={basis}
          onChange={(e) => setBasis(e.target.value)}
          placeholder="Not configured"
          options={[
            { value: 'fixed', label: 'Fixed fee per eligible enrolment' },
            { value: 'percentage', label: 'Percentage of collected eligible tuition' },
          ]}
        />
        {basis === 'fixed' && (
          <TextField
            label="Fixed fee (RWF)"
            name="fixedFeeMinor"
            inputMode="numeric"
            pattern="[0-9]{1,15}"
            optional
            defaultValue={t?.fixedFeeMinor ?? ''}
            hint="Whole francs, no separators."
          />
        )}
        {basis === 'percentage' && (
          <TextField
            label="Percentage in basis points"
            name="percentageBp"
            type="number"
            min={1}
            max={10000}
            optional
            defaultValue={t?.percentageBp ?? ''}
            hint="100 basis points = 1%. For example 1000 = 10%."
          />
        )}
        <TextField
          label="Cap per enrolment (RWF)"
          name="capMinor"
          inputMode="numeric"
          pattern="[0-9]{1,15}"
          optional
          defaultValue={t?.capMinor ?? ''}
        />
        <SelectField
          label="Rounding"
          name="rounding"
          optional
          defaultValue={t?.rounding ?? ''}
          placeholder="Not configured"
          options={[
            { value: 'half_up', label: 'Round half up to the nearest franc' },
            { value: 'down', label: 'Round down to the nearest franc' },
          ]}
        />
        <TextField
          label="Signed agreement reference"
          name="signedReference"
          optional
          defaultValue={t?.signedReference ?? ''}
        />
      </div>
      <TextArea
        label="What counts as a qualifying enrolment"
        name="qualifyingRule"
        optional
        defaultValue={t?.qualifyingRule ?? ''}
      />
      <TextArea
        label="Cancellation and refund rule"
        name="cancellationRule"
        optional
        defaultValue={t?.cancellationRule ?? ''}
      />
      <TextArea label="Excluded charges" name="exclusions" optional defaultValue={t?.exclusions ?? ''} />
      <fieldset className="grid gap-2">
        <legend className="text-sm font-bold">Programmes and intakes covered</legend>
        {!school ? (
          <p className="text-sm text-muted">
            Choose a school to see its published programmes and open intakes.
          </p>
        ) : school.offerings.every((o) => o.intakes.length === 0) ? (
          <p className="text-sm text-muted">This school has no open intakes to cover.</p>
        ) : (
          school.offerings.map((o) =>
            o.intakes.map((i) => (
              <Checkbox
                key={`${o.id}|${i.id}`}
                name="scope"
                value={`${o.id}|${i.id}`}
                defaultChecked={chosen.has(`${o.id}|${i.id}`)}
                label={`${o.programme} · ${i.label}`}
              />
            )),
          )
        )}
      </fieldset>
    </ActionForm>
  );
}
