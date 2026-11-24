from pathlib import Path
import re, json, shutil, os

root=Path(__file__).resolve().parents[1]
path=root/'Docs/04-Development/Scour_Claude_Development_Prompt.md'
archive=root/'Archive/Document-Revisions/2026-10-13-Full-Development-Prompt'
archive.mkdir(parents=True,exist_ok=True)
if not (archive/path.name).exists():shutil.copy2(path,archive/path.name)
s=path.read_text(encoding='utf-8-sig')

def replace(old,new):
    global s
    assert s.count(old)==1,'Expected one occurrence: '+old[:90]
    s=s.replace(old,new,1)

replace('# Scour — Claude development master prompt','# Scour Full Development Prompt')
replace('Copy everything below the divider into Claude Code with this repository open. This prompt authorises local development and verification; it does not authorise external publication, spending, production data processing, Git commits or pushes.',
'''Version 2.0 | 13 October 2026

Copy everything below the divider into Claude Code with this repository open. This prompt covers the full web application, including referrals, commission administration and teacher recruitment, and the founder-specified Scour Supabase project. It does not authorise public deployment, real commission collection, real learner/applicant processing, spending or Git commits/pushes. The server secret is intentionally absent; supply a freshly rotated key through an ignored local environment file if a privileged server operation requires one.''')
replace('The founder intends development to begin now. Historical statements that development is on hold are superseded for local implementation by this instruction. This does not approve unrelated commercial proposals or permit an incomplete public release.',
'''The founder now requests full development, including FR01 to FR32, BR01 to BR10 and N01 to N08. Implement discovery, family referrals, commission review/invoicing/reconciliation, teacher accounts, vacancies, applications, school workspaces and administration. Historical hold statements and unselected module milestones are superseded for this development scope. Choose the implementation order below and proceed without asking whether these modules are in scope. Their public-release order, real commercial agreements and processing approvals remain separate decisions. Full development here means the responsive web application; a separate native app, tuition gateway, payroll and automated hiring/admission decisions are outside the documented scope.''')
replace('Do not deploy publicly, purchase services, change production resources, contact schools, send messages, process real learner data or make destructive changes without explicit authorisation.',
'''Connection to the named Scour Supabase project and non-destructive Scour setup needed for this development are authorised, subject to the inspection and migration rules below. Do not deploy publicly, purchase services, alter unrelated/production resources, contact schools, send real outbound messages, process real learner/teacher data or make destructive changes without explicit authorisation. Use synthetic data for verification; retain unsent notification records until a delivery service and outbound testing are approved.''')
replace('Hosting, service regions, AI provider/model, email delivery and production budgets remain unresolved.',
    'The founder selected the hosted Supabase project below. Its actual environment, data, region and configuration must be inspected; hosting the Next.js application, AI provider/model, email delivery and production budgets remain unresolved.')

