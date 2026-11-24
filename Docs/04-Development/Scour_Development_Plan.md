# Scour Development Plan

SDLC Phase 4 Development | Version 0.2 | 13 October 2026

## 0. Full-development continuation (13 October 2026)

Prompt v2.0 adds FR17–FR32 (referrals, commission administration, teacher recruitment) and the founder's hosted Supabase project. Working root is now `C:\Users\user\Downloads\scour` (founder correction; supersedes §1's OneDrive root). Sections 1–8 below are the 7 October record and remain valid for discovery.

### Audit

| Item | Finding | Consequence |
| --- | --- | --- |
| App | `web/` Next 16.4/React 19.3/Supabase app: guest discovery, matching, compare, assistant boundary (no provider), auth, claims, scoped memberships, proposals, atomic publication, corrections, CSV import staging. 9 migrations. | Extend it; no rewrite. Discovery phases 1–8 are a regression baseline, not new work. |
| Baseline (13 Oct) | `typecheck`, `lint` clean; 128 unit and 49 database tests passed against the local synthetic Supabase stack. | Every new milestone must keep these green. |
| Git | Repo pushed to GitHub `main` on founder request; work continues on `codex/full-development`, uncommitted until asked. | No commits/pushes without request. |
| Local Supabase | Docker Desktop started; existing synthetic stack (db, auth, rest, kong) restarted with its data. Storage container not running. | Start Storage for private CV files; never reset the stack without need. |
| Hosted Supabase `cotgsnuyedfzaieocpxi` | Auth reachable; email sign-up enabled, confirmations required. No Scour tables exposed; no buckets visible to the public key. No database password or management token available. | Hosted migration is **blocked**: prepare migrations and a report; do not claim hosted integration. No fixtures or test users there. |
| Membership model | One row per user/institution with no permission types. | Add separate admissions, hiring and billing permissions; existing members keep profile editing only. |
| Magic MCP | Connection timed out again. | Build components by hand on existing primitives (recorded per operating instructions). |

### Module architecture decisions

| ID | Decision | Alternatives | Reason |
| --- | --- | --- | --- |
| D10 | Permissions: `school_memberships.permissions` ⊆ {profile, admissions, hiring, billing}, granted only by an MFA reviewer; platform roles (referral_reviewer, finance, vacancy_moderator) in a private staff table provisioned out of band, each requiring aal2. | One school-admin flag; JWT metadata roles. | FR24/FR29/FR32 require separate scopes; metadata is user-editable. |
| D11 | Intake = an existing `offering_periods` row. Agreement scope rows name exact offering + period. | Free-text intake labels. | Keeps "exact school, offering and intake" (FR17) data-backed and joinable. |
| D12 | Three referral state histories: attribution, enrolment review, billing, each with an append-only event table. | One status column. | Design doc: a single field cannot separate a disputed referral from an unpaid invoice. |
| D13 | Commission calculation happens only in a SQL function inside the approval transaction, using exact integer minor units, basis points and a named rounding rule. | TS domain function. | One implementation; snapshot and uniqueness enforced in the same transaction as approval. |
| D14 | Payment receipts need a second finance user's verification before allocation; allocations and credits never delete history. | Single "mark paid". | FR23: paid needs verified evidence; "Mark paid" is not proof. |
| D15 | Pass code: random code shown at creation, only its SHA-256 hash stored; recovery rotates the code through verified family access. Scanning requires the school's admissions scope. | Plain stored code; public lookup. | Design doc names a hash; a code is not a bearer credential. |
| D16 | Delivery = an admissions-scoped dashboard record. External notifications go to a deduplicated outbox held as `delivery_disabled` until a provider is approved. | Pretend email sent. | Honest delivery state (FR20); no real outbound messages authorised. |
| D17 | CVs in a private Storage bucket under the owner's folder. A replaceable scanner boundary; the local test adapter is synthetic-only. Reviewer access = DB authorisation RPC (audited) under the user's session, then a 60-second signed URL. | Public bucket; client-direct reads. | FR28/FR32 quarantine, short-lived links and actor-checked access. |
| D18 | Applications snapshot profile, qualifications, CV document ID, answers and vacancy version; documents are immutable. One application per teacher/vacancy, with no reapplication after withdrawal (explicit policy). | Mutable references. | FR28 snapshot; uniqueness is transactional. |

### Milestones (continuation)

