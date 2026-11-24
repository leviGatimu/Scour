import type { Metadata } from 'next';
import { TaskHeading } from '@/components/layout/app-shell';
import { PermissionNeeded, StepUpNeeded } from '@/components/workspace/denied';
import { EmptyState, Facts, Panel } from '@/components/ui/data';
import { Notice } from '@/components/ui/notice';
import { Pill } from '@/components/ui/pill';
import { AgreementForm, type SchoolOption } from '@/components/commission/agreement-form';
import { ConfirmAction } from '@/components/commission/action-form';
import { requireStaff } from '@/server/auth/staff';
import { kigaliToday } from '@/server/api/http';
import { formatMinor } from '@/domain/commission';

export const metadata: Metadata = { title: 'Partner agreements' };

interface Version {
  id: string;
  version: number;
  status: 'draft' | 'active' | 'superseded' | 'ended';
  configured: boolean;
  validFrom: string;
  validTo: string | null;
  attributionWindowDays: number | null;
  acknowledgmentDays: number | null;
  feeBasis: string | null;
  fixedFeeMinor: string | null;
  percentageBp: number | null;
  currency: string | null;
  capMinor: string | null;
  rounding: string | null;
  exclusions: string | null;
  qualifyingRule: string | null;
  cancellationRule: string | null;
  signedReference: string | null;
  draftedBy: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  scopes: { offeringId: string; periodId: string; programme: string; intake: string }[];
}
interface Agreement {
  id: string;
  reference: string;
  institutionId: string;
  institutionName: string;
  versions: Version[];
}

const STATUS_TONE = { draft: 'neutral', active: 'ok', superseded: 'neutral', ended: 'neutral' } as const;
const NC = 'Not configured';

function fee(v: Version) {
  if (v.feeBasis === 'fixed') return v.fixedFeeMinor ? formatMinor(v.fixedFeeMinor, v.currency ?? 'RWF') : NC;
  if (v.feeBasis === 'percentage')
    return v.percentageBp ? `${v.percentageBp / 100}% of collected eligible tuition` : NC;
  return NC;
}

async function schoolOptions(db: Awaited<ReturnType<typeof requireStaff>>['db']): Promise<SchoolOption[]> {
  const today = kigaliToday();
  const [inst, offs, periods] = await Promise.all([
    db.from('institutions').select('id,name').order('name').limit(500),
    db.from('offerings').select('id,institution_id,programme_name').eq('status', 'published').limit(1000),
    db
      .from('offering_periods')
      .select('id,offering_id,label,starts_on')
      .gte('ends_on', today)
      .order('starts_on')
      .limit(2000),
  ]);
  return (inst.data ?? []).map((i) => ({
    id: i.id,
    name: i.name,
    offerings: (offs.data ?? [])
      .filter((o) => o.institution_id === i.id)
      .map((o) => ({
        id: o.id,
        programme: o.programme_name,
        intakes: (periods.data ?? [])
          .filter((p) => p.offering_id === o.id)
          .map((p) => ({ id: p.id, label: p.label })),
      })),
  }));
}

