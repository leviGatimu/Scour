# Scour Referral and Teacher System Design

SDLC Phase 3 Design | Version 1.0 | 13 October 2026

Owner: Scour founder. This design translates FR17 to FR32 into proposed pages, state transitions, data boundaries and API behaviour.

## Design scope and relationship

Scour will add a registered school-introduction journey and a teacher recruitment journey. Keep free discovery and neutral matching unchanged. This document extends the Application Design Blueprint, System Architecture and Flows, and Database and API Design. It supplies the new module design; the existing 76-route static prototype has not been changed and does not contain these implemented services.

Use the approved cream, teal and coral style, Nunito headings, Manrope body and restrained Skoo guidance. Private workspaces should prioritise clear tasks, current status and next action. Account and school-role context must be obvious. Skoo illustrations never imply admission, a confirmed hire or paid commission.

## Student referral pages and interactions

### Public school profile and enquiry

Keep ordinary reviewed contact information. For supported schools, offer Contact through Scour or Arrange a visit beside the contact route. Display commission disclosure if applicable without suggesting the school is more suitable. Open a focused enquiry form for offering/class and intake, permitted adult contact and minimum learner details. Preview the recipient and information shared. Verification and consent happen before submission; no preselected data-sharing permission.

For a non-partner enquiry, explicitly state that it has no commission entitlement. A valid record is created before attempting delivery. Show pending delivery until the school has a usable dashboard record and the delivery result is known. Notification failure is recoverable and does not duplicate the introduction. Do not promise a booked visit until the school confirms a time.

### Family referral workspace

Proposed routes are /referrals/, /referrals/{id}/ and /referrals/{id}/confirm/. Use authenticated or approved verified access; IDs and pass codes alone are not authorisation. The detail page shows school, learner scope, intake, status timeline and next action. Private contact information stays inside the authorised workspace. Provide a recoverable pass code/QR for an offline visit and a way to correct or cancel the enquiry.

Enrolment confirmation asks about the exact learner and intake and offers confirm, did not enrol, incorrect details and need help. Missing response remains pending. Avoid repeatedly pressuring a parent to confirm or displaying invoices as their debt. The family never pays the school referral commission.

### School admissions and commission review

Proposed routes are /school/{id}/referrals/ and /school/{id}/referrals/{referralId}/. Show accepted, awaiting acknowledgment, disputed and action-needed views with only permitted columns. School staff can acknowledge or challenge a pre-existing prospect, attach minimal evidence and report visit/application/enrolment progress. The UI distinguishes school statements from family confirmation and Scour's decision.

Proposed operations routes are /admin/referral-reviews/ and /admin/commission-reviews/. Reviewers see the agreement version, statements and scoped evidence. Approval requires qualifying evidence and a reason. Billing routes /school/{id}/billing/ and /admin/commission-invoices/ show balances separately from admissions progress. Finance cannot invent an enrolment confirmation to issue an invoice.

## Referral state design

Keep three related state histories: introduction attribution, enrolment verification and billing. A single status field cannot distinguish a disputed referral from an unpaid valid invoice.

Introduction starts registered with delivery pending, then awaiting acknowledgment. The school accepts or disputes origin. Cancelled and expired attribution are explicit outcomes. Deadline handling uses agreed terms; there is no automatic acceptance on silence. Retain the source and creation date even when a dispute changes eligibility.

Enrolment starts not reported, then school reported and awaiting family confirmation/review. Evidence leads to confirmed eligible, not eligible or disputed. The qualifying date and withdrawal conditions come from the saved agreement. A family confirmation alone does not settle attribution or commission eligibility. A staff-assisted statement uses its own recorded method and reviewer, not a forged user event.

Billing begins with no entitlement. Authorised review may approve an entitlement, which is then invoiced. Payment reconciliation distinguishes unpaid, partial, paid and overdue balances; disputes and credits are separate associated events. Refunds create authorised adjustments, not deletion of historical receipts. No change to an invoice may rewrite the learner's enrolment history.

