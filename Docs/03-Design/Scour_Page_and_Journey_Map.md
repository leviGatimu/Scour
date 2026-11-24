# Scour Page and Journey Map

Phase 3 Design | Experience redesign proposal | 14 October 2026

Working root: C:\Users\user\Downloads\scour.

## Purpose and current evidence

The founder wants to rethink the entire interface before sending another implementation prompt to Claude. This map defines the necessary pages, connected journeys, navigation and layouts. It proposes a frontend redesign while preserving the app's existing permissions, matching, domain behaviour and private data boundaries. No app implementation is performed by this document.

Inspection found 56 Next.js page.tsx route families in web/src/app. That count includes /login as an alias and /auth/error as a system state. File existence does not prove a completed or usable page. School and job detail routes render multiple records; each school does not need a separately coded page. Current route presence is recorded below to support a redesign audit, not certify behaviour.

The current /account page presents family, teaching and school destinations as a broad directory. AccountMenu shows Sign in while session state is unresolved. These code observations motivate clearer account destinations and stable session presentation. They do not establish the result of a browser usability study.

The approved visual identity remains cream, teal, coral, navy, Nunito, Manrope and D/Skoo. The screen compositions and frontend navigation can be redesigned. Database changes, new commercial terms, unrelated product modules, deployment and real-data operations are outside this page-planning task.

## Experience structure

Use five coordinated experiences within one product:

- Public discovery helps anyone find schools or teaching jobs without an account.
- Family space helps a signed-in person continue their own introductions and confirmations.
- Teacher space helps an applicant prepare a private profile and follow job applications.
- School space gives approved members the specific tasks they are authorised to perform.
- Staff space gives Scour reviewers and finance users controlled queues and decisions.

Authentication and personal settings are shared. One identity can use several spaces. Purpose selection changes navigation, not permission. No registration option grants school or staff authority. A useful account landing explains the next task rather than requiring everyone to study all roles.

## Public navigation

Primary navigation: Find a school, Explore jobs, and How Scour works. The logo opens Home. How Scour works links to a real home section; from other pages the link includes the home route. For schools is a secondary link. Saved is a compact existing shortlist utility; Sign in becomes Account or the active workspace control when authenticated.

Search is prominent in Home and accessible from school discovery. Ask Scour is an interaction, not another competing primary destination. Comparison is a selection task reached from cards, school profiles and a comparison tray. Its existing /compare page remains directly addressable without occupying primary navigation.

Do not introduce a second Teaching jobs menu next to Explore jobs. Use helpful information and policy links in the footer. Private workspaces replace the public marketing shell with an app shell and a deliberate Explore schools/Back to discovery action.

## Public and choice pages

| ID and page | Existing route | Main task and next step |
| --- | --- | --- |
| P01 Home | / | Taller search-led hero, school imagery and useful sections; start search or browse an education level. |
| P02 School discovery | /schools | Browse/filter public and private options with disclosed coverage; open a school or start a need-based search. |
| P03 Search workspace | /search | Edit needs, clarify and understand evaluated results; refine or inspect a returned option. Progress, clarification and results are states of this page. |
| P04 School profile | /schools/[slug] | Understand the institution and applicable offering before comparing, saving or contacting it. |
| P05 Comparison | /compare | Compare up to three compatible options; remove/change choices without losing the remaining context. |
| P06 Saved schools | /shortlist | Manage the existing temporary shortlist; open a profile or compare. Do not promise account-synchronised storage. |
| P07 Choosing a school guide | /guides | Learn practical questions about costs, fit and visits; return to relevant discovery/checklist actions. |
| P08 Visit preparation | /visit | Prepare a checklist for a selected school; does not create a confirmed appointment. |
| P09 Teaching job discovery | /jobs | Filter actual published vacancies; open a vacancy. |
| P10 Vacancy detail | /jobs/[id] | Understand subject/level, workplace, requirements, deadline and disclosed pay; apply when suitable. |
| P11 For schools | /for-schools | Understand profile, admissions and hiring tools; begin the approved claim/sign-in path. |
| P12 Coverage and sources | /coverage | Understand actual areas/levels and evidence limitations; choose a supported search. |

School profile sections should include Overview, Offerings and requirements, Fees, Location/contact and Careers. Use sections or tabs with meaningful deep-link/back behaviour, not separate loosely connected websites. A gallery is a component of the profile; illustrative demo images must not imply verified campus photography. An enquiry is a distinct task reached from the profile.