| M | Content | Completion criteria | Tests |
| --- | --- | --- | --- |
| M12 | Permissions and staff roles migration; grant/revoke functions; account hub. | Self-grant impossible; revoked loses access. | DB: T-FR24/T-FR29 role parts. |
| M13 | Referrals (FR17–FR21, FR24): agreements, learners, consented creation, pass code, school queue, acknowledgment/dispute, progress, enrolment report, family statement, review, deadline sweep, outbox. | Synthetic introduction → reviewed enrolment persists; adversarial reads fail. | DB + API + Playwright T-FR17–21, T-FR24. |
| M14 | Commission (FR22–FR23): entitlement, calculation, invoices, receipts, verification, allocations, credits, disputes, billing views. | Concurrency/duplicate/partial/refund cases pass at the DB boundary; UI balances match the ledger. | T-FR22, T-FR23. |
| M15 | Recruitment (FR25–FR32): profile, qualifications, CV upload/scan, vacancies + moderation, public jobs/Careers, applications/snapshots, review, withdrawal, cancellation, hire statements. | Teacher applies to a persisted vacancy; cross-school/anonymous CV access fails. | T-FR25–T-FR32. |
| M16 | Hosted Supabase report, security review, acceptance evidence, readiness checklist, handoff. | Evidence recorded per test ID with honest status. | Full matrix. |

### Contradictions recorded (13 October)

- §7 below says commission/referral billing is out of scope. This is superseded by the 13 October founder request; real collection and commercial terms remain gated.
- The prompt asks for hosted values in `.env.local`. That file drives the verified local synthetic stack, so pointing it at an uninspected, unmigrated hosted project would break every local check. Hosted values go in the git-ignored `web/.env.hosted.local`, documented in the hosted report.

---

SDLC Phase 4 Development | Version 0.1 | 7 October 2026

Owner: Scour founder. Engineering owner: Claude Code session working under `Scour_Claude_Development_Prompt.md`.

This plan turns the approved prototype and Phase 2/3 contracts into a maintainable application. It is a working plan, not evidence: every milestone records what was actually run in `Scour_Implementation_Status.md`.

## 1. Repository audit (7 October 2026)

| Item | Finding | Consequence |
| --- | --- | --- |
| Root | `C:\Users\user\OneDrive\Documents\ChatGPT\Scout`. `Downloads\scour` mirrors it by junctions/hard links. | Work in the OneDrive root only; never replace links with copies. |
| Git | Repository exists, no commits, everything untracked. Branch `codex/scour-web-foundation` created (unborn). | Nothing committed. Founder decides when to make the first commit. |
| Existing app | None. Prototype is static HTML/CSS/JS in `Docs/03-Design/Prototype`. | New app in `web/`; prototype stays untouched as design reference. |
| Toolchain | Node 24.12, npm 11.8, Git, Python 3.14, Docker Desktop 29.8 (started this session). No pnpm/yarn/psql/global Supabase CLI. | npm is the single package manager; Supabase CLI is a dev dependency run through `npx`. |
| Ports | 3000 is used by another local project (`study-tracker`). 8766 = prototype preview. | Scour dev server uses port 3100. |
| Magic MCP | Configured but connection timed out this session. | UI components are built by hand on accessible primitives; recorded per operating instructions. |
| OneDrive | Project lives inside a synced OneDrive folder. | Risk: `node_modules`/`.next` (~hundreds of MB) sync churn and possible file locks. See Decision D7. |

### Prototype inventory

- 26 application routes: index, search, discover, assistant, fit-profile, school (50 slugs), shortlist, compare, visit, guides, guide, coverage, report, privacy, for-schools, claim, sign-in, dashboard, profile-edit, fees-edit, programmes-edit, submissions, admin, review, imports, corrections, settings.
- `data.js`: 50 fictional records, each one institution/campus/offering with `tuition`, `required` (null = unknown), `period` term/year. 9 records have unknown required charges.
- Prototype matching (experience.js): level, area, mode, one type and known compulsory total only; everything else unassessed. That boundary is preserved and made explicit in the canonical contract.

### Requirement IDs in scope

FR01–FR16, N01–N08 (Production Requirements); BR01–BR10 (AI and Matching Rules); UC01–UC09; T-FR01–T-FR16 and T-N01–T-N08 (Acceptance and Traceability). IDs are preserved and referenced from tests.

## 2. Architecture decisions