connection='''## Supabase project connection and credentials

Use the founder's existing project Scour. Expected project reference is `cotgsnuyedfzaieocpxi`, with the supplied project endpoint and public client key:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://cotgsnuyedfzaieocpxi.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable__ZX2VXMaki6rS12a1QVn2w_OWXz4wG0
```

These values are supplied configuration, not a claim that connectivity has been tested. Copy the public key exactly; do not alter an opaque key or invent a replacement. Prefer this publishable key over adding the legacy anon JWT. Write the actual app configuration into its git-ignored `.env.local`; keep `.env.example` as placeholders. Do not create a new Supabase project to avoid integrating this one.

The server secret pasted in the previous conversation must not be copied into this prompt, source, logs, screenshots or handoff. Ask the founder to rotate it in Supabase and place the replacement locally if needed. Do not request that it be pasted back into chat. A server-only variable may be named `SUPABASE_SECRET_KEY`; never prefix it with `NEXT_PUBLIC_`. If no privileged operation needs it, do not make the ordinary application depend on it.

Use current `@supabase/supabase-js` and `@supabase/ssr` guidance for browser and request-scoped server clients, cookies and session refresh. Ordinary user server requests use their authenticated context and row policies; running on the server does not require bypassing RLS. Verify identity with the current recommended validated claims/user approach, not an unverified session object. Never cache private authenticated responses across users. A privileged client must be isolated in server-only modules, with explicit actor authorisation for every operation.

Before any remote mutation, inspect project identity, existing application schema, migrations, row policies, buckets and environment classification through available authorised Supabase tooling. Do not infer that the project is empty or safe for demo fixtures from its name. Keep inspection output to schema/configuration metadata, without dumping existing private rows. Inventory permission gaps honestly. A publishable key, or even a server data API secret, is not a Supabase Management API token or database password; do not pretend it can authenticate `supabase link`, SQL migrations or management operations. Use an authorised connector/session or appropriate locally configured CLI/database credentials when available. Never put passwords in command arguments or print them.

Build and test versioned migrations locally or in an authorised isolated development target. Pull/baseline existing remote schema/history where supported before generating additions. Review the SQL/diff, check conflicts and apply only scoped, non-destructive migrations needed by Scour after the target and impact are verified. Record actual applied migrations and generate matching types. No remote reset, schema drop, truncation, forced history repair, broad overwrite or policy weakening. If an operation would alter existing real-data access or needs unavailable privileges, prepare the exact migration/configuration and report that specific dependency while continuing independent implementation.

Keep the 50 fictional profiles and synthetic families/teachers/agreements in a clearly isolated development environment. Default fixture seeding to local Supabase. Never seed the hosted project or create test Auth users there unless inspection establishes it is an authorised development/test environment. No real production records may be re-labelled synthetic. A remote connection does not establish permission for real processing or sending confirmation emails.

Verify endpoint/client configuration without revealing keys; test public catalogue access, an authenticated own-record path and forbidden cross-school/anonymous private access using the appropriate safe test environment. Classify hosted results separately from local test results. If hosted migration/Auth access is blocked, leave the hosted configuration ready, finish the local app and report the exact unverified path. Do not label a local database run as hosted Supabase integration.

Official references to verify during implementation:

- API keys and privileged access: https://supabase.com/docs/guides/getting-started/api-keys
- SSR clients and session handling: https://supabase.com/docs/guides/auth/server-side/creating-a-client
- Existing-project local workflow: https://supabase.com/docs/guides/local-development/cli-workflows
- Versioned database migrations: https://supabase.com/docs/guides/deployment/database-migrations

'''
replace('## 4. Required repository reading',connection+'## 4. Required repository reading')
old='The 13 October documentation update adds registered student introductions, evidence-based enrolment review and teacher recruitment as defined product journeys. Read the new planning, requirements and design documents below. FR17 to FR32 are Must for their affected module; first-release priority and milestone sequencing remain open. Include these journeys in the implementation plan rather than treating them as unspecified ideas. Do not assume a rate, agreement, qualification verification or real-data permission. Implement synthetic module work only when it is selected in the development milestone; actual billing, school contact, production personal-data processing and deployment require the appropriate explicit authorisation and arrangements. Student commission terms never apply automatically to teacher hiring.'
replace(old,'''The 13 October full-development request now includes FR17 to FR32 as implementation scope. Build registered student introductions, evidence-based enrolment review, commission administration and teacher recruitment through the milestones below. Do not wait for another scope confirmation for these modules. Commercial values remain configuration: no invented rate, signed agreement, qualification verification or real-data permission. Build configurable terms and synthetic examples while keeping actual invoicing/collection, outbound contact and production processing gated. Student commission terms never apply automatically to teacher hiring.''')
replace('Include institutions, campuses, offerings, applicable periods, fee items, entry/support facts, source rights/evidence, publication versions, claims, scoped memberships, proposals, corrections, import staging and audit records as required by the implemented journeys.',
'''Include institutions, campuses, offerings, applicable periods, fee items, entry/support facts, source rights/evidence, publication versions, claims, scoped memberships, proposals, corrections, import staging and audit records. Also include versioned partner agreements, permitted contact/learner references, referral consent/events, enrolment reports, family statements, review decisions, unique commission entitlements, invoices/items, receipts/allocations, disputes/credits, private teacher profiles/documents, vacancy versions, application snapshots, status events, private review notes and hiring statements. Keep financial, learner and teacher boundaries explicit.''')
replace('Start with operator accounts; permanent family accounts/saved searches are not automatically first-release scope.',
'''Implement operator, family referral and teacher identities under one managed identity system with separate permissions. Referral/application participation needs verified access; guest search and vacancy browsing do not. Permanent saved searches remain a separate feature from the authenticated referral/application workspaces.''')
replace('Do not collect learner names, report cards or identity documents to make basic search work.',
'''Do not collect learner names, report cards or identity documents to make basic search work. The consented referral and private teacher application journeys collect only their documented minimum information. Implement those purpose-specific boundaries rather than treating all personal information as either universally forbidden or universally shareable.''')
replace('Map empirical evidence to T-FR01–T-FR16, BR01–BR10 and T-N01–T-N08.',
    'Map empirical evidence to T-FR01–T-FR32, UC01–UC12, BR01–BR10 and T-N01–T-N08. Include database and browser evidence for both new modules; a reported enrolment, paid invoice or hire cannot be tested only through a mocked status label.')