Home needs a deliberate sequence: search hero, photo-led school discovery, education levels, how the process works, practical choice guidance, teaching opportunities, school tools, short FAQ and footer. Its length follows useful content and composition. Long empty containers and repeated search promotions do not improve the product.

## Shared authentication and account pages

| ID and page | Existing route | Main task and next step |
| --- | --- | --- |
| A01 Sign in | /sign-in | Sign in and resume the saved permitted task; /login is an alias, not a second design. |
| A02 Create account | /sign-up | Create an ordinary account; explain actual confirmation and resume the intended journey. |
| A03 Verify email | /verify-email | Explain pending/expired confirmation and supported resend; retain intended school/job context. |
| A04 Forgot password | /forgot-password | Request recovery with safe feedback; guide the user to the actual next step. |
| A05 Reset password | /reset-password | Set a password through valid recovery state; handle invalid/used links. |
| A06 Account home and workspace choice | /account | Show a relevant next action and accessible switcher for available workspaces; avoid a large directory by default. |
| A07 Account security | /security | Existing security/MFA tasks, with clear assurance requirements and outcomes. |
| A08 Settings | /settings | Existing personal/device preferences and data clearing; do not invent stored settings or notification integrations. |

For someone signing up from a school enquiry or vacancy, continue that task instead of opening a purpose chooser. For someone starting from generic signup, a short optional choice can live within /account: Find a school, Find a teaching job, or Manage my school. This is first-use navigation, not a mandatory new role table or a separate full-page wizard.

Returning users should see their permitted recent context or a clear available destination. An approved one-school user should not repeatedly choose the same school. Multi-role users can switch context explicitly. Avoid showing sensitive cross-role records together just because they share an identity. A denied or pending school account receives the claim/status path, not the approved dashboard.

Do not place an Admin signup choice on public registration. Staff are separately authorised. Treat session checking, signed out, signed in, email unconfirmed, pending claim, approved access and expired access as distinct states. An unresolved session must not flash signed-out actions or reveal stale private content.

## Family pages

| ID and page | Existing route | Main task and next step |
| --- | --- | --- |
| F01 School introduction | /schools/[slug]/introduce | Verify permitted access, select offering/intake, review sharing/terms and send the existing enquiry. |
| F02 My introductions | /referrals | See own introductions with school, learner scope, progress and next action; an empty state returns to school discovery. |
| F03 Introduction detail | /referrals/[id] | Follow acknowledgment, visit/application and reviewed enrolment outcome; show a secure pass and available correction/cancellation actions. |
| F04 Confirm enrolment | /referrals/[id]/confirm | Confirm/dispute the exact learner and intake or seek help; return to the introduction detail. |

F02 is the family task home after an introduction exists; generic /account supplies the relevant welcome/next action when none exists. A pass/QR preview belongs in F03 as a panel/dialog. It is not a separate dashboard and its code does not authorise private access. No family billing page is needed because the school pays Scour's referral commission.

Keep saved schools and visit preparation in the shared discovery tools. Do not promise cross-device saved searches, family reports or a private chat inbox absent from the product contract. A reported enrolment and a confirmed eligible outcome remain distinct.

## Teacher pages

| ID and page | Existing route | Main task and next step |
| --- | --- | --- |
| T01 Teacher home | /teacher | See real application activity and the next relevant profile step; browse jobs or resume an application. |
| T02 Private teacher profile | /teacher/profile | Prepare subjects, levels, qualifications, experience and CV; preserve self-reported/verified distinctions. |
| T03 Apply for a vacancy | /jobs/[id]/apply | Review the selected profile/CV and answers, share with the selected school and receive a persisted receipt. |
| T04 My applications | /teacher/applications | Follow own applications, deadlines and actual published updates; open the detail. |
| T05 Application detail | /teacher/applications/[id] | Inspect submitted snapshot and history, take available offer/interview actions or withdraw. |

CV management and qualifications are sections of T02, not new unrelated document pages. Missing profile steps reached from T03 retain the intended job and return to its application. A hire reported by a school does not become teacher-confirmed employment automatically. Avoid readiness percentages that do not reflect actual required fields and document state.

## School pages

