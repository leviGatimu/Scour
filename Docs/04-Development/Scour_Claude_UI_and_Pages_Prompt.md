# Scour Complete Pages and UI Development Prompt

Version 1.0 | 13 October 2026

Copy the instructions below into Claude Code with C:\Users\user\Downloads\scour open. This task completes and polishes the existing application's pages, interactions and necessary API integration. It does not authorise a database restart from scratch, public deployment, live commission collection or real outbound messages.

---

Develop the full Scour interface as a working application. Cover public discovery, authentication, family referrals, teachers, school staff, reviewers and finance. Make the pages coherent, polished, responsive and usable, and connect their actions to the existing backend contracts. Do not stop at a home page, attractive static screens or unconnected dashboards.

## 1 Project root and starting point

The authoritative project root is `C:\Users\user\Downloads\scour`. The Next.js application already exists in `web/`. Work there; do not scaffold another application or use the historical OneDrive root. Preserve existing uncommitted work, shared folders and the current Git branch. Do not commit or push without a request.

Read `HANDOFF.md` and applicable `AGENTS.md` first, then inspect the actual files. The handoff currently reports that local referral, commission and recruitment database migrations/RPCs and tests are complete, while their API/UI work is unfinished. That is a starting record to verify, not permission to assume every claim still holds. Resume the existing work instead of resetting, replacing migrations, inventing parallel tables or using elevated keys to evade policies.

Inspect `web/package.json`, the lockfile, `web/src/app`, components, server/auth/API modules, generated database types, Supabase migrations, seed fixtures and test suites. The repository currently uses Next.js App Router, React, TypeScript, Tailwind and Supabase. Preserve its pinned compatible versions unless an observed problem justifies a documented change. The dev command currently uses port 3102; inspect/reuse an existing server before starting another.

The current sign-in page is operator-focused and only forwards to /workspace or /review. Upgrade it into a coherent multi-role authentication journey. The existing public app has working page families; preserve their business behaviour while polishing their design. Existing database tests are not proof that the unfinished pages work.

## 2 Required reading and authority

Read these sources before implementing:

- `Docs/04-Development/Scour_Claude_Development_Prompt.md` for full product, Supabase and development constraints.
- `Docs/04-Development/Scour_Development_Plan.md` for current milestones, decisions and contradictions.
- `Docs/02-Analysis/Editable-Text/Scour_Product_Requirements_Document.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Production_Requirements.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Referral_and_Teacher_Requirements.md`.
- `Docs/02-Analysis/Editable-Text/Scour_AI_and_Matching_Rules.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Security_and_Quality_Requirements.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Acceptance_and_Traceability.md`.
- `Docs/03-Design/Editable-Text/Scour_Application_Design_Blueprint_v2.md`.
- `Docs/03-Design/Technical-Background/Editable-Text/Scour_Referral_and_Teacher_System_Design.md`.
- `Docs/03-Design/Design-System/MASTER.md` and `Docs/03-Design/Design-System/pages/D-Brand-Redesign.md`.
- Current prototype, branding, Skoo assets and relevant design-system page notes.

Current founder instructions and actual implementation take precedence over stale statements that development is on hold. Preserve FR01-FR32, BR01-BR10, N01-N08 and UC01-UC12. Existing database permission/state contracts constrain UI actions; do not change them simply to fit a convenient component.

Use available UI/UX Pro Max and frontend-design skills. Source suitable components through Magic MCP first as required by repository instructions. If unavailable, record the failure and implement accessible components following the existing conventions; do not stall or claim Magic supplied them. Skill suggestions do not override the approved Scour identity or require unrelated dependencies. Prefer the current API/RPC boundary over changing all mutations to another architecture because of a generic recommendation.

## 3 Plan before implementation

Produce a concise page inventory and execution plan before editing application code. For each route family, identify user, main task, current implementation, required data/RPC/API, access permission, states, primary actions and acceptance evidence. Mark Implemented but needs polish, Missing, Partial or Blocked based on inspection. Dynamic school/job pages are route families, not hundreds of manually copied files.

Compare improving the current page shells with replacing them wholesale. Prefer shared navigation and components plus purposeful task-specific layouts; preserve useful code and semantics. Explain the actual choice. Audit one complete public journey, one account journey and one private workspace before applying broad visual changes.

Use the route catalogue below as task coverage. Preserve existing URLs where practical. If a canonical route changes, provide a deliberate alias/redirect and migrate internal links/tests. Do not create duplicate screens solely to increase page count. A tab, dialog or detail drawer is appropriate when it keeps one task coherent; use full pages for substantial work or independently addressable records.

