# Scour Complete Frontend and UX Rebuild Prompt

Version 1.0 | 14 October 2026

Copy everything below into Claude Code with C:\Users\user\Downloads\scour open. This is the latest frontend instruction and supersedes earlier UI polish and layout-preservation prompts. The founder has accepted the complete page/journey map as the basis for this rebuild.

---

Rebuild the entire Scour frontend and user experience. The current visual layouts and account journeys are rejected. A recolour, larger hero or another layer of cosmetic patches is insufficient. You have authority to replace the frontend shells, page compositions, UI components, navigation and presentation flows across every documented page. Deliver a coherent working application with a deliberate design, not a collection of disconnected forms.

## 1 Working root and boundaries

The authoritative root is `C:\Users\user\Downloads\scour`. The existing Next.js application is in `web/`. Work in this app, preserving the current branch and unrelated uncommitted work. Do not create a parallel app or switch to the historical OneDrive root.

Restart the interface, not the database or business logic. Keep existing Supabase configuration, migrations, data, RPCs, APIs, matching rules, consent contracts, access permissions, financial calculations and private-file safeguards. UI-level routing, page/layout rendering, consumption of existing data and frontend state can be redesigned. Do not weaken validation, alter contracts, reset databases or change secrets to make a screen easier to build.

The existing Next.js/React/TypeScript/Tailwind stack and vendored fonts remain. Preserve compatible locked dependencies unless a concrete frontend need justifies a small documented addition. New components do not require a new framework or generic dashboard template.

Keep tested backend/domain code and useful assets. Replace rejected presentation code deliberately in verified increments. Remove superseded frontend code after its replacement works; do not leave competing CSS layers or two implementations of the same screen. No broad deletion, commit, push, purchase, deployment, real school messaging or commission collection is authorised.

## 2 Source of truth

Read HANDOFF.md and applicable AGENTS.md first, then:

- `Docs/03-Design/Scour_Page_and_Journey_Map.md` — approved planning basis for all pages, views, account journeys and five product experiences.
- `Docs/02-Analysis/Editable-Text/Scour_Product_Requirements_Document.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Production_Requirements.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Referral_and_Teacher_Requirements.md`.
- `Docs/02-Analysis/Editable-Text/Scour_AI_and_Matching_Rules.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Security_and_Quality_Requirements.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Acceptance_and_Traceability.md`.
- `Docs/03-Design/Technical-Background/Editable-Text/Scour_Referral_and_Teacher_System_Design.md`.
- `Docs/03-Design/Design-System/MASTER.md` and the official D/Skoo assets.
- `Docs/04-Development/Scour_Development_Plan.md` and actual web app/test files.

Older screenshots/prototypes identify Scour's brand and intended capabilities. They do not require preserving the rejected screen structures. Earlier instructions to make the implementation match current layouts are superseded here. Earlier backend-development prompts do not expand this task into database work.

Inspect actual state instead of trusting stale handoff notes. A previous inventory found 56 page route files; some older notes incorrectly say their UI/API work has not started. The new page map names 57 pages/subviews, with aliases and system states distinguished. Inventory current routes and missing functionality before changing anything.

Use UI/UX Pro Max and frontend-design skills where available. Obtain suitable components from Magic MCP first as required by repository instructions; if unavailable or unsuitable, document it and build accessible components without stalling. Use the existing project architecture when general skill recommendations conflict with its validated contracts.

## 3 Define the application experience before coding

Produce an experience plan with:

1. A page inventory mapping every ID in the page map to canonical route/view, intended user, primary task, existing data/action contract, required states and test evidence.
2. Five shells: public discovery, family, teacher, school and authorised Scour staff. Authentication and personal security/settings are shared.
3. Before/after journey maps for signup/login and the four main task paths.
4. A concise visual specification for typography, spacing, surfaces, imagery, components and motion.
5. Low-fidelity compositions for Home, school profile, signup/first use, family home, teacher application, school home and staff review at phone and desktop sizes.

Consider two plausible layout approaches for the main shells. Choose deliberately based on Scour's tasks and audience. Critique the plan against the founder's complaints: generic account directory, confusing after-signup destination, disconnected pages, poor imagery and weak hierarchy. Revise the plan where those problems remain.

Show a concise plan, then execute. Do not stop after writing the plan or ask for approval after every routine step. Resolve ordinary visual and frontend decisions yourself; report genuine contract/configuration blockers and continue independent pages.

## 4 Brand and visual quality

Keep the approved Scour identity: warm cream, teal, coral actions and navy ink; Nunito headings, Manrope body; the D logo and Skoo mascot. Use existing semantic colour tokens with contrast-safe foregrounds. The new layouts should look intentional and finished, with a clear type hierarchy, consistent spacing, proportionate controls, meaningful imagery and polished details.

Public pages can be spacious and image-led. Auth pages must focus on their task. Private workspaces must feel efficient and connected, with compact chrome, scoped context, useful record lists and purposeful detail compositions. Do not put the same hero, card grid and public footer on every page. Avoid giant empty dashboards, generic revenue charts and explanations of internal implementation in product copy.