| ID and page | Existing route or hosting view | Main task and next step |
| --- | --- | --- |
| S01 Claim and select school | /workspace | Identify a school, submit a claim, inspect pending/returned status, or choose an authorised school. |
| S02 School task home | /school/[id] | Show actual work awaiting this member, scoped school/campus and authorised destinations. |
| S03 School profile editor | Existing /workspace profile editor | Review published identity/contacts, draft changes and submit for review. Redesign the current view; a nested route is optional. |
| S04 Offerings and fees editor | Existing /workspace edit sections | Edit applicable offering/period facts with evidence; never turn unknown costs into zero. Use tabs/subviews before inventing new pages. |
| S05 Submission history and detail | Existing /workspace proposals | Follow current draft/review/publication states and reasons. A proposal detail drawer can provide context. |
| S06 Admissions introductions | /school/[id]/referrals | Acknowledge or challenge origin and identify pending actions. |
| S07 Introduction detail | /school/[id]/referrals/[referralId] | Record permitted progress/evidence; view separate family and Scour outcomes. |
| S08 School billing | /school/[id]/billing | Inspect actual invoices, balances and permitted dispute/receipt actions. |
| S09 Invoice detail | /school/[id]/billing/[invoiceId] | Understand eligible items, receipts, credits and remaining balance without rewriting enrolment evidence. |
| S10 School vacancies | /school/[id]/jobs | Manage actual vacancy drafts and published/closed jobs; create or inspect one. |
| S11 Create vacancy | /school/[id]/jobs/new | Enter role, workplace, requirements, deadline and optional disclosed pay; submit for moderation. |
| S12 Vacancy detail and edit | /school/[id]/jobs/[jobId] | Manage the version/state and view applicants; explain closure/cancellation consequences. |
| S13 Vacancy applicants | /school/[id]/jobs/[jobId]/applications | Review scoped applicants, filters and hiring progress. |
| S14 Teacher application review | /school/[id]/applications/[appId] | Inspect submitted materials/private notes and record authorised hiring decisions. |

Profile, admissions, hiring and billing are separate capabilities. A member sees only the appropriate navigation and actions; server checks remain authoritative. Membership administration is a panel/action only where an existing contract permits it; do not add a universal school-owner switch. A multi-school switch must clear inappropriate private frontend state and request the new authorised context.

## Staff pages

| ID and page | Existing route or hosting view | Main task and next step |
| --- | --- | --- |
| D01 Staff task home | /admin | Show real assigned review/finance work and next actions for the verified staff capabilities. |
| D02 Claims and publication review | /review | Review authority and submitted school changes with actual evidence and versions. |
| D03 Evidence review | /review/evidence | Inspect assigned evidence and decision context; not an unrestricted private-file browser. |
| D04 Corrections review | /review/corrections | Triage reports, evaluate evidence and record a reasoned resolution. |
| D05 Import staging | /imports | Inspect permitted imports, validation and duplicate candidates before reviewed publication. |
| D06 Referral review queue | /admin/referral-reviews | Identify origin/enrolment disputes and evidence requiring review. |
| D07 Referral review detail | /admin/referral-reviews/[id] | Compare school/family statements, saved terms and evidence; record the authorised decision. |
| D08 Partner agreements | /admin/agreements | Draft/review/activate scoped versioned terms through existing capabilities. Agreement detail may be a panel. |
| D09 Commission and finance workspace | /admin/commission | Separate eligible review, entitlements, invoice/receipt work and disputes through task tabs rather than one long form. |
| D10 Invoice detail and reconciliation | /admin/commission/invoices/[id] | Inspect actual balances, evidence and permitted allocations, credits or dispute resolution. |
| D11 Vacancy moderation | /admin/vacancy-reviews | Review vacancy legitimacy/requirements and publish/return/close under assigned authority. |
| D12 Access management | /admin/access | Inspect/manage only existing permitted staff/school access with assurance and audit requirements. |

Keep the existing review/import routes as canonical pages or explicit aliases into a consistent staff shell. Role changes must not duplicate or weaken their logic. Finance, referral review and vacancy moderation remain distinct. Action detail belongs beside its evidence, not in a disconnected generic settings form. Audit trails live on record detail and authorised existing views; a new organisation-wide audit page is optional only if its contract exists.

Do not add admin charts with invented usage/revenue, unrestricted CV access, school ranking controls, mass email campaigns, ERP/payroll or destructive account-management actions to make the app appear larger.

## Support pages and system states