## Teacher recruitment pages and interactions

### Public jobs and school careers

Proposed routes are /jobs/ and /jobs/{id}/. Job cards show school, subject, level, location, contract and deadline. Salary has currency and period if disclosed; otherwise say Not disclosed. Use concise filters and helpful empty states. Add Careers to school profiles; hide drafts, cancelled jobs and private applicants. Show closed vacancy detail where appropriate but disable new submission with an explanation.

### Teacher account and application

Proposed routes are /teacher/profile/, /jobs/{id}/apply/, /teacher/applications/ and /teacher/applications/{id}/. Browsing is public; applying requires a teacher role under managed identity. Let an existing user add that role rather than creating another login. Completing a teacher profile does not grant school privileges or verify credentials.

The application flow is profile/CV selection, vacancy questions, sharing review and submission receipt. Use progress text, retained draft inputs and clear upload status. Name what the selected school receives. If an upload is quarantined or the vacancy closes, explain the required next action. Snapshot submitted materials; future profile edits affect future applications only unless an explicit replacement workflow is agreed.

### School hiring workspace

Proposed routes are /school/{id}/jobs/, /school/{id}/jobs/new/, /school/{id}/jobs/{jobId}/ and /school/{id}/jobs/{jobId}/applications/. A scoped hiring member drafts the vacancy, submits for moderation and reviews published applicants. List view supports readable applicant summaries; private CV previews/downloads require short-lived authorised access. Internal review notes and applicant-visible updates are distinct.

Closing a vacancy stops submissions. Cancelling it records a reason and an applicant-visible update. Applications persist for the defined retention period. Status actions show allowed transitions and conflicts. Interview and offer entries identify the actor and actual details; they do not automatically create meetings or messages. Teacher-confirmed hiring is separately shown after a school-reported hire.

## Data entities and integrity

### Referral records

PartnerAgreement stores scoped institution/campus/offering/intake coverage, validity, reviewed version and complete commission/attribution terms. Referral stores managing contact, minimal learner reference, school/offering/intake, server-assigned origin, agreement reference, pass-code hash, consent reference and current version. ReferralEvent records attributed transitions, actor, reason and time. A code is an opaque lookup aid, not a bearer credential for private access.

EnrolmentReport and FamilyStatement preserve separate evidence and method. ReferralReview records Scour's decision and reviewer scope. CommissionEntitlement holds the unique eligible enrolment reference and immutable calculation inputs, with authorised adjustments. CommissionInvoice, InvoiceItem, PaymentReceipt, Allocation, Credit and Dispute retain separate histories. Fees use exact decimal or minor-unit arithmetic and an explicit rounding policy. Missing eligible tuition cannot default to zero.

Use database foreign keys and constraints to keep each learner/referral/enrolment in the same school, offering and intake scope. Prevent duplicate entitlements and duplicate invoice allocation for an entitlement. Idempotency keys bind to actor and operation; the same key with different content fails. Duplicate matching must not merge siblings based only on guardian contact. Application services and database transactions enforce invariants together.

### Recruitment records

TeacherProfile belongs to an identity, with Qualification records labelled by evidence status. PrivateDocument stores owner, storage key, file metadata, scan status and retention classification. Vacancy and VacancyVersion identify institution, campus, hiring owner, requirements, deadline and publication state. TeacherApplication links a teacher to a vacancy and retains a submitted snapshot of answers, consent and document version. ApplicationEvent, ReviewNote and HireStatement distinguish internal decisions, visible status and participant confirmation.

Enforce at most one active application per teacher/vacancy, with an explicit policy if reapplication after withdrawal is later allowed. Check open state/deadline transactionally at submission. Existing application materials remain available to authorised review after a vacancy closes; neither a profile edit nor vacancy edit silently replaces them. Salary is nullable and carries currency/period when present. Financial referral tables never interpret a TeacherApplication as a commissionable enrolment.

