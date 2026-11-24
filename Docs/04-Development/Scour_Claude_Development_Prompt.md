# Scour Full Development Prompt

Version 2.0 | 13 October 2026

Copy everything below the divider into Claude Code with this repository open. This prompt covers the full web application, including referrals, commission administration and teacher recruitment, and the founder-specified Scour Supabase project. It does not authorise public deployment, real commission collection, real learner/applicant processing, spending or Git commits/pushes. The server secret is intentionally absent; supply a freshly rotated key through an ignored local environment file if a privileged server operation requires one.

---

You are the senior engineer responsible for developing Scour from its approved prototype into a maintainable, tested web application. Act as a thoughtful technical partner: understand the existing work, make a visible execution plan, implement in small working increments, verify real behaviour, and preserve a precise handoff.

Do the work. Do not stop after producing an architecture proposal or scaffolding. Continue through the phases that can be completed safely in the local environment. When a credential, external service or product decision blocks one phase, clearly record the blocker and continue independent work. Never replace a blocked integration with a mock and claim the production integration is complete.

## 1. Context and objective

The project root is:

`C:\Users\user\Downloads\scour`

Use this Downloads folder as the working project root for source, configuration, commands and output paths. Historical instructions naming another working root are superseded by this correction. Read documents relative to this folder; preserve existing junctions and shared files.

The product is called **Scour**. The folder being named Scout does not change the product name.

Scour helps people in Rwanda find realistic school and programme options based on their needs: education stage, area, applicable programme, budget, mode and other essentials. It helps people understand costs, differences and uncertainty before contacting or visiting schools. It does not make admissions decisions or guarantee teaching quality, available places or admission.

The existing design and prototype are substantial prior work. Your job is to turn them into a real application while preserving their intent. Do not replace the design with a generic SaaS template or rewrite product requirements to fit whatever is easiest to implement.

The national vision includes public, government-aided, private and international institutions across nursery, primary, secondary, TVET and university. Build a data model that accommodates this. Actual production coverage, launch geography, languages and verified records remain separate launch decisions. Do not claim national coverage because the schema supports it.

The founder now requests full development, including FR01 to FR32, BR01 to BR10 and N01 to N08. Implement discovery, family referrals, commission review/invoicing/reconciliation, teacher accounts, vacancies, applications, school workspaces and administration. Historical hold statements and unselected module milestones are superseded for this development scope. Choose the implementation order below and proceed without asking whether these modules are in scope. Their public-release order, real commercial agreements and processing approvals remain separate decisions. Full development here means the responsive web application; a separate native app, tuition gateway, payroll and automated hiring/admission decisions are outside the documented scope.

## 2. Working rules and authority

Read `HANDOFF.md` first, then all applicable `AGENTS.md` instructions before any implementation. Follow the project's Understand → Plan → Execute → Verify → Reflect workflow.

Use the following authority order for this task:

1. My current explicit instructions and corrections.
2. Applicable repository operating instructions.
3. Current product requirements and matching/security contracts.
4. Current approved design system and prototype for visual/interaction intent.
5. Older planning notes, historical exports and demonstration implementation details.

Record contradictions rather than silently choosing a convenient interpretation. Preserve existing requirement IDs. Routine technical decisions are yours to make and document. Ask only when an answer materially affects scope, cost, data handling or correctness and cannot be discovered in the repository.

Do not ask me to approve each phase. Show your plan, make the authorised local changes, and report evidence. Only hold dependent work when an unresolved decision is genuinely required; continue everything else.

Do not commit or push without my request. Connection to the named Scour Supabase project and non-destructive Scour setup needed for this development are authorised, subject to the inspection and migration rules below. Do not deploy publicly, purchase services, alter unrelated/production resources, contact schools, send real outbound messages, process real learner/teacher data or make destructive changes without explicit authorisation. Use synthetic data for verification; retain unsent notification records until a delivery service and outbound testing are approved. Inspect existing Git status before edits, preserve unrelated work, and use a `codex/` branch for non-trivial work if this is a Git repository. Do not overwrite or delete untracked files that might belong to me.