export default async function Agreements() {
  const { db, account, user, stepUp } = await requireStaff('/admin/agreements');
  const allowed = account.staffRoles.includes('referral_reviewer') || account.staffRoles.includes('finance');
  if (!allowed)
    return (
      <PermissionNeeded
        task="partner agreements"
        who="Agreements are managed by commission reviewers and finance staff."
      />
    );
  const heading = (
    <TaskHeading
      title="Partner agreements"
      description="Versioned commission terms for exact programmes and intakes. A draft becomes active only after a second staff member reviews it; reviewed terms never change."
    />
  );
  if (stepUp)
    return (
      <>
        {heading}
        <StepUpNeeded returnTo="/admin/agreements" />
      </>
    );
  const [{ data, error }, schools] = await Promise.all([db.rpc('agreement_admin_list'), schoolOptions(db)]);
  const agreements = (data as Agreement[] | null) ?? [];
  return (
    <>
      {heading}
      <div className="mb-6">
        <Notice tone="warn" title="Demonstration terms">
          Every agreement in this environment is fictional. No rate, school agreement or payment here is real
          or approved.
        </Notice>
      </div>
      {error && (
        <Notice tone="error" role="alert">
          Agreements could not be loaded. Reload to try again.
        </Notice>
      )}
      <div className="grid gap-6">
        {agreements.length === 0 && !error && (
          <EmptyState title="No agreements yet">
            Draft one below. Without active terms, introductions are labelled non-commissionable.
          </EmptyState>
        )}
        {agreements.map((a) => (
          <Panel key={a.id} title={`${a.institutionName} · ${a.reference}`}>
            {a.versions.map((v) => (
              <article
                key={v.id}
                className="grid gap-3 border-t border-line pt-4 first:border-t-0 first:pt-0"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base">Version {v.version}</h3>
                  <Pill tone={STATUS_TONE[v.status]}>{v.status[0]!.toUpperCase() + v.status.slice(1)}</Pill>
                  <Pill tone={v.configured ? 'ok' : 'warn'}>
                    {v.configured ? 'Configured' : 'Not configured'}
                  </Pill>
                </div>
                <Facts
                  items={[
                    { label: 'Fee', value: fee(v) },
                    {
                      label: 'Cap',
                      value: v.capMinor ? formatMinor(v.capMinor, v.currency ?? 'RWF') : 'No cap',
                    },
                    {
                      label: 'Rounding',
                      value: v.rounding === 'half_up' ? 'Half up' : v.rounding === 'down' ? 'Down' : NC,
                    },
                    { label: 'Valid', value: `${v.validFrom} to ${v.validTo ?? 'open-ended'}` },
                    {
                      label: 'Introduction window',
                      value: v.attributionWindowDays ? `${v.attributionWindowDays} days` : NC,
                    },
                    {
                      label: 'Acknowledgment deadline',
                      value: v.acknowledgmentDays ? `${v.acknowledgmentDays} days` : NC,
                    },
                    { label: 'Qualifying enrolment', value: v.qualifyingRule ?? NC },
                    { label: 'Cancellation and refund', value: v.cancellationRule ?? NC },
                    { label: 'Excluded charges', value: v.exclusions ?? 'None recorded' },
                    { label: 'Signed reference', value: v.signedReference ?? NC },
                    {
                      label: 'Covers',
                      value: v.scopes.length
                        ? v.scopes.map((s) => `${s.programme} · ${s.intake}`).join('; ')
                        : 'No intakes',
                    },
                    {
                      label: 'Review',
                      value: v.reviewedBy
                        ? `Reviewed by a second staff member on ${new Date(v.reviewedAt!).toLocaleDateString('en-GB')}`
                        : v.draftedBy === user.id
                          ? 'You drafted this; another staff member must activate it.'
                          : 'Waiting for review',
                    },
                  ]}
                />
                <div className="flex flex-wrap gap-3">
                  {v.status === 'draft' && v.draftedBy !== user.id && (
                    <ConfirmAction
                      label="Review and activate"
                      title={`Activate ${a.reference} version ${v.version}?`}
                      impact={
                        <>
                          New introductions to the covered intakes will carry these terms. Any earlier active
                          version of this agreement is superseded; introductions already registered keep the
                          terms they were made under. Activation is refused if any term is not configured.
                        </>
                      }
                      confirmLabel="Activate terms"
                      variant="teal"
                      path="agreements"
                      body={{ action: 'activate', versionId: v.id }}
                      success="Terms activated."
                    />
                  )}
                  {v.status === 'active' && (
                    <ConfirmAction
                      label="End this version"
                      title={`End ${a.reference} version ${v.version}?`}
                      impact="New introductions to these intakes become non-commissionable. Existing introductions keep their saved terms. Ending cannot be undone; draft a new version to resume."
                      confirmLabel="End terms"
                      path="agreements"
                      body={{ action: 'end', versionId: v.id }}
                      success="Terms ended."
                    />
                  )}
                </div>
                {v.status === 'draft' && (
                  <details className="rounded-[12px] border border-line p-4">
                    <summary className="cursor-pointer text-sm font-bold">Revise this draft</summary>
                    <div className="mt-4">
                      <AgreementForm
                        schools={schools}
                        initial={{
                          agreementId: a.id,
                          institutionId: a.institutionId,
                          reference: a.reference,
                          terms: v,
                          scopes: v.scopes,
                        }}
                      />
                    </div>
                  </details>
                )}
                {v.status === 'active' &&
                  !a.versions.some((x) => x.status === 'draft') &&
                  v === a.versions[0] && (
                    <details className="rounded-[12px] border border-line p-4">
                      <summary className="cursor-pointer text-sm font-bold">
                        Draft a new version from these terms
                      </summary>
                      <div className="mt-4">
                        <AgreementForm
                          schools={schools}
                          initial={{
                            agreementId: a.id,
                            institutionId: a.institutionId,
                            reference: a.reference,
                            terms: v,
                            scopes: v.scopes,
                          }}
                        />
                      </div>
                    </details>
                  )}
              </article>
            ))}
          </Panel>
        ))}
        <Panel title="Draft a new agreement">
          <AgreementForm schools={schools} />
        </Panel>
      </div>
    </>
  );
}