Then execute all batches in section 13. Ask only about an actual blocking decision that cannot be discovered. Continue independent work and keep brief progress updates. This task authorises the documented page implementation, not another scope discussion about whether teachers or referrals exist.

## 4 Visual direction and polish

Follow the approved Scour identity: cream surfaces #FFFCF4, hero cream #FFF6E3, teal #087F75, dark teal #075E59, navy ink #102E43, coral #FF6348, muted #506561 and soft green #E4F2ED. Use existing semantic tokens and contrast-safe text; coral actions need appropriate dark text. Keep Nunito for headings and Manrope for body/forms using the vendored fonts. Inspect current `web/src/app/globals.css` and layout rather than adding competing token systems.

Use a deliberate type scale, consistent spacing, readable measure and a meaningful hierarchy of actions. Keep friendly discovery expansive and focused; keep workspaces efficient, calm and task-oriented. School pages should feel like a useful institution profile, jobs like a clear vacancy, and reviews like evidence-based decisions. Do not force every page into identical cards, gratuitous graphs or a marketing hero.

Keep the D logo and Skoo identity consistent. Use Skoo sparingly at welcome/help/search moments; do not add distracting mascots to finance tables or imply admission/hiring certainty. The expression sheets are still references, not ready-made transparent animation sprites. No animation task should block functioning pages.

Polish card alignment, image crops, content widths, heading wraps, input heights, icon consistency, tables, forms, breadcrumbs, status labels, sticky actions and footer spacing. Use real authorised data or clearly labelled synthetic records. Do not fabricate partner logos, reviews, awards, enrolment totals, school photos or financial charts. Placeholder images must not imply an actual campus.

Keep public navigation focused on Schools, Ask Scour, Teaching Jobs and appropriate comparison/account actions. Move secondary pages into contextual navigation/footer. Signed-in users see Account and role-specific destinations. Workspaces need an obvious school/campus context and capability-based sidebar. For users managing multiple schools, use an accessible switcher that reloads authorised data and cannot reuse another school's private state.

Use a mobile drawer for dense workspace navigation and readable stacked detail layouts. Tables may scroll locally with clear labels; the whole page must not overflow. Filters should become an accessible mobile sheet. If using bottom navigation, keep it to at most five useful destinations and avoid duplicating all desktop items.

## 5 Public pages and school choice

| Route family | Task and required behaviour |
| --- | --- |
| / | Search-led home with editable request, location/budget/level presets, useful education-stage entry, school cards and a restrained Teaching Jobs entry. No invented adoption statistics. |
| /search | Editable AI/guided needs, clarification, truthful progress/cancel, explicit partial evaluation, explained results and follow-up edits. Keep the current request visible. |
| /schools | Searchable/filterable catalogue with result count, coverage, applied filters, clear/remove controls and usable pagination. Unknown facts stay explicit. |
| /schools/[slug] | School identity, applicable campus/offerings, cost periods, entry facts, location, contacts, evidence and unknowns, comparison/shortlist controls and Careers. Substantial facts precede decorative imagery. |
| /compare | Up to three applicable options, mobile-friendly comparisons, incompatible periods clearly shown and add/remove actions that preserve the remaining choices. |
| /shortlist | Existing temporary guest shortlist, useful empty state, remove/clear actions and limitations on persistence. Do not silently turn it into permanent account storage. |
| /visit | Practical visit checklist and school context. A checklist is not a confirmed booking. |
| /guides | Helpful school-choice content and clear return to search. Content must be reviewed or labelled appropriately. |
| /coverage | Show actual supported areas, levels and fact limitations, and direct users toward supported searches. Distinguish absent coverage from no matching school. |
| /for-schools | Explain profile claims, updates, admissions enquiries and hiring tools accurately; route to registration/claim, without invented pricing or partnerships. |
| /report | Specific correction/report form, minimum private details, confirmation and meaningful failure handling. No direct public publication. |
| /privacy and /settings | Explain actual storage/sharing and usable existing settings/data clearing. Do not invent final policy approval or a language/dark-mode feature that does not work. |

Retain the AI UX goal: the request is editable, progress reports actual stages, cancellation works and results arrive with a restrained transition. No artificial minimum wait, fake percentages or predetermined matches presented as AI. The synthetic banner must reflect actual environment/provider state rather than a permanently hardcoded claim that no AI is connected.