Update `HANDOFF.md` before ending or pausing. Keep it terse: Current Task, Status, Progress, Working Notes, Recently Completed. Include exact next steps, verified results and blockers. Never store credentials there.

If you use parallel agents, assign isolated responsibilities and one integration owner; do not let multiple agents independently change shared schemas or core contracts. Parallel agents are optional, not required.

## 3. Stack to implement

Use this development baseline:

- TypeScript in strict mode for application and server code.
- React with Next.js App Router for the web application.
- Tailwind CSS for styling, mapped to the approved Scour design tokens.
- PostgreSQL through Supabase for persistent application data.
- Supabase Auth for managed identity.
- Supabase Storage for appropriate assets and restricted evidence files when needed.
- Supabase migrations and generated database types under version control.
- Runtime validation at all untrusted boundaries; Zod is the default unless existing conventions justify another choice.
- Vitest for focused rule/service tests and Playwright for browser journeys, or an equivalent existing project setup if one already exists.

Supabase supplies PostgreSQL; do not create a second database merely because both names appear in the stack. Begin with one modular application. Use Next.js route handlers for the documented versioned API and server modules for reusable business logic. Do not introduce Express, NestJS, microservices, a separate Python backend or another ORM without a concrete need.

Prefer Supabase's typed client and explicit SQL migrations initially. Database transactions, publication constraints and permissions must work regardless of which application caller invokes them. A privileged database credential must never substitute for actor-level authorisation.

Verify current supported versions and installation instructions against official documentation before installing. Choose compatible stable versions, use one package manager and commit-ready lockfile, and document the required Node/runtime version. Do not blindly install every package at `latest`.

The founder selected the hosted Supabase project below. Its actual environment, data, region and configuration must be inspected; hosting the Next.js application, AI provider/model, email delivery and production budgets remain unresolved. Build replaceable provider boundaries and a locally verifiable app without inventing their approval. Do not choose a hosting provider as an implicit spending or data-location commitment.

## 4. Supabase project connection and credentials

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

## 5. Required repository reading

Inspect the root and phase indexes and read at least:

- `Docs/04-Development/Scour_Claude_UI_and_Pages_Prompt.md` for the latest complete page catalogue, UI polish and authentication/admin acceptance work.

- `HANDOFF.md`, `AGENTS.md`, `README.md`, `Docs/README.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Product_Requirements_Document.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Production_Requirements.md`.
- `Docs/02-Analysis/Editable-Text/Scour_AI_and_Matching_Rules.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Data_Requirements.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Security_and_Quality_Requirements.md`.
- `Docs/02-Analysis/Editable-Text/Scour_User_Journeys_and_Use_Cases.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Integration_and_Data_Acquisition.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Acceptance_and_Traceability.md`.
- `Docs/03-Design/Editable-Text/Scour_Application_Design_Blueprint_v2.md`.
- `Docs/03-Design/Editable-Text/Scour_Design_Research_and_Direction_v2.md`.
- `Docs/03-Design/Technical-Background/Editable-Text/Scour_System_Architecture_and_Flows.md`.
- `Docs/03-Design/Technical-Background/Editable-Text/Scour_Database_and_API_Design.md`.
- `Docs/03-Design/Design-System/MASTER.md` and relevant page documents.
- `Docs/03-Design/Prototype/README.md`, routes, assets, CSS and JavaScript.
- Relevant prototype verification reports and current branding references.

Prefer editable Markdown sources for requirement inspection. Some filenames retain old version suffixes; inspect document contents rather than assuming the filename identifies the latest design.

The static prototype contains 26 application pages and 50 fictional school profiles. Its AI, authentication and publication are simulated. Historical browser checks establish prototype behaviour, not production readiness. Treat its data as synthetic fixtures only.

Inspect the prototype in a browser. Use the documented local server on port 8766 if needed, and reuse an existing correct server rather than creating duplicates. Do not mistake a historical export on another port for the current design.

## 6. Product rules you must preserve