Create one coherent component system for controls, fields, dialogs, drawers, tabs, notices, status labels, skeletons, record lists, tables, timelines, pagination, uploads and confirmation. Reuse behaviour and tokens, not an identical composition for every task. Decorative effects must earn their place.

Skoo should add personality in search, welcome and helpful empty states. Keep finance/review interfaces restrained. Do not imply admission, factual verification or hiring certainty through mascot expressions. Existing emotion sheets are references, not production-ready animated assets.

## 5 Navigation and persistent context

Public primary links: Find a school, Explore jobs, How Scour works. Keep Explore jobs exactly. Logo goes Home; For schools is secondary; Saved and Sign in/Account are utilities. Remove Ask Scour and Compare from primary navigation while preserving search and comparison through their contextual controls and existing routes.

Signed-in users need a reliable account/workspace menu, current context and permitted destinations. Use a stable session-checking state, not a flash of Sign in or stale private information. Public discovery remains accessible after login.

Private shells need a compact app header, role-appropriate sidebar/mobile drawer, active state, task heading, safe context switcher and a clear route back to discovery. School/campus selection is visible where necessary. Switching context clears inappropriate private frontend state and reuses authorised existing queries.

Preserve useful deep links and browser back/forward behaviour. A role label, route parameter or frontend purpose preference never grants permission. Hide unavailable navigation for clarity and retain existing server enforcement. Avoid redirect loops between account, security and sign-in.

## 6 Account experience must make sense

One identity can be a family user, teacher and approved school member. Stop treating /account as the default directory of every role. Present a relevant task home with one clear next step and an explicit workspace switcher when needed.

If signup started from a vacancy or school introduction, retain the intended task and record context through authentication/email confirmation. Return to that task instead of forcing generic onboarding. Missing teacher profile steps should lead back to the intended application. Do not require the user to find the vacancy/school again.

For generic signup without intent, offer a short optional purpose choice: Find a school, Find a teaching job, or Manage my school. This is navigation intent, not permanent exclusive role assignment. Permit changing context later without another account. Do not ask irrelevant teacher questions of families or school-claim questions of teachers.

Families with no introductions get a helpful discovery action. Teachers get an actionable profile/application home. Pending school claimants see the actual status and next action. Approved members enter their authorised school tasks; one-school users should not repeatedly select that school. Staff must satisfy existing capability/MFA rules and receive their relevant queues. There is no public Admin registration choice.

Complete sign-in, signup, verification, forgot/reset password, account menu, logout, security and settings using existing supported flows. Treat checking session, unconfirmed email, pending claim, approved access, expired session and denied access distinctly. Allow password managers, paste and appropriate autocomplete. No fake OAuth button or fabricated delivery confirmation.

## 7 Complete every page in the accepted map

Use the page map as the exhaustive catalogue, not merely its first few public routes. Account for every ID P01-P12, A01-A08, F01-F04, T01-T05, S01-S14, D01-D12 and H01-H02. Tabs/subviews can remain tabs; /login stays an alias and /auth/error a state. Dynamic school/job routes serve records without duplicated files.

Public and choice pages: Home, catalogue, editable search, full school profile, comparison, shortlist, guides, visit preparation, jobs, vacancy detail, For schools and coverage. School profile sections include overview, applicable offerings/requirements, fees, location/contact and Careers, with useful imagery and contextual actions.

Family pages: school introduction, introduction list, detail/pass/progress and enrolment confirmation/dispute. Preserve distinctions among school acknowledgment, visit/application progress, reviewed enrolment and payment. Families do not owe Scour commission invoices.

Teacher pages: task home, private profile/CV, vacancy application, own application list and detail. Preserve submitted snapshots, deadline handling, qualification labels, private file/scan status, withdrawal and reported versus confirmed hire.

School pages: claims/selection, task home, profile and offering/fee editors, proposal history, admissions queue/detail, billing/detail, vacancies/create/edit, applicant list and individual applicant review. Profile, admissions, hiring and billing capabilities differ. Reuse authorised contracts and keep critical fact publication separate from draft changes.

Staff pages: actual task home, claims/publication, evidence, corrections, imports, referral review/detail, agreements, commission/finance, invoice reconciliation, vacancy moderation and access management. Finance and review are distinct permissions. Use actual counts and assigned records; do not invent analytics or universal staff access.

Support: reporting and accurate privacy information, plus existing help/FAQ content. Do not invent final legal policies, government endorsement, chat, tuition payment gateways or ERP/payroll modules to fill space.

## 8 Home and school imagery

After coherent shells/account journeys are established, build a substantial homepage with a taller balanced hero, school imagery and useful varied sections. Suggested wide-screen hero range is 600-700px, responsive to content and viewport; keep the main search accessible on typical laptops. Mobile height follows content instead of a fixed desktop value.

Keep sentence search central, with existing location/budget/level presets grouped clearly underneath. Refine the teal landscape and Skoo placement without covering inputs. School cards should have substantial 16:10 or 3:2 photo areas, strong names, clear applicable facts and aligned Save/Compare/View actions.