| ID | Decision | Alternatives considered | Reason |
| --- | --- | --- | --- |
| D1 | One Next.js App Router application in `web/`, with `/api/v1` route handlers and server modules. | (a) Vite SPA + separate API service; (b) monorepo with shared packages. | Public catalogue/profile pages benefit from server rendering; one deployable keeps matching and permissions in one place. A monorepo adds tooling for a single app. |
| D2 | Matching is a pure TypeScript domain module (`src/domain/matching`) with no React, database or AI imports. Database supplies a bounded candidate read model; the domain evaluates rules. | All matching in SQL functions. | Rules are unit-testable at every boundary, reused identically by search, detail and compare, and independent of the AI provider (BR03, FR02). SQL still narrows candidates by scope with indexes. |
| D3 | Normalised published fact tables (institution → campus → offering → offering period → fee items / entry facts / support facts) plus immutable publication snapshots and append-only audit. Drafts and proposals never touch fact tables; only the reviewed publication function does. | (a) JSON documents per school; (b) full temporal tables. | Database constraints protect amounts, currencies, periods and links; snapshots give immutable versions; simpler than bitemporal modelling. |
| D4 | Money is integer minor units (`bigint`) plus ISO currency in the database, `bigint` in the domain, decimal strings over JSON. | numeric + decimal.js; JS numbers. | Exact arithmetic with no float boundary errors and no extra dependency. RWF has exponent 0. |
| D5 | Public reads use the Supabase anon key against RLS-protected published rows through `security_invoker` views. Privileged service key used only by local seed/admin scripts. Operator writes go through `security definer` functions that check `auth.uid()` scope, with fixed `search_path`. | Service key in server routes with application checks only. | Database enforces authorisation regardless of caller (prompt §3); a privileged key never substitutes for actor authorisation. |
| D6 | Sentence entry before live AI uses a deterministic "basic request reader" behind the same `NeedsExtractor` interface, clearly labelled "not AI". The user always reviews interpreted needs before search. | Hide sentence entry until AI is approved. | Keeps the primary home path useful and honest; AI later replaces only the extractor. No fake AI is presented as live. |
| D7 | Keep `web/` inside the project as instructed, git-ignore `node_modules`/`.next`. Recommend the founder pause OneDrive sync for `web/node_modules` or move development to a non-synced clone if sync problems appear. | Junction `node_modules` outside OneDrive. | Symlinked `node_modules` break Next/Turbopack resolution; the instruction names this root. Risk recorded rather than silently relocated. |
| D8 | Client-side search state uses `requestId` + `needsVersion`; responses for older versions are discarded; fetches use `AbortController`; server work is bounded by statement timeouts and row limits. | Server-sent events/polling. | No measured need for streaming; truthful single "Searching" status (no fake stages). |
| D9 | Guest shortlist/compare selections use `sessionStorage` (per tab), holding only offering IDs, bounded to 20/3 and clearable from settings. No needs or raw text stored. | localStorage; cookies; accounts. | Matches the prototype's tab-local contract and the privacy rule against storing learner needs. |

Versions verified against the npm registry on 7 October 2026: Next 16.4, React 19.3, TypeScript 6.0 (7.0 not yet supported by typescript-eslint), Tailwind CSS 4.3, @supabase/supabase-js 2.117, @supabase/ssr 0.12, Supabase CLI 2.120, Zod 4.6, Vitest 5.0, Playwright 1.63, ESLint 9. Node 24 LTS required.

## 3. Scope stages

| Stage | Contents | Data | Can this session complete it? |
| --- | --- | --- | --- |
| Local implementation | Application code, migrations, policies, tests. | Synthetic fixtures. | Yes. |
| Synthetic demonstration | Board demo with 50 labelled fictional profiles plus edge cases. | Synthetic, `environment = 'synthetic'`. | Yes, locally. Hosting needs a founder decision. |
| Controlled real-data pilot | Permitted real records, reviewed contacts, real participants. | Real, reviewed. | No — needs data rights, coverage decision, privacy/provider review. |
| Public release | All applicable Must checks, operations, recovery, language review. | Real. | No. |

## 4. Milestones