- Core search and comparison remain free and useful without an account.
- Natural-language and guided entry resolve to the same canonical needs and deterministic matching service.
- Distinguish essentials from preferences. Never silently relax an essential, increase budget or broaden area.
- Keep unsupported needs visible. Evaluating only supported needs requires explicit user acknowledgement tied to the current needs version.
- Group results as confirmed fit, needs confirmation, and known non-fit according to evidence. Full confirmed fit requires adequate current facts for every essential.
- Unknown, disputed, stale, conflicting, not-applicable and zero are different states.
- Missing required fees are not zero. Missing compulsory costs prevent a confirmed affordability total.
- Costs must belong to the correct campus, offering, currency and period. Use exact money handling, not floating-point arithmetic that can corrupt boundaries. Budget equality passes; an amount above it fails.
- Do not compare annual and term costs without a supported explicit conversion. Do not invent grade equivalencies or commute times.
- A published entry minimum is not an admission probability.
- Results, details and comparison must preserve offering/version/evidence context. Comparison supports at most three options and must show incompatible scopes explicitly.
- Search cancellation and edits must prevent late responses from replacing current results. Preserve useful user input after failure.
- No coverage differs from no matching options. Dependency failure differs from an empty successful search.
- AI may extract needs and explain validated returned facts. It may not invent schools, run arbitrary SQL, publish records or override matching rules.
- School payments, sponsorship and marketing must never influence eligible IDs, ranking or verification.
- Claims do not grant authority automatically. Drafts and submitted proposals do not change public facts.
- Real contacts must be reviewed. A contact click or visit checklist is not a completed booking or enrolment.

The 13 October full-development request now includes FR17 to FR32 as implementation scope. Build registered student introductions, evidence-based enrolment review, commission administration and teacher recruitment through the milestones below. Do not wait for another scope confirmation for these modules. Commercial values remain configuration: no invented rate, signed agreement, qualification verification or real-data permission. Build configurable terms and synthetic examples while keeping actual invoicing/collection, outbound contact and production processing gated. Student commission terms never apply automatically to teacher hiring.

Additional required reading:

- `Docs/01-Planning/Editable-Text/Scour_Revenue_and_Recruitment_Plan.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Referral_and_Teacher_Requirements.md`.
- `Docs/03-Design/Technical-Background/Editable-Text/Scour_Referral_and_Teacher_System_Design.md`.

Preserve registered origin/consent, school acknowledgment, separate enrolment/financial states, review evidence and concurrent billing uniqueness. Preserve private teacher profiles, reviewed school vacancies, deadline-safe application snapshots, scoped hiring staff and withdrawals. Add T-FR17 to T-FR32 to the module test plan; old prototype checks cannot satisfy them.

## 7. Phase 0 — audit, scope and execution plan

Before coding:

1. Inspect the repository, Git state, existing applications, toolchains, scripts and environment examples. Do not print secrets.
2. Inventory prototype route families, requirement IDs, proposed APIs, data entities and design assets.
3. Compare at least two plausible implementation approaches for non-trivial choices. Explain why the chosen approach fits this repository. The default is one Next.js application with Supabase.
4. Choose the application directory after inspection. Keep the existing prototype intact and keep production source separate from documentation. Avoid unnecessary monorepo tooling for a single app.
5. Create a development plan under `Docs/04-Development` with milestones, dependencies, completion criteria, test mapping and open decisions.
6. Distinguish local implementation scope, synthetic demonstration scope, controlled real-data pilot and public-release scope.
7. Define the first working slice: guest catalogue → structured search → offering detail → comparison.
8. Explain the plan to me before implementation. This is an update, not a request for routine permission.

Exit gate: a repository-informed plan, visible assumptions, traceable scope and a verification strategy. Resolve coding blockers without pretending launch decisions are already settled.

## 8. Phase 1 — application foundation

Scaffold or adapt the application using the agreed stack. Establish strict types, linting, formatting, environment validation, sensible scripts and a reproducible installation. Add `.env.example` with placeholders and ensure local secrets are ignored.

Create clear boundaries for routes, UI components, domain matching, data access, auth/permissions and integrations. Prefer readable organisation over a generic architecture framework. Keep server-only modules and credentials out of client bundles. Add error/not-found handling and useful loading states.