Preserve exact budget boundaries, fee-period scope, unassessed needs, evidence groups, offering versions and payment-neutral ordering. Compare and profile data must match search facts. No empty or failed query may silently become a successful recommendation list.

## 6 Authentication account and recovery pages

Use /sign-in as the existing canonical login route; /login may redirect if useful. Make authentication suitable for families, teachers and verified school staff. One identity can carry multiple capabilities without duplicate accounts or role self-escalation.

| Route or state | Required experience |
| --- | --- |
| /sign-in | Welcoming labelled email/password form, password visibility control, password-manager support, pending state, safe errors, signup/recovery links and preserved intended action. |
| /sign-up | Account creation for ordinary participation; explain email confirmation and next step. Teacher onboarding may add a non-privileged teacher role. School access requires a claim and approval. |
| /forgot-password | Recovery request with safe non-enumerating feedback, bounded resend and delivery limitations. |
| /reset-password | Verified recovery session, password update, invalid/expired link handling and return to sign-in. |
| /verify-email or equivalent | Explain pending confirmation, resend limits, email changes where supported and expired/used link handling. Never claim an email was delivered just because requested. |
| /auth/callback and auth error state | Complete the actual supported Supabase callback/session flow and show actionable failure. Validate return paths and prevent open redirects. |
| /account | Show destinations available to the verified user: referrals, teacher profile/applications and approved school/staff workspaces. An unauthorised action cannot be unlocked by a role picker. |
| /security | Preserve and polish existing password/session/MFA flows. Require the actual database assurance level on privileged actions, not just a checked frontend switch. |
| Session expired and access denied | Return safely to sign-in when needed, preserve allowed intent/drafts and explain insufficient permissions without redirect loops or record enumeration. |

Replace the current restricted next-path logic with a safe allowlisted/internal-path resolver. After signing in to apply for a job or register a referral, return to that authorised task rather than always /workspace. If the user lacks the required role or school authority, offer the account/claim next step instead of a blank dashboard.

Support paste and autocomplete, visible labels and accessible password controls. Do not require users to perform a memory puzzle or disable password managers. Do not offer Google/phone/passkey login unless its provider and callback flow are actually configured and tested. An OAuth-looking button that does nothing is not acceptable.

Auth tests use isolated synthetic accounts and local email capture when available. Do not send real hosted confirmation/recovery mail or expose demo credentials in the browser. Hosted connectivity and provider limitations must be reported separately; a polished local form does not establish hosted sign-up readiness.

## 7 Family referral pages

| Route family | Task and required behaviour |
| --- | --- |
| /schools/[slug]/introduce or equivalent contact flow | Select applicable offering/intake, explain partner/non-partner status, verify adult access, preview shared fields and obtain consent before creating the introduction. |
| /referrals | Family-owned introduction list with school, learner scope, intake, actual state and next action; useful empty state linked to discovery. |
| /referrals/[id] | Referral pass, school acknowledgment/dispute, visit/application progress, evidence-based enrolment status, corrections/cancellation and recoverable next action. |
| /referrals/[id]/confirm | Confirm, dispute or seek help for the exact learner/intake. Missing response remains unknown. Do not show a commission invoice as the parent's debt. |

Use the existing create_referral, family_referrals, referral_detail and related verified RPCs after checking their actual signatures. Preserve origin, consent/version, idempotency, deadline and record scope. A code/QR is not private authorisation. Do not expose learner names through public URLs or lookup responses.

Show referral acknowledgment, enrolment review and billing as separate states. A visit or offer is not enrolment; an eligible enrolment is not a collected payment. The school and family statements remain distinguishable. Give concrete recovery for pending delivery, expired attribution, disputed origin and unavailable evidence.

## 8 Teacher and public job pages

| Route family | Task and required behaviour |
| --- | --- |
| /jobs | Public vacancy discovery by subject, education level, location and contract, with meaningful filters, deadlines and empty/closed states. |
| /jobs/[id] | School identity, actual requirements, workplace, contract, pay period if disclosed, deadline and Apply action. Missing salary is Not disclosed. |
| /jobs/[id]/apply | Sign-in continuation, profile/CV selection, questions, sharing review, deadline-safe submission and a real persisted receipt. |
| /teacher | Compact teacher workspace with profile readiness and actual applications; avoid fake scores or fabricated recommendations. |
| /teacher/profile | Private relevant qualifications/experience/subjects/preferences and document management with scan/upload status. Qualifications stay self-reported unless checked. |
| /teacher/applications | Own applications with vacancy, school, submission date, status and clear detail links. |
| /teacher/applications/[id] | Submitted snapshot, applicant-visible progress, actual interview/offer information, withdrawal and reported/confirmed hire distinction. |