Use suitable existing local images or properly licensed imagery stored under web/public/images. For fictional schools, label generic photos illustrative, never verified campus photos. Frontend-only image mapping can use current identifiers; do not add database fields. Supply varied crops, responsive dimensions, lazy loading and graceful fallbacks.

Home sequence: search hero, schools to explore using existing available records, education levels, how Scour works, useful cost/location/learning guidance, teaching opportunities, school tools, concise FAQ and footer. A longer page must contain useful distinct sections, not empty height, repeated calls to action or fabricated testimonials/statistics.

## 9 Frontend behaviours and states

Every implemented screen needs its applicable loading, first-use/empty, populated, validation, dependency failure, forbidden, stale-version and expired-session states. Forms need useful labels, inline errors, preserved non-secret input and clear submission outcomes. Status must identify who acts next and what the user can do.

Every visible action must work through existing behaviour: links, filters, search, pagination, tabs, save/compare, uploads, drafts, applications, review transitions and exports. No href="#", empty handlers, mocked private records or success toast without committed evidence. A deliberately unavailable operation should explain the exact dependency and not pretend to work.

Use intentional lightweight transitions for menus, dialogs, status changes and returned results. Respect reduced motion; do not insert fake search delays, animated fake totals or constant page-load effects. The app should retain context and provide immediate feedback without requiring users to repeatedly reload to understand their state.

Handle dialog focus, keyboard navigation, labelled icon controls, live status announcements, contrast, zoom and touch targets. Prefer meaningful semantic HTML and existing accessible primitives. Dense data should be locally scrollable or reflow on mobile without overflowing the entire viewport.

## 10 Existing backend integration boundary

Consume current authenticated session/account data and existing APIs/RPCs. Preserve their payloads, validation, consent versions, returned states, exact money, file limits, record versions and authorisation. Frontend page/layout adaptations may use the existing verified session functions; do not introduce a privileged bypass.

Do not copy secret keys, change .env files, reconfigure Supabase, reset local/hosted databases, invent endpoints or rewrite server business logic for this task. If an essential UX step lacks a supported operation, document the exact gap, build an honest unavailable state and continue the independent UI work. A missing integration is not justification for fake persistence or a fake account role.

Preserve neutral school matching, free guest discovery, unknown/stale fees and periods, partial-scope consent, application snapshots, approved school authority and reviewed commission eligibility. No visual redesign changes who may see private CVs or confirm a learner's enrolment.

## 11 Execute in verified batches

1. Audit current UI and test representative journeys; create the experience plan and route/state inventory.
2. Rebuild shared primitives and five shell layouts; validate representative phone/desktop compositions.
3. Rebuild authentication, account continuation, first-use states and workspace switching.
4. Rebuild school discovery, search, profiles and choice tools.
5. Rebuild family introduction and progress experiences.
6. Rebuild teacher discovery/application/profile experiences.
7. Rebuild scoped school and staff workspaces, including record detail, review and finance presentation.
8. Complete homepage imagery/support content, then audit the entire product and refine inconsistencies.

Each batch must be functioning and reviewable. Do not stop after the homepage or a component library. Preserve working contracts as frontend files are replaced; remove obsolete presentation only after equivalent actions have been verified. Record useful screenshots throughout.

## 12 Verification and completion

Exercise real synthetic browser journeys with the existing isolated test setup: family discovery to enquiry/confirmation; teacher vacancy to authentication/profile/application/withdrawal; school claim/pending/approved tasks; staff/MFA review; finance detail and permitted existing reconciliation actions. Test persistence after refresh, back navigation, session expiry, wrong school, revoked membership, closed vacancy, unsafe upload, stale action and recoverable error.

Use current repository scripts for lint, typecheck, tests, build and relevant Playwright regressions. Run meaningful frontend/integration checks without changing database contracts or resetting shared environments. Do not mock away the action boundary and report it as verified. Use existing synthetic fixtures; do not send real mail, payment requests or mutate real people's records.

Inspect screenshots at 360/390, 768 and 1440px for every shell and representative forms/lists/details. Audit all page families for overflow, console errors, broken links, long content and missing states. Include keyboard/focus and accessibility checks. Automated accessibility tools alone do not certify usability or complete WCAG conformance.

Maintain a completion matrix for all 57 page/view IDs: canonical route, shell, primary action, states checked, data contract, screenshots, test evidence and any blocker. A page file existing or a polished screenshot is insufficient evidence of completion.

Deliver the rebuilt frontend, coherent navigation/account journeys, actual functioning existing actions, screenshot evidence and a concise report under Docs/04-Development. Update HANDOFF.md and implementation notes without blindly regenerating Word files or running old one-time scripts.

At the end, report exact run commands, implemented page coverage, checks actually run/passed, failures/skips, external blockers and what remains. No production-ready claim without relevant evidence. Critique the finished experience once more and fix in-scope problems before reporting completion.

Start now. Treat the accepted page map as the foundation and the current UI as replaceable. Design the connected experience first, then rebuild and verify the full frontend.