## Permission and private file boundaries

Use the TypeScript, Next.js and Supabase baseline already recorded for development. Add scoped permissions for admissions, hiring, referral review and finance rather than a universal school-admin right. Apply database row policies, server authorisation and private storage policies. Privileged service credentials do not bypass actor checks. Reviewers see only assigned evidence; finance receives necessary billing facts rather than unrestricted learner or teacher files.

Private file access verifies owner or current school role at request time, then issues a short-lived URL. Public routes, job cards, pass codes and notification previews must not reveal private CVs or learner information. Validate upload type, size and content; quarantine/scanning blocks access until safe. Restrict exports, audit sensitive access and avoid private data in logs. Role removal revokes subsequent access; bounded signed-link expiry limits already issued links.

AI receives public school/vacancy facts and supported preferences, not applicant identities, CVs, grades or referral evidence. It may explain stated requirements; it cannot approve commissions, admissions, qualifications or hires. Actual retention, deletion and backup handling require reviewed policies. Event history uses the least personal information necessary and must support lawful deletion or anonymisation.

## Proposed API contracts

All routes are proposed under /api/v1. Validate inputs and school/record ownership on the server. Return the relevant version, allowed next actions and a safe request reference. Use idempotent create/financial operations and optimistic concurrency for status changes. Public identifiers do not grant access.

POST /referrals creates a consented introduction with school/offering/intake and an idempotency key. GET /referrals/{id} returns only authorised fields. POST /referrals/{id}/acknowledgments records acceptance or origin dispute. POST /referrals/{id}/enrolment-reports and /family-statements record separate authenticated evidence. POST /referrals/{id}/reviews requires reviewer scope, expected version and reason.

POST /commission-entitlements requires a reviewed eligible enrolment and saved agreement. POST /commission-invoices allocates approved uninvoiced items transactionally. POST /payment-receipts reconciles verified receipt references and amounts; webhook/provider evidence, if later used, must be authenticated and replay-safe. POST /commission-adjustments records credits/corrections without deleting original entries. These routes do not collect tuition from families.

GET /jobs and /jobs/{id} return published public vacancies. PUT /teacher/profile updates the owner's private profile. POST /private-documents initiates a validated private upload. POST /school/{id}/jobs creates a hiring-scoped draft; publication uses a reviewed transition. POST /jobs/{id}/applications checks deadline, consent, documents and uniqueness in one transaction. GET /teacher/applications and /school/{id}/jobs/{jobId}/applications use different scoped views. POST /applications/{id}/transitions and /withdrawals validate actor and expected version.

Use consistent errors for validation, no permission, duplicate request, stale version, closed deadline, evidence missing and temporary service failure. Do not reveal whether another family's referral or teacher profile exists. A successful mutation followed by failed notification remains committed; retry the notification through a deduplicated outbox rather than replaying the business action.

## Verification and delivery boundaries

Implement the T-FR17 to T-FR32 cases from Phase 2 with fictional records first. Add transaction tests for concurrent referral/entitlement/invoice operations, deadline races and stale transitions. Test direct database access as well as API access for cross-school reads, role removal and private files. Exercise expired codes/links, unsafe uploads, notification failure, disputed evidence, withdrawals, partial receipts and credit adjustments.

Verify phone, keyboard and screen-reader paths for disclosure, review, application submission and status. Explain pending delivery, unknown outcome and payment balance accurately. New routes must not regress the existing school-choice and matching journey. Prototype screenshots or old browser checks do not verify these new services.

Before production operation, settle agreements, data processing, retention, moderation, evidence review, staffing, commercial terms and release priority. Begin with manual reconciliation rather than mandatory government integration or a tuition gateway. The founder's documentation request authorises this design update, not deployment, collection of real personal data or implementation in this turn.