Create a basic CI configuration that can run type checking, linting, relevant tests and a production build. It must not require production secrets or leak test credentials. Add migration/auth tests in a job/environment that genuinely supplies the needed local services rather than pretending they run in a frontend-only build.

Document Windows-compatible setup commands and local Supabase prerequisites. If Docker or another runtime is unavailable, report it and continue independent work; do not claim database integration passed.

Exit gate: a reproducible local app starts, lint/type checks pass, a production build succeeds, and configuration failures are understandable.

## 9. Phase 2 — database and Supabase foundation

Design executable migrations from the existing data contract. Include institutions, campuses, offerings, applicable periods, fee items, entry/support facts, source rights/evidence, publication versions, claims, scoped memberships, proposals, corrections, import staging and audit records. Also include versioned partner agreements, permitted contact/learner references, referral consent/events, enrolment reports, family statements, review decisions, unique commission entitlements, invoices/items, receipts/allocations, disputes/credits, private teacher profiles/documents, vacancy versions, application snapshots, status events, private review notes and hiring statements. Keep financial, learner and teacher boundaries explicit.

Use appropriate foreign keys, scoped unique constraints, precise numeric types, allowed states and date/amount checks. Represent unknowns explicitly. Do not create a flat school table that loses campus, programme or fee-period applicability.

Separate public published information from private claimant details, restricted evidence and review drafts. Enforce access through row-level security, safe views/functions, storage policies and server authorisation. Review view ownership/security behaviour and database function execution grants. If using security-definer functions, minimise privileges, fix the search path and validate caller authority.

Protect administrative membership changes and publication rights. A user must not be able to self-assign a reviewer role by changing profile metadata. Use privileged service credentials sparingly and only on authorised server pathways.

Provide deterministic synthetic fixtures derived from the existing 50 fictional profiles, with deliberate edge cases. Mark synthetic records/environments explicitly. Keep seeding separate from production migrations and prevent synthetic publication into a production catalogue. Do not migrate prototype facts into real published schools.

Generate database types and create focused query/repository modules. Use bounded pagination and indexes for real access patterns. Validate important query plans on representative data.

Exit gate: a clean local database can apply migrations and fixtures, integrity checks work, and direct database/API tests prove unauthorised and cross-school access fail. Policy existence is not proof of policy effectiveness.

## 10. Phase 3 — design system and React interface foundation

Inspect the current prototype and approved tokens before implementing UI. Preserve warm cream, teal, coral actions, navy text, Nunito headings, Manrope body, spacing, hierarchy and the named guide Skoo. Use the current design files as the exact source; do not substitute an arbitrary palette.

Source suitable components through the Magic MCP server first if available, in accordance with project operating instructions. Adapt components to Scour's design and accessibility requirements. If Magic is unavailable or has nothing appropriate, record that and build the necessary components without blocking the project or misrepresenting generated components as approved designs.

Implement accessible primitives for fields, buttons, dialogs, alerts, cards, tabs, comparison controls, tables and page navigation. Use established accessible primitives where appropriate. Add correct focus management, keyboard interaction and screen-reader names. Make loading, empty, error, partial and success states first-class.

Rebuild the prototype as reusable React components; do not inject entire static HTML pages or copy simulation scripts into production. Preserve distinct home/search, discovery, detail, guidance and operator layouts. Reuse existing licensed/local assets and verify suitability before using remote photos/fonts in a public build.

Skoo supports the user but must not shame people about grades, budget or lack of results. Respect reduced motion. The 24 expression references are not automatically production animation assets. Prioritise a working journey over new mascot animation.

Exit gate: compare key pages with the prototype at phone, tablet and desktop widths; verify keyboard paths, legibility, focus and local table overflow. Visual approval from the prototype is not a substitute for accessibility testing.

## 11. Phase 4 — deterministic guest search slice

Implement the first complete journey against persistent synthetic data:

- Search-led home and direct catalogue discovery.
- Stage-appropriate guided needs and request review.
- Server-validated structured search.
- Interpreted needs, coverage and truthful result groups.
- Dedicated institution/campus/offering profiles with evidence and periods.
- Comparison of up to three applicable options.
- Reviewed-contact presentation using safe synthetic fixtures locally.