| M | Content | Depends on | Completion criteria | Tests |
| --- | --- | --- | --- | --- |
| M0 | This plan. | Reading | Plan saved; assumptions/decisions visible. | — |
| M1 | Foundation: Next app, strict TS, ESLint/Prettier, env validation, scripts, CI, error/not-found/loading. | M0 | `npm run typecheck`, `lint`, `build` pass; app starts on 3100. | CI job definition. |
| M2 | Supabase schema, RLS, fixtures, generated types, repositories. | M1, Docker | `supabase db reset` applies cleanly; DB tests prove anon cannot read drafts/private data, cross-school writes fail; constraint tests. | `tests/db/*` (T-N01, T-N06, T-N08). |
| M3 | Design tokens, layout shell, accessible primitives. | M1 | Tokens match MASTER.md; keyboard/focus checks; axe on key pages. | Playwright a11y (T-N03 partial). |
| M4 | Guest slice: home, search, discover, offering profile, compare, coverage, contact presentation; `/api/v1/search`, `/coverage`, `/offerings/{id}`, `/compare`. | M2, M3 | Browser journey home → search → profile → compare without account; rule tests for boundaries, missing fees, periods, unsupported needs, coverage, late responses. | T-FR01–T-FR09, T-FR14, T-FR16, BR04/06/09/10. |
| M5 | Assistant adapter boundary, tool validation, grounding checker, limits, 60-case evaluation set. | M4 | Adapter tests pass with test adapter; equivalence of guided vs NL needs; live status = "not connected" until provider approved. | T-FR02, T-FR05, T-FR15, T-N07. |
| M6 | Auth, claims, scoped memberships, drafts/proposals. | M2 | Pending cannot edit; cross-school denied; revoked loses access. | T-FR10, T-FR11, T-N01. |
| M7 | Review/publication transaction, corrections, import staging. | M6 | Atomic, idempotent, conflict on stale base; synthetic blocked in production. | T-FR11–T-FR13, T-N06, T-N08. |
| M8–M11 | Supporting pages, security/privacy/ops docs, acceptance evidence, launch-readiness checklist. | M4–M7 | Per prompt phases 8–11. | Full matrix. |

The first working slice (M4) is guest catalogue → structured search → offering detail → comparison.

## 5. Verification strategy

- **Domain rule tests (Vitest):** pure functions, no mocks of the thing under test; boundary equality, above-budget, missing compulsory fee, stale/disputed fee, period mismatch, once-off fees, zero-valued supported fee, unknown location, unsupported needs with/without acknowledgement, deterministic ordering, payment/sponsor fields absent from inputs.
- **Database tests (Vitest + pg against local Supabase):** run as `anon`, `authenticated` with crafted JWT claims, and as owner; prove policies by attempted reads/writes, not by policy existence.
- **API tests:** route handlers exercised through the running server against the seeded database.
- **Browser tests (Playwright):** guest journey, comparison limit, stale-response suppression with delayed network, keyboard paths, axe checks at 375/768/1440.
- **Evidence:** `Docs/05-Testing/Scour_Acceptance_Evidence.md` maps each T-ID to fixture version, command, observed result, date and status (Pending/Passed/Failed/Blocked).

## 6. Assumptions (challenge these)

1. Synthetic fixtures may add multi-campus/multi-offering and edge-case records beyond the 50 prototype profiles, all fictional and flagged.
2. Prototype "required" charges map to one compulsory "other required charges" fee item; tuition maps to a compulsory tuition item; both recur per stated period.
3. Area matching uses the campus district; prototype "Kigali" area is modelled as Kigali City province containing Gasabo, Kicukiro, Nyarugenge. A record whose district is only "Kigali" stays at province level.
4. Supported needs in the first slice: education level, area (province/district), mode, institution type, budget (amount, currency, period), teaching language. Everything else is an unsupported need kept visible.
5. Academic entry rules are displayed with evidence but not evaluated (unassessed), matching the prototype boundary and BR08.

## 7. Open decisions (not settled by this plan)

| Decision | Owner | Blocks |
| --- | --- | --- |
| Hosting provider, region and data location | Founder + adviser | Any staging/public deployment. |
| AI provider/model and processing approval | Founder + adviser | Live assistant gate (M5 live evaluation). |
| Email provider | Founder | Real account emails beyond local Supabase Inbucket. |
| First real coverage area/journey and data rights | Founder | Pilot. |
| Ordering preferences beyond provisional rule | Founder + education reviewer | Validated ranking. |
| Languages (Kinyarwanda review) | Founder + language reviewer | Release of non-English routes. |
| Commission/referral billing | Founder | Explicitly out of scope; no payments, invoices, enrolment tracking or referral data collection implemented. |
| First Git commit and remote | Founder | Nothing committed yet. |

## 8. Contradictions recorded

- `README.md`, `Docs/README.md`, `Docs/04-Development/README.md` and the PRD say development is on hold; the founder's 7 October instruction supersedes this for local implementation. Indexes updated to "in progress (local, synthetic)".
- PRD "76-route prototype" = 26 application routes + 50 school URLs; consistent with the prototype README.
- Analysis Decisions register refers to old `Docs/Planning`/`Docs/Analysis` paths; left unchanged (historical), noted here.