# Shift later phases before inserting the three full module milestones.
for oldnum,newnum in [(11,14),(10,13),(9,12)]:
    s=s.replace(f'Phase {oldnum} —',f'Phase {newnum} —')

modules='''## Family referrals and enrolment Phase 9

Implement FR17 to FR21 and FR24 with the exact contracts in the module requirements/design. Complete school contact entry, offering/intake selection, disclosure, verified permitted adult access, consent review, idempotent referral creation, server-assigned origin and a secure pass code/QR. Add family referral history/detail/confirmation and admissions-scoped school queues. Keep ordinary official contacts and non-partner school discovery available.

Implement partner eligibility against the exact saved agreement scope. Without applicable terms, label enquiries non-commissionable. Build school acknowledgment/pre-existing-prospect disputes, delivery status and referral/application progress. A public code lookup exposes no private details; require verified actor access before returning the record. Lost-code recovery must not enable public phone-number enumeration.

Implement separate enrolment reports, family statements, evidence review and disagreement handling. Missing response remains unknown. A visit, offer or notification never becomes confirmed enrolment. Allow manual reviewer decisions through the prescribed scope/reason/history rather than fake autonomous proof. Design the notification outbox with retries and deduplication, but keep actual outbound delivery disabled until configured and authorised.

Use fictional families, siblings, pre-existing applicants, partner/non-partner schools, expired attribution and disputed outcomes. Demonstrate that terms changes preserve the agreement used by an existing referral. Refer to UC10 and T-FR17 to T-FR21/T-FR24; preserve ordinary matching regressions.

Exit gate: an end-to-end synthetic introduction through evidence-based enrolment review persists correctly; unauthorised reads, duplicates, late transitions and misleading success states fail safely. No claim that a real student's whereabouts or offline enrolment can be inferred automatically.

## Commission administration Phase 10

Implement FR22 and FR23 as actual database-backed domain behaviour: partner agreement/version management, eligibility review, exact fixed/percentage calculation, caps/exclusions, unique entitlements, invoice items, balances, payment receipts, allocations, disputes and credits. Separate commission approval, invoice status and receipt reconciliation from enrolment status.

Commercial values are configurable and versioned. Unknown production rate/basis/window means Not configured and blocks live entitlement creation, not a guessed default. Provide clearly fictional agreements and payment evidence locally to demonstrate both fixed and percentage paths. Calculations use exact money handling and explicit rounding. No perpetual tuition entitlement or tuition-collection gateway is implied.

Enforce constraints and transactional operations for one entitlement per eligible enrolment, no double invoicing/allocation, replay-safe receipt handling, partial payments, refunds and authorised adjustments. Test simultaneous reviewer and billing requests at the database boundary. A school cannot approve its own commission, and finance cannot fabricate family evidence.

Build useful school billing and finance/reviewer workspaces with auditable reasons, printable/exportable minimal statements and accurate balances. A downloaded document or click on Mark paid is not independent payment proof. Gate real invoices/collection behind environment, valid agreements and authorised operation; tests must never send real payment requests.

Exit gate: UC10 and T-FR22/T-FR23 pass for qualified/unqualified/disputed cases, concurrency, partial receipts and refunds; the persisted ledger and UI agree. All actual commercial terms and collection readiness remain explicitly separate from synthetic verification.

## Teacher recruitment Phase 11

Implement FR25 to FR32 and UC11/UC12 fully. Build public jobs list/detail with filters and school Careers pages; teacher identity/private profile and CV management; school hiring-scoped vacancy creation/review/publication; application preview/sharing/submission; teacher application dashboards; school applicant review; status history, withdrawal, vacancy cancellation/closure and reported versus confirmed hiring outcomes.

Capture subject, education level, workplace, contract, requirements, deadline and disclosed salary with currency/period. Missing pay is Not disclosed. Credentials remain self-reported unless an actual documented verification workflow checked them. Browsing and applying stay free for teachers. School hiring permission requires independently approved membership, not a user selecting School in registration.

Keep CVs and answers private to their owners and authorised reviewers of the selected vacancy. Validate/quarantine file uploads, require scanning before reviewer access, issue bounded signed links and audit access. Implement a replaceable scanning boundary and safe local test adapter; if real scanning is unavailable, block production reviewer access rather than claim files safe. Keep internal review notes distinct from applicant-visible updates and prevent unrelated exports or AI access to private CVs.

Snapshot submitted profile/CV/answers and vacancy version. Enforce open deadline and application uniqueness transactionally. Handle double submission, deadline races, changed requirements, removed staff membership, expired links, notification failures, withdrawal and stale review updates. Closing a vacancy does not delete existing applications. One identity may hold teacher and family roles without merging their private records.

Schools make hiring decisions; AI cannot automatically hire/reject or verify credentials. Employment outcomes never trigger student commission tables or billing. Implement all T-FR25 to T-FR32 with authorised and adversarial actors.

Exit gate: a teacher creates a private profile, applies to a real persisted synthetic vacancy and follows school review/withdrawal; cross-school and anonymous CV access fail. Vacancy publication and closure are real transitions, not UI-only simulations.

'''
replace('## 15. Phase 12 — security, privacy and operations',modules+'## 15. Phase 12 — security, privacy and operations')
# Put the new phase heading numbers in the same format as the retained stages.
s=s.replace('## Family referrals and enrolment Phase 9','## Phase 9 — family referrals and enrolment')
s=s.replace('## Commission administration Phase 10','## Phase 10 — commission administration')
s=s.replace('## Teacher recruitment Phase 11','## Phase 11 — teacher recruitment')
replace('- Release-readiness checklist and explicit remaining decisions.',
'''- Referral/enrolment and commission administration workflows with evidence/financial state histories.
- Teacher vacancy/application workflows with private-file and deadline/permission checks.
- Hosted Supabase connection/migration report distinguishing applied, prepared and blocked changes.
- An FR01–FR32 route and implementation inventory showing actual status of every required journey.
- Release-readiness checklist and explicit remaining decisions.''')
replace('Then proceed into the first working slice.',
    'Then proceed through all fifteen development phases, starting with the first working slice and continuing through referrals, commission administration and teacher recruitment. Do not stop after search or replace the remaining modules with Coming soon.')