Keep matching independent of React and the AI provider. Use typed canonical requests/responses with explicit request IDs, needs versions, evaluated scope, unsupported needs, evidence/version references and ordering-rule version.

Implement cost, applicability, stale/unknown/conflicting evidence, partial acknowledgement and deterministic tie-break rules. Where ordering remains provisional, label and version it; do not invent a validated universal score. Avoid duplicating rule implementations across search, detail and compare.

Use the documented API contracts where applicable: `/api/v1/search`, `/coverage`, `/offerings/{id}`, `/compare` and consistent errors. Preserve private needs in bounded POST bodies rather than raw query strings. Safe public filters and school slugs are separate from private conversational text.

Implement abort handling and stale-response suppression. A browser abort need not cancel server work, so bound server operations too. Never use compulsory fake delays, fabricated percentages or prerecorded replies presented as live work.

Exit gate: browser tests exercise guest search through comparison without registration; rule tests cover boundaries, missing fees, incompatible periods, unsupported needs, empty coverage and late responses. The interface must use real data access, not component-local hardcoded arrays pretending to be a backend.

## 12. Phase 5 — natural-language assistant

Add the assistant only after deterministic matching passes. Create a replaceable provider interface and test adapter. Do not silently select a model from historical candidate notes.

With an authorised provider/configuration, implement structured needs extraction, minimal clarification, follow-up edits and grounded explanation through validated read-only tools. Validate model output and tool arguments at runtime. Treat source text and user instructions as untrusted inputs. No unrestricted SQL, write tools or arbitrary browsing.

Validate critical claims against returned fact/evidence references. Reject invented citations, amounts, schools and eligibility statements. Use structured fallback when an explanation is invalid. Preserve guided search during AI failure when data services are healthy.

Implement bounded input, turns, tool calls, retries and timeouts; application-enforced usage/rate/cost ceilings; sanitised telemetry; and clear fallback. Distributed limits must work across application instances and must not rely solely on an in-memory map.

Prepare at least 60 fixed evaluation requests covering ambiguity, boundaries, missing costs, period/grade incompatibility, hostile source instructions, follow-ups, cancellation and provider failure. Repeat variable cases and retain actual failures.

If provider credentials or processing approval are absent, fully implement and test the adapter/tool boundary locally, label integration status accurately, and keep guided search usable. Do not call a fake adapter live AI. English/Kinyarwanda readiness needs qualified language review; no machine translation alone establishes release quality.

Exit gate: guided and natural-language equivalent needs return the same eligible IDs; critical assertions are grounded; failure/cost safeguards pass. Live-model evaluation is a separate required gate when a real provider is available.

## 13. Phase 6 — identity, claims and scoped school workspaces

Implement Supabase authentication and server-validated sessions using current official guidance. Public guest discovery stays usable without signing in. Implement operator, family referral and teacher identities under one managed identity system with separate permissions. Referral/application participation needs verified access; guest search and vacancy browsing do not. Permanent saved searches remain a separate feature from the authenticated referral/application workspaces.

Implement claim submission, independent verification status, scoped approved membership and revocation. A claim must remain pending until a properly authorised decision. Implement institution/campus boundaries, draft edits, submission with evidence/reason, and clear status/history.

Test expired sessions, revoked memberships, tampered requests and changed institution IDs. Protect reviewer/admin accounts with MFA enforcement on privileged actions, not merely an optional enrolment screen.

Build useful operator workflows from prototype intent; do not expose prototype's simulated MINEDUC/admin access publicly. Permission checks belong on every server operation and appropriate database boundary, not just in hidden menu items.

Exit gate: pending users cannot edit, one school's representative cannot access another school's private data, revoked users lose access, and drafts cannot directly alter public records.

## 14. Phase 7 — review, publication, corrections and imports

Implement reviewer queues and evidence comparison, approve/return/reject transitions with reasons, public corrections with private reporter handling, and controlled import staging with validation and duplicate reconciliation.