Use the existing teacher_workspace, public_vacancies, public_vacancy, submit_application and review/withdrawal RPCs. Private CVs use the registered upload path, quarantine/scanner state and scoped short-lived document authorisation. Do not change private bucket limits or pretend a missing scanner approved a file.

Prevent duplicate active applications and handle deadline races in the server/database, not solely disabled buttons. Later profile edits do not rewrite a submitted CV/snapshot. The school decides hiring; no tuition commission or automatic AI rejection belongs to teacher recruitment.

## 9 School management pages

Preserve /workspace as the entry to school claims and selection. Use the proposed /school/[id]/... family for scoped tasks unless inspection finds a justified existing canonical structure. Treat route identifiers as untrusted and verify actual institution/campus membership on every read/write.

| Page family | Required work |
| --- | --- |
| /workspace and /school/[id] | Claim/status/approved scope and a task-oriented school overview. Show actual pending work and capabilities, not random revenue graphs. |
| School profile offerings fees and proposals | Existing fact-maintenance workflows with draft, current public value, source/reason, submission and review history. Avoid immediate publication of critical edits. |
| School members/access | Display only membership details/actions the actor may manage; use the existing privileged permission contract. No self-assignment or universal admin switch. |
| /school/[id]/referrals | Admissions queue, acknowledgment/origin dispute, filters and next actions. |
| /school/[id]/referrals/[referralId] | Scoped referral progress, minimal evidence and enrolment report. Schools cannot forge family confirmation or approve their own commission. |
| /school/[id]/billing | Approved statements, invoice detail, actual balances, dispute requests and payment evidence according to billing permission. |
| /school/[id]/jobs | Vacancy list with draft/review/published/closed/filled statuses and applicant counts from real authorised queries. |
| /school/[id]/jobs/new and /school/[id]/jobs/[jobId] | Create/edit a versioned vacancy, review, publish through moderation, close/cancel with consequences and clear deadline/pay fields. |
| /school/[id]/jobs/[jobId]/applications | Applicant review, scoped CV access, shortlist/interview/offer/rejection transitions and separate private notes. |
| School application detail | Review the submitted snapshot and chronological status history; handle stale transitions, withdrawal and confirmed/reported hiring accurately. |

Admissions, hiring, billing and profile permissions are distinct. Hide unavailable navigation for clarity, but enforce denial on the server as well. Revoking membership invalidates future data/document access. Never leave one school's cached private record visible after switching schools.

## 10 Admin reviewer and finance pages

Create a coherent staff shell with /admin as the entry and capability-based navigation. Existing /review, /review/evidence, /review/corrections and /imports are useful routes: integrate them into the shell or provide explicit aliases, retaining tests/bookmarks. Do not duplicate their logic behind new-looking pages.

| Page family | Required work |
| --- | --- |
| /admin | Actual permitted pending counts and next actions for the current staff capabilities. No invented charts, income or active-user metrics. |
| Claims and school directory | Independent claim review, school/campus context, authority evidence, scoped decision and revocation. |
| Publication review and evidence | Before/after facts, sources/reasons, base version, approve/return/reject and stale/conflicting changes. |
| Corrections and reports | Triage, severity, evidence, reasoned resolution and reporter privacy. |
| Imports | Bounded permitted staging, validation/duplicate results and separate reviewed publication. Preserve existing implementation. |
| /admin/referral-reviews and record detail | Origin acknowledgment/disputes, separate school/family statements, evidence and reviewed enrolment decision. |
| /admin/agreements and version detail | Draft/review/activate scoped partner terms using the actual agreement RPCs; incomplete terms block commission eligibility. |
| /admin/commission-reviews | Qualifying evidence and exact saved calculation basis, approval reasons, conflicts and duplicate-entitlement protection. |
| /admin/commission-invoices and invoice detail | Approved items, balances, disputes, minimal statement export, credits and documented adjustments. |
| /admin/payment-receipts or finance detail | Recorded versus verified receipts, partial allocations, replay safety and real remaining balances. |
| /admin/vacancy-reviews | Review legitimate vacancy versions, return reasons, publish/close state and school identity. |
| /admin/access or existing privileged access view | Authorised school/staff scope and revocation workflow with assurance/audit checks. Do not introduce arbitrary user deletion or grant powers absent from the contract. |
| Audit history and service status | Relevant redacted actor/action/version history and actual dependency/configuration status; expose no keys, CV contents or private search text. |