# Re-number the document sections without changing domain IDs or phase numbers.
section_number=0
lines=[]
for line in s.splitlines():
    if line.startswith('## ') and line!='## Start now':
        section_number+=1
        line='## '+str(section_number)+'. '+re.sub(r'^## (?:\d+\. )?','',line)
    lines.append(line)
s='\n'.join(lines)+'\n'
path.write_text(s,encoding='utf-8')

idx=root/'Docs/04-Development/README.md'
old=idx.read_text(encoding='utf-8-sig')
if not (archive/'Development_README.md').exists():(archive/'Development_README.md').write_text(old,encoding='utf-8')
idx.write_text('''# Phase 4 Development

The founder requested full Scour development on 13 October 2026, including referral/commission administration and teacher recruitment. This folder contains the development instructions; this prompt-editing task did not implement or deploy the app.

- [Full Claude development prompt](Scour_Claude_Development_Prompt.md)
- Read the current PRD, original contracts and FR17-FR32 module additions before implementation.

The prompt specifies TypeScript, Next.js, Tailwind and the founder's existing Supabase project. It includes fifteen phases, safe existing-project migration rules, private role/file boundaries and empirical acceptance gates. Commercial terms, AI provider credentials and real-processing/release readiness remain separate from development scope. Server secrets belong only in ignored local configuration; none are stored here.
''',encoding='utf-8')

# Empirical prompt checks: source references, scope coverage, phase sequence and credential exclusion.
refs=re.findall(r'`(Docs/[^`]+\.md)`',s)
for ref in refs:assert (root/ref).exists(),ref
phases=[int(n) for n in re.findall(r'^## \d+\. Phase (\d+) —',s,re.M)]
assert phases==list(range(15)),phases
assert 'first-release priority and milestone sequencing remain open' not in s
assert 'Implement synthetic module work only when it is selected' not in s
assert not re.search(r'sb_secret_[A-Za-z0-9_-]+',s), 'Secret value found'
assert not re.search(r'eyJ[A-Za-z0-9_-]{25,}\.',s), 'Legacy JWT value found'
assert 'SUPABASE_SECRET_KEY' in s and 'NEXT_PUBLIC_SUPABASE_SECRET' not in s
assert 'T-FR01–T-FR32' in s and 'UC01–UC12' in s
assert os.path.samefile(path,Path('C:/Users/user/Downloads/scour/Docs/04-Development')/path.name)
qa=root/'work/Full-Development-Prompt-QA';qa.mkdir(parents=True,exist_ok=True)
(qa/'Verification.json').write_text(json.dumps({'date':'2026-10-13','version':'2.0','phases':phases,'existing_markdown_references_checked':len(refs),'requirements':'FR01-FR32; BR01-BR10; N01-N08; UC01-UC12','server_secret_values':'absent','legacy_anon_jwt':'absent','public_supabase_configuration':'included exactly as supplied; not connectivity-tested','downloads_samefile':'passed','application_changes':'none','remote_project_changes':'none'},indent=2),encoding='utf-8')
print(json.dumps({'prompt':str(path),'phases':len(phases),'source_paths_checked':len(refs),'checks':'passed; no server secret/JWT stored; shared Downloads verified'},indent=2))