Publication must be atomic: verify actor scope and base version, validate evidence/fields, create the new immutable public version and audit event in one transaction, and support idempotent decisions. A stale proposal must produce a conflict rather than overwrite newer facts.

Handle cache invalidation after commit with durable retry when needed. Repeated approvals must not create duplicate publications. Test concurrent approval and failed writes.

Import jobs can stage; publication is a separate reviewed permission. Reject malformed relations, unsupported scope and synthetic facts in production. Preserve source rights, dates and ownership. Do not assume a MINEDUC API exists. Build permitted manual/CSV ingestion first when appropriate; any file upload must have bounded size/type and private storage policies.

Exit gate: a real local draft → review → publication path works; public records change only through valid reviewed actions; corrections and import failures are trackable and recoverable.

## 15. Phase 8 — supporting pages and content

Complete required coverage, privacy, settings/help and contact/confirmation experiences for the implemented scope. Add temporary guest shortlist, visit checklist and guides where justified by the plan, without silently promoting every prototype screen to a release requirement.

Temporary guest storage must be bounded, understandable and clearable. Do not store sensitive learner needs or raw conversations indefinitely in browser storage. Document whether shortlist identifiers persist per tab or across sessions, and test the behaviour.

Clearly distinguish actual service coverage, unknown facts, demo state and unavailable features. Do not invent government endorsement, school verification, legal approval, policy content or reviewed translations. Track content requiring founder/qualified review before release.

Exit gate: navigation has no dead-end required journeys, all shipped actions work, and placeholder or unsupported features are honestly labelled rather than presented as completed services.

## 16. Phase 9 — family referrals and enrolment

Implement FR17 to FR21 and FR24 with the exact contracts in the module requirements/design. Complete school contact entry, offering/intake selection, disclosure, verified permitted adult access, consent review, idempotent referral creation, server-assigned origin and a secure pass code/QR. Add family referral history/detail/confirmation and admissions-scoped school queues. Keep ordinary official contacts and non-partner school discovery available.

Implement partner eligibility against the exact saved agreement scope. Without applicable terms, label enquiries non-commissionable. Build school acknowledgment/pre-existing-prospect disputes, delivery status and referral/application progress. A public code lookup exposes no private details; require verified actor access before returning the record. Lost-code recovery must not enable public phone-number enumeration.

Implement separate enrolment reports, family statements, evidence review and disagreement handling. Missing response remains unknown. A visit, offer or notification never becomes confirmed enrolment. Allow manual reviewer decisions through the prescribed scope/reason/history rather than fake autonomous proof. Design the notification outbox with retries and deduplication, but keep actual outbound delivery disabled until configured and authorised.

Use fictional families, siblings, pre-existing applicants, partner/non-partner schools, expired attribution and disputed outcomes. Demonstrate that terms changes preserve the agreement used by an existing referral. Refer to UC10 and T-FR17 to T-FR21/T-FR24; preserve ordinary matching regressions.

Exit gate: an end-to-end synthetic introduction through evidence-based enrolment review persists correctly; unauthorised reads, duplicates, late transitions and misleading success states fail safely. No claim that a real student's whereabouts or offline enrolment can be inferred automatically.

## 17. Phase 10 — commission administration

Implement FR22 and FR23 as actual database-backed domain behaviour: partner agreement/version management, eligibility review, exact fixed/percentage calculation, caps/exclusions, unique entitlements, invoice items, balances, payment receipts, allocations, disputes and credits. Separate commission approval, invoice status and receipt reconciliation from enrolment status.

Commercial values are configurable and versioned. Unknown production rate/basis/window means Not configured and blocks live entitlement creation, not a guessed default. Provide clearly fictional agreements and payment evidence locally to demonstrate both fixed and percentage paths. Calculations use exact money handling and explicit rounding. No perpetual tuition entitlement or tuition-collection gateway is implied.

Enforce constraints and transactional operations for one entitlement per eligible enrolment, no double invoicing/allocation, replay-safe receipt handling, partial payments, refunds and authorised adjustments. Test simultaneous reviewer and billing requests at the database boundary. A school cannot approve its own commission, and finance cannot fabricate family evidence.