Staff roles are not a single universal administrator: the current contracts distinguish reviewer, referral reviewer, finance and vacancy moderator. Preserve actual MFA/aal2 requirements and restrictions involving staff school membership. Handle additional authentication as a clear step-up flow, not by falling back to the server secret. Read the migrations before defining the access matrix.

Destructive or irreversible actions require an explicit impact summary and confirmation, and only appear where authorised by the backend. Financial actions always preserve history. Do not add school ranking controls, invented analytics services or unrestricted private CV browsing merely because this is an admin area.

## 11 Every page and interaction must work

For each implemented page, exercise loading, success, empty, validation failure, dependency failure, unauthenticated, forbidden, expired session, stale version and long/overflowing content where applicable. State the next action plainly. Do not render all errors as an empty list or hide them only in a transient toast.

Use persistent inline feedback for forms, a focused error summary when useful, field-specific errors and preserved non-secret inputs. Disable double submission without removing the user's understanding of progress. Success comes from the committed result, not the button click. Handle a committed write followed by notification failure without replaying the business action.

Every visible primary action, tab, filter, upload, save, cancel, download, status update and pagination control must have a real result. Remove unfinished controls or show an honest disabled state with the specific dependency. Do not use href="#", empty callbacks or success toasts over unpersisted data. A disabled pending commercial action may be legitimate; document why it cannot operate live.

Create a coherent set of accessible primitives: buttons/links, fields, password controls, select/filter comboboxes, dialogs/drawers, tabs, status pills, notices, skeletons, timelines, tables, pagination, upload/progress and confirmation controls. Use semantic HTML, visible focus, associated labels, meaningful icon names and keyboard operation. Colours supplement text rather than carrying all meaning.

Allow authentication paste/password managers. Manage dialog focus and restore it after closing; announce asynchronous status without excessive live-region noise. Keep sticky headers/actions from hiding focused fields. Support zoom and 320px layouts without full-page overflow. Aim for 44px primary touch targets; use readable body text and contrast-safe muted/status treatments.

Use restrained motion to communicate the user's action: opening a sheet, changing a tab, committing a save or revealing returned results. Avoid animated finance totals, autoplay mascots, repeated entrance choreography and artificial search delays. Respect prefers-reduced-motion with an equivalent useful state. Choose lightweight CSS/established primitives before adding a motion framework.

Create useful loading/error/not-found boundaries for page families. Unknown or unauthorised private records must not leak existence through error messages. Private pages must not be cached across users or included in public sitemap/preview metadata. Preserve public deep links and browser back behaviour without placing private requests in URLs.

## 12 Connect to the existing backend

Complete unfinished module APIs using the current route-handler style. Inspect the handoff's proposed action helper and existing serverEnv, requireActor/sessionDb, budgets, Zod validation and error mapping. Use the already implemented RPCs; keep security-definer checks and database constraints intact. Mask raw constraint/internal SQL errors while preserving safe actionable domain errors.

Server pages read through verified session-scoped clients; client mutations use validated endpoints. Check CSRF/same-origin as appropriate, actor scope, current version, idempotency and operation budgets. Rate limits, deadlines and financial uniqueness cannot live only in React state.

Use the founder's Scour Supabase target as configured in the full-development prompt. Preserve local versus hosted environments and existing database state. Do not reset the database, alter policies to make tests pass, expose secret keys or copy private credentials into this prompt. Current handoff reports hosted migrations blocked by missing management/database credentials; verify actual status and report the exact remaining hosted gap. Continue local interface/API implementation instead of replacing the database with mock arrays.

Use synthetic records for complete demonstration journeys. A test scanner or payment receipt must be visibly synthetic and unavailable for production certification. Do not send real mail, invoice schools, collect money, deploy or process real people while polishing UI. These restrictions do not block building and testing the actual domain workflows locally.

## 13 Execution batches and exit criteria