| ID and page | Existing route | Main task |
| --- | --- | --- |
| H01 Report information | /report | Report a specific inaccurate school/job fact with a usable receipt/error state. |
| H02 Privacy information | /privacy | Explain current actual sharing/storage and approved policy status accurately. |

Help/FAQ content can live in Home and Guides initially. About, expanded help articles and final legal-policy pages are content proposals, not required functioning modules invented by this map. Add them only when there is real content and an owner.

The following are states or service handlers, not extra marketing pages: /auth/error, authentication callback, loading/empty/dependency errors, 404, forbidden/private-record not-found, email unconfirmed, expired session, required MFA, unsafe upload, stale update, closed vacancy, cancellation and successful submission. Provide complete designs for them. Preserve /login as an alias. Do not count modal confirmations, card galleries or tab selections as extra product pages.

## Connected journeys

School choice: Home or catalogue → clarify/search → profile → save/compare → chosen school's introduction → authentication only if needed → review sharing → receipt → progress → requested confirmation. School contact remains usable through ordinary official routes. No account is required for the first useful search.

Teacher application: job list → job detail → Apply → authentication if needed → missing private profile steps → resume intended application → preview sharing → receipt → applications/detail → authorised school update or withdrawal. A profile edit never silently rewrites a submitted snapshot.

School setup: For schools → authentication → claim/search school → explicit pending status → approved scoped school home → authorised profile/admissions/hiring/billing task. No frontend purpose selection bypasses claim approval.

Staff work: authentication → required verification/MFA → assigned queue → scoped record and evidence → reasoned decision → refreshed persisted outcome and next record. The school cannot approve its own commission, and finance cannot manufacture a family confirmation.

Returning use: validate current identity/capabilities → restore an allowed intended task or relevant workspace → see actual recent records/next action. Multi-role users switch space without merging private records. A stale selected workspace does not grant access.

## Page composition rules

Public shell uses a focused top bar, generous content width, school imagery and a useful footer. Search has request/editor and results rather than a marketing hero. School profile has clear identity, a deliberate gallery, readable facts and a contextual action area. Jobs use requirements-first composition.

Auth shell focuses on one decision/form with small brand reassurance and a direct back link. Family/teacher shells show own tasks and records with compact app navigation. School/staff shells use a stable sidebar, scope/account controls, task heading, clear primary action and detail area. Private workspaces do not repeat the full public marketing footer.

Each screen needs one primary purpose, clear heading, relevant context, next action and useful first-use state. Scope choice belongs in an explicit switcher, not repeated explanatory paragraphs. Do not fabricate activity to fill dashboards. On mobile, navigation becomes a drawer and detail layouts stack; dense tables scroll locally.

Every design includes loading, useful empty state, validation, failure/retry, no permission and long content where applicable. A submitted action and committed result are different moments. Preserve input after recoverable failure. Signing in, saving or navigating should update the interface without contradictory header state or losing selected school/job context.

Motion supports actual state transitions and respects reduced motion. Accessible focus, labels, contrast, touch targets and keyboard behaviour belong in every page design. More animation is not a substitute for meaningful task continuity.

## Redesign sequence before another Claude implementation prompt

1. Agree this page/journey map and distinguish required pages from tabs, dialogs and optional content.
2. Establish five shell layouts and shared visual primitives using the existing Scour brand.
3. Design representative compositions for Home, school detail, signup/first use, family task home, teacher application and school/staff review. Include phone and desktop, empty and error states.
4. Walk those compositions through the connected journeys and remove lost context or unnecessary choices.
5. Apply the agreed compositions to every page/view in the catalogue, then write the focused frontend implementation prompt.

The next deliverable is wireframes or reviewable screen designs based on this map, not another broad instruction to make everything professional. No database or API changes are authorised by this planning step. If a desired interaction lacks an existing contract, record the gap rather than inventing frontend success.

## Verification of this map

Route presence must be checked against the actual Next.js tree; all current page families should be mapped as a required screen, existing subview, alias or system state. Presence does not mean usability, integration or permission checks passed. Existing code and handoff evolve, so re-audit before implementation.

When the redesign is implemented, evidence must cover complete family/teacher/school/staff journeys, primary actions and persistence, refresh/back behaviour, restricted access, upload/session failures, responsive screenshots and accessibility. Historical static-prototype checks cannot verify the redesigned application.