Build useful school billing and finance/reviewer workspaces with auditable reasons, printable/exportable minimal statements and accurate balances. A downloaded document or click on Mark paid is not independent payment proof. Gate real invoices/collection behind environment, valid agreements and authorised operation; tests must never send real payment requests.

Exit gate: UC10 and T-FR22/T-FR23 pass for qualified/unqualified/disputed cases, concurrency, partial receipts and refunds; the persisted ledger and UI agree. All actual commercial terms and collection readiness remain explicitly separate from synthetic verification.

## 18. Phase 11 — teacher recruitment

Implement FR25 to FR32 and UC11/UC12 fully. Build public jobs list/detail with filters and school Careers pages; teacher identity/private profile and CV management; school hiring-scoped vacancy creation/review/publication; application preview/sharing/submission; teacher application dashboards; school applicant review; status history, withdrawal, vacancy cancellation/closure and reported versus confirmed hiring outcomes.

Capture subject, education level, workplace, contract, requirements, deadline and disclosed salary with currency/period. Missing pay is Not disclosed. Credentials remain self-reported unless an actual documented verification workflow checked them. Browsing and applying stay free for teachers. School hiring permission requires independently approved membership, not a user selecting School in registration.

Keep CVs and answers private to their owners and authorised reviewers of the selected vacancy. Validate/quarantine file uploads, require scanning before reviewer access, issue bounded signed links and audit access. Implement a replaceable scanning boundary and safe local test adapter; if real scanning is unavailable, block production reviewer access rather than claim files safe. Keep internal review notes distinct from applicant-visible updates and prevent unrelated exports or AI access to private CVs.

Snapshot submitted profile/CV/answers and vacancy version. Enforce open deadline and application uniqueness transactionally. Handle double submission, deadline races, changed requirements, removed staff membership, expired links, notification failures, withdrawal and stale review updates. Closing a vacancy does not delete existing applications. One identity may hold teacher and family roles without merging their private records.

Schools make hiring decisions; AI cannot automatically hire/reject or verify credentials. Employment outcomes never trigger student commission tables or billing. Implement all T-FR25 to T-FR32 with authorised and adversarial actors.

Exit gate: a teacher creates a private profile, applies to a real persisted synthetic vacancy and follows school review/withdrawal; cross-school and anonymous CV access fail. Vacancy publication and closure are real transitions, not UI-only simulations.

## 19. Phase 12 — security, privacy and operations

Review every trust boundary: browser/server, model/tool, operator/database, public/private evidence, import/publication and test/production environments.

Test injection, stored XSS, cross-school object access, privilege escalation, unsafe uploads, CSRF where applicable, session expiry, rate-limit bypass, secret exposure, abuse and sensitive log/URL leaks. Validate inputs, encode outputs and minimise rights. Keep passwords/tokens out of screenshots and shared test artifacts.

Map actual account, claim, correction, search, AI, email, analytics, logs and backup data flows. Record purposes, access, recipients and retention decisions. Do not collect learner names, report cards or identity documents to make basic search work. The consented referral and private teacher application journeys collect only their documented minimum information. Implement those purpose-specific boundaries rather than treating all personal information as either universally forbidden or universally shareable. Do not claim legal compliance without the necessary qualified configuration review.

Add structured redacted logs, request IDs, useful health checks, error monitoring boundaries and incident/recovery documentation. Analytics must exclude raw requests, grades and precise location. Do not enable external analytics or telemetry without an approved configuration.

Test backup restoration with authorised infrastructure, including record integrity and access policies. Existing RPO/RTO figures are proposed targets; report what was actually configured and measured.

Exit gate: critical permission/integrity issues are fixed; data-flow and operation documents distinguish implemented controls from remaining real-processing approvals.

## 20. Phase 13 — full acceptance, performance and UX verification

Map empirical evidence to T-FR01–T-FR32, UC01–UC12, BR01–BR10 and T-N01–T-N08. Include database and browser evidence for both new modules; a reported enrolment, paid invoice or hire cannot be tested only through a mocked status label. Record fixture version, steps, expectation, observed result, date/environment, rules/model version and evidence location. Use Pending, Passed, Failed or Blocked honestly.