1. Audit and page plan. Inventory all current and missing pages, navigation, role capabilities and dependencies. Record the implementation sequence and verification strategy before editing.
2. Shared design and shells. Polish primitives, public/auth/family/teacher/school/staff layouts, responsive navigation, focus and state patterns. Validate representative pages before propagating changes.
3. Public discovery. Complete and polish home, search, catalogue, profiles, comparison and supporting journeys. Preserve matching correctness and guest access.
4. Authentication. Complete ordinary signup/sign-in, recovery/callback, safe intended-route return, account destinations, school claims and privileged step-up. Test expired sessions and role boundaries.
5. Referrals and finance. Complete APIs and family/school/reviewer/finance pages through consent, acknowledgment, evidence, review, entitlement, invoice and reconciliation. Test disputes and concurrency as well as the happy path.
6. Teacher recruitment. Complete APIs and public/teacher/school/moderator pages through vacancy publication, private documents, application snapshot, review, withdrawal and hiring outcome.
7. Remaining administration. Integrate existing claims/publication/corrections/imports, permissions and redacted history into the coherent staff shell. All allowed primary actions must persist and return useful outcomes.
8. Full polish and verification. Audit every route family, authenticated role, deep link and responsive layout; fix gaps; document external blockers; update handoff and evidence.

Each batch leaves a working demonstrable slice. Continue until the complete requested interface is delivered or a specific external dependency prevents that operation. A successfully styled home page is not completion of this task. Do not stop after creating the route folders.

## 14 Empirical verification

Use current scripts from `web/package.json`: lint, typecheck, unit tests, DB tests, production build and Playwright journeys. Run them against the appropriate existing isolated environment. Do not run a reset merely to get a fresh test database; follow the approved rehearsal/isolation approach and preserve active work. Capture actual command results; distinguish prior handoff results from checks run now.

Map evidence to FR01-FR32, UC01-UC12, BR01-BR10 and N01-N08. Add tests for new behaviour and bug fixes. Exercise at least these complete paths:

- Guest home search to profile and comparison, including missing fees and explicit partial evaluation.
- Job discovery to intended-route signup/sign-in to private application receipt/status and withdrawal.
- Family introduction to school acknowledgment, enrolment report, family confirmation and independent review.
- Approved commission to invoice, partial verified receipt/allocation and dispute/credit, without duplicate financial events.
- Hiring member creates a vacancy, moderator publishes it, teacher applies, school reviews and records a reported hire.
- Claim, scoped fact edit, review and publication; corrections/imports remain usable.
- Private record deep link, expired session, wrong school, revoked membership, absent MFA, unsafe upload and stale update denial.

Create a route/navigation test that inspects expected links/actions for each role, using realistic authorized fixtures. Test meaningful data persistence after refresh and revisiting detail pages, not only transient success text. Keep fixtures free of real people's data and credentials in reports/screenshots.

Capture and inspect screenshots at 360/390, 768 and 1440px for representative pages from every layout family, plus difficult forms/tables/details. Check all route families for viewport overflow, console/page errors and actionable empty/error states. Include long school names, many filters, long vacancy titles, missing salaries and dense finance rows. Save evidence under a task-specific folder in outputs; do not overwrite the historical prototype screenshots.

Run automated accessibility checks alongside manual keyboard/focus review and screen-reader checks where available. Check labels, contrast, menus, dialogs, tabs, validation, authentication, statuses and uploads. Do not claim WCAG certification from automated tools alone. Fix visible or functional defects found in the review, then rerun the affected checks.

Performance checks include public/private payloads, pagination, avoidable queries, images/font delivery, perceived loading and auth-cache isolation. Preserve existing proposed performance budgets and report measured conditions; do not fabricate successful metrics. Hosted auth, actual scanning, AI and messaging have separate integration evidence if configured.

## 15 Deliverables and completion standard

Deliver working application code in the existing web app, necessary module API wiring, polished shared components/layouts, a verified route/permission inventory, meaningful tests and screenshots, and a concise implementation report under Docs/04-Development. Update relevant engineering notes, implementation-plan status and HANDOFF.md. Do not blindly regenerate Word documents with old one-time scripts.

The route inventory must identify canonical path, user/capability, main action, backend contract, implementation status, checked states and evidence. Report all blocked operations explicitly. Keep all security constraints and synthetic/hosted distinctions visible in engineering documentation, while product copy remains plain and useful.

At completion, report what works, pages implemented/polished, exact run commands, checks actually passed, failures/skips, local versus hosted status and remaining external configuration. Never claim all pages work without exercising their primary actions. Leave no known in-scope defect hidden behind a polished screenshot.

Start now: inspect the existing app and handoff, produce the page plan, then implement and verify all batches. This is a full application UI completion task, not a request for another static mockup.