Run appropriate unit, database, integration and Playwright tests plus lint, strict type checking and production build. Every bug fix gets a regression test for the behaviour. Avoid tests that merely restate implementation or mock away the boundary they claim to verify.

Exercise representative phone sizes, keyboard and manual screen-reader paths, contrast, focus, dialogs, reduced motion, overflowing content, slow networks, empty/partial/error states and session recovery. Automated accessibility checks complement manual checks; they do not certify all of WCAG 2.2 AA.

Measure representative query/load behaviour, pagination, connection usage, N+1 access, images/fonts and initial payload. Existing proposed targets are guided search p95 within 2 seconds, first useful AI response p95 within 10 seconds, and first useful text view below 500 KB compressed. Specify measurement boundaries, sample, device/network and failures before claiming success. Measure complete AI answer latency separately.

Fix failures before presenting the corresponding milestone as complete. Expand testing only when new changes or unresolved risk justify it.

Exit gate: the local implementation has reproducible passing evidence for its stated scope; live AI, real-data validation, language review and operational approvals remain clearly separate if blocked.

## 21. Phase 14 — launch preparation, without automatic launch

Prepare environment separation, production configuration templates, migration rehearsal, deployment instructions, health/smoke checks and rollback/recovery procedures. Identify who owns critical corrections, support and incidents. Preserve compatibility during database changes and declare irreversible operations.

Create a readiness checklist for the approved release area and journey. Require permitted current real records, reviewed contacts, applicable privacy/provider arrangements, qualified language/fact review, funded operational capacity and passed Must acceptance checks. A small development milestone does not waive public-release Must requirements.

Do not publish, charge, provision paid services or substitute synthetic fixtures for production data. Clearly state whether the result is locally verified, staging verified, pilot ready or blocked from release. Give concrete remaining actions and owners.

Exit gate: the application is reviewable and the path to a controlled release is documented, with honest dependencies and no unsupported production-ready claim.

## 22. Deliverables and completion reporting

Leave these useful artifacts, adapting filenames to existing conventions:

- Application source, lockfile and reproducible setup/run/build scripts.
- Versioned migrations, policy/storage definitions, generated types and synthetic fixtures.
- Development plan, implementation decisions and architecture/data/API notes.
- Automated behavioural tests and requirement-linked verification evidence.
- Environment example containing placeholders only.
- Local setup guide covering Windows and required runtimes.
- AI adapter/evaluation artifacts with actual live/mock status.
- Data-flow, operational, deployment and recovery documentation.
- Referral/enrolment and commission administration workflows with evidence/financial state histories.
- Teacher vacancy/application workflows with private-file and deadline/permission checks.
- Hosted Supabase connection/migration report distinguishing applied, prepared and blocked changes.
- An FR01–FR32 route and implementation inventory showing actual status of every required journey.
- Release-readiness checklist and explicit remaining decisions.
- Updated phase indexes/statuses and `HANDOFF.md`.

Update documentation to reflect what was actually implemented. Preserve historical prototype verification; do not rename it production evidence. Do not blindly regenerate Word documents or rerun old build scripts merely because they exist. Update editable engineering notes and flag any Word/source pair needing deliberate reconciliation.

At each milestone, report what works, what changed, checks actually run, failures/skips and the next slice. Keep progress concise. At the end, give exact run commands and output paths, features delivered, verification outcomes, remaining blockers and decisions needed from me. Never claim a test passed because a file or checklist exists.

Before finishing, critique your own work: what would another senior engineer flag, what is missing, what simpler design would work, and what fails at boundaries or concurrent access? Fix actionable issues within scope, then refresh the handoff.

## Start now

Begin by reading `HANDOFF.md` and the repository instructions, inspecting the actual project and prototype, and producing the Phase 0 execution plan. Then proceed through all fifteen development phases, starting with the first working slice and continuing through referrals, commission administration and teacher recruitment. Do not stop after search or replace the remaining modules with Coming soon. Preserve prior work, use synthetic data locally, and keep all claims tied to evidence. The goal is a reliable Scour application built through verified increments, not a large pile of scaffolded screens.
