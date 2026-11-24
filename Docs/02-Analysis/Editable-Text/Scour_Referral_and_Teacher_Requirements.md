# Scour Referral and Teacher Requirements

SDLC Phase 2 Analysis | Version 1.0 | 13 October 2026

Owner: Scour founder. This specification defines the referral and teacher recruitment journeys requested for Scour and how their behaviour will be tested.

## Scope and requirement authority

This document adds FR17 to FR32 alongside the original FR01 to FR16. N01 to N08 and neutral school matching remain applicable. Each new requirement is Must before releasing its affected module; this does not assign both modules to the first public release. The founder still needs to choose delivery priority and commercial terms. Acceptance cases below are planned, not passed.

This document extends Production Requirements, User Journeys and Use Cases, Data Requirements, Security and Quality Requirements, Integration and Data Acquisition, and Acceptance and Traceability. It supplies the new module-specific contracts where those earlier documents only described discovery or later institutional tools. Existing search rules and requirement IDs are preserved. When a conflict appears, record and resolve it rather than silently changing either contract.

## Problems and proposed solution

A school-page view does not prove that Scour introduced a learner or that the learner enrolled. The solution is a consented registered introduction, a school acknowledgment, separate enrolment evidence and family confirmation, followed by commission review under agreed partner terms. Direct contact outside the registered flow may remain unattributed. Codes, cookies and location cannot guarantee knowledge of offline enrolments.

Schools also need organised teaching vacancies and applicants. The solution is public vacancy discovery, teacher accounts and private application records reviewed by authorised hiring staff. A teacher creates an account before applying; browsing does not require one. These two journeys share school identity and access controls but have different people, evidence and commercial rules.

## Roles and access

A visitor may search schools and browse published jobs. A verified adult family contact may register an introduction and view the referrals they manage; the interface must identify the learner and intake without relying on a phone number alone. The production identity and parental-responsibility process must be resolved before using real child data.

A teacher uses a private profile and may submit or withdraw their own applications. One account may have more than one role. Being a teacher or parent does not grant school permissions.

A school admissions member handles only authorised school/campus referrals. A school hiring member handles authorised vacancies and applications. Profile editing, admissions, hiring, publication review and finance are separately granted permissions. A commission reviewer checks evidence and disputes; a finance user invoices and reconciles approved commissions. These role responsibilities are not confirmed staffing assignments. No user can grant themselves authority through editable profile metadata.

## Student referral requirements

### FR17 Partner terms and free choice

Allow referrals with commercial eligibility only for the exact school, offering and intake covered by active reviewed terms. Preserve the relevant agreement version. Without applicable terms, an enquiry may still be possible but must be labelled non-commissionable. Partner payment cannot alter school matching, rank or factual verification. Display the referral disclosure and retain ordinary official contact routes.

### FR18 Registered introduction and permission

Before sending an enquiry, verify the permitted adult contact and show which school will receive which fields for which purpose. Record explicit submission/sharing permission and the required guardian process. Store only necessary learner, offering, intake and contact information. The server creates a unique referral, opaque pass code, source and timestamp after validation. A source assigned by the server must not be editable to manufacture attribution.

### FR19 Attribution and duplicate handling

The school acknowledges a new referral or challenges it as a pre-existing prospect within the agreed review process. Preserve evidence and reasons; school silence does not mean acceptance. An attribution deadline expiring is recorded explicitly. Use the agreed source window and intake rather than a last-click cookie. Repeat submission of the same referral must not create duplicate records; different children using one guardian contact remain distinct. School-origin applications are not automatically Scour-origin referrals.

### FR20 Referral progress and participant access

Show the family and school the introduction, visit/application and enrolment progress they are entitled to see. A visit, an application or an offer does not establish enrolment. An offline visit can be attached through a pass code without exposing private data to an unauthorised scanner. Families may cancel or correct an enquiry through a recorded process. Failed delivery must not be shown as a successful introduction.

### FR21 Enrolment verification and disputes

A school reports the relevant enrolment and supplies the minimal agreed evidence. Ask the family to confirm that same learner, offering and intake. Two confirmations do not bypass required evidence review. Missing responses remain unconfirmed; conflicting responses, refunds, suspected fraud and duplicate claims enter review. Preserve each participant's statement and the review reason. No school can approve its own commission or fabricate the family's confirmation.

### FR22 Commission qualification and calculation

Approve a commission only when the accepted referral, agreement, qualifying enrolment evidence and applicable cancellation conditions pass review. Enforce at most one payable commission for an eligible enrolment under the agreed terms, including concurrent requests. Snapshot the agreed fixed fee or percentage basis, currency, collected eligible tuition, cap, exclusions and rounding rule. Missing basis values prevent calculation. Future terms cannot silently rewrite an existing entitlement; corrections require an authorised adjustment with history.

### FR23 Billing and payment reconciliation

Create invoices only from approved commissions. Track issued, disputed, due, partially paid, paid, credited and overdue conditions without confusing them with enrolment status. Reconcile actual receipts, including partial payment and refund/credit adjustments; paid requires verified payment evidence. Repeated callbacks or reviewer actions cannot invoice or charge twice. No tuition collection or automatic split payment is required by this scope.

### FR24 Privacy and referral operations

Keep family contact, learner details, evidence and agreements out of public school pages, pass URLs, analytics and AI prompts. Enforce scoped access, rate limits and restricted evidence storage. Preserve a dated event history and accountable review owners. Set purpose-specific retention and handle withdrawal/deletion and financial-record obligations through an approved policy. Preserve only the legally justified audit information; audit history is not a reason to retain personal data indefinitely. Separate fictional demonstration data from real referrals.

## Teacher recruitment requirements

### FR25 Teacher identity and private profile

Allow an authenticated teacher to create and edit their own profile with relevant subjects, qualifications, experience, location preferences and CV. Qualifications are labelled self-reported unless separately checked. Do not make a public CV directory or expose contact details by default. Account verification does not prove teaching credentials. Search and job browsing remain free; an account is required to submit an application.

### FR26 School vacancy creation and review

Only verified members with hiring permission may create vacancies for their authorised school/campus. Capture title, subject, education level, workplace, contract, requirements, application method, deadline and any disclosed salary with currency and period. Validate the deadline and school scope. Moderate legitimate vacancies through the agreed publication review; draft changes do not instantly publish. Prevent applicant fees, fake schools and unsupported credential claims. Filled or closed vacancies cannot appear open.

### FR27 Public job discovery and detail

Provide a Teaching Jobs list, filters and a dedicated vacancy page. Show applicable subject/level, location, requirements, deadline, status, school identity and reporting action. Show active vacancies under Careers on the school profile. Missing salary means not disclosed, not zero. Listing a job does not guarantee admission, hiring, school quality or credential verification.

### FR28 Application submission and snapshot

Before submission, let the teacher review answers and the exact profile/CV to be shared with this school's authorised reviewers. Record the submitted snapshot, vacancy version and sharing consent. Enforce the open deadline on the server and prevent duplicate active applications per teacher/vacancy. Retry is safe after a connection failure. A later profile or vacancy edit must not rewrite the submitted evidence; handle material changes explicitly. Uploaded files require permitted type/size checks and quarantine/scanning before reviewer access.

### FR29 School applicant review

Show applications only to authorised hiring staff for that vacancy. Allow recorded transitions through received, under review, shortlisted, interview, offer, hired and rejected, with withdrawal handled separately. Record actor, time and appropriate reason without exposing internal notes to applicants. Schools decide hiring; AI cannot automatically reject, select or manufacture credential verification. Bulk actions still require each application's correct school scope and current version.

### FR30 Teacher application progress and withdrawal

Let teachers view only their own applications, meaningful published updates and next actions, and withdraw before completion. Distinguish rejected, withdrawn and vacancy cancelled. Preserve status through notification failure; an email is not the authoritative record. Do not claim an interview date or hiring result unless the authorised school recorded it. Closing a vacancy stops new applications without deleting existing records.

### FR31 Hiring outcomes and recruitment boundaries

Distinguish a school-reported hire from a teacher-confirmed outcome. Confirming employment is separate from accepting an offer; disagreement remains disputed. Do not attach student referral commission terms, tuition percentages or employment billing to teacher applications. Recruitment subscriptions or hiring fees require a separate commercial decision and requirements change. No payroll, automatic job matching or private CV sale is included.

### FR32 Recruitment privacy and abuse controls

Use school-scoped applicant access and private, short-lived document access. Audit downloads and decisions without leaking CV contents into logs. Revoke reviewer access when membership ends. Define retention, reporting, deletion and incident handling before real use. Rate-limit applications and investigate suspicious vacancy or account activity. Keep teachers' employment preferences and application activity out of unrelated family search and advertising.

## Journeys and exception handling

### UC10 Family introduction and enrolment

Choose a school and intake, review disclosure, verify the adult contact, preview sharing and submit. Receive a referral record and pass. The school acknowledges or challenges the introduction. The family visits or applies. The school reports enrolment; the family confirms or disputes it. Scour reviews evidence, applies the agreement and records the outcome. Finance invoices an eligible commission and reconciles payment. The UI explains any pending action and who must act next.

Do not register a commercial referral retrospectively merely because a school page was visited. If the school did not receive the introduction, show retry/pending delivery. If the family has no reliable online access later, an approved staff-assisted confirmation can preserve actor, method and evidence without impersonating a family login. Its standard is an open operational decision. A lost pass is recoverable through verified access, not a public phone-number lookup.

### UC11 Teacher finds and applies for a vacancy

Browse jobs, open the school's vacancy, sign in or create the teacher role, complete a private profile, select a CV and answer questions. Review sharing and submit. View the application receipt and progress, respond to interview/offer information, or withdraw. If the deadline closes during submission, show a clear failure with retained draft input; no application is silently accepted.

### UC12 School recruits and reviews

An authorised hiring member drafts a vacancy and submits it for review. Once published, applicants arrive in the scoped workspace. Hiring staff review, shortlist and record interview/offer decisions. Closing or cancelling the vacancy explains its effect on current applicants. School-reported and teacher-confirmed hiring outcomes remain distinct. An unauthorised staff account cannot see applicant names, CVs or private notes.

## Logical data and integration additions

Referrals need participant ownership, learner scope, school/campus/offering, intake, server-assigned origin, agreement version, sharing consent, acknowledgment, progress and versioned event history. Enrolment reports, family statements, reviewer decisions, evidence references, commission calculations, invoices, receipts, disputes and adjustments remain separate records.

Recruitment needs a private teacher profile, qualifications with evidence status, restricted documents, vacancy versions, submitted application snapshots, review decisions and visible status events. Schools may export only their authorised records for a defined purpose, never the full Scour teacher directory. An approved retention policy governs private records and backups.

School dashboards and manual evidence reconciliation are sufficient for the first prototype of these journeys. No MINEDUC student database is required to register an introduction or review an application. External identity, messaging, storage, payment and data arrangements still need review. Use synthetic fixtures until real processing is authorised. Notifications require separate operational consent/preferences and must not silently become marketing enrolment.

## Acceptance and traceability

Every case below is Pending. Record steps, fixture/version, expected and observed result, actor, environment, date and evidence. Apply N01 to N08 to both modules and retain existing matching regressions.

| Test and requirement | Observable check |
| --- | --- |
| T-FR17 FR17 | Partner and non-partner schools remain equally eligible under identical facts; no terms means no commission eligibility. |
| T-FR18 FR18 | Without verified permitted contact or sharing consent, no introduction is sent; a valid request records exact recipient, fields and timestamp. |
| T-FR19 FR19 | Retry creates one referral; siblings remain distinct; existing-prospect disputes and expired windows are explicit; school-origin traffic is not converted to Scour origin. |
| T-FR20 FR20 | A visit or offer cannot become enrolment; unauthorised pass scanning exposes no personal data; delivery failure is shown accurately. |
| T-FR21 FR21 | Missing family response stays unconfirmed; conflicting evidence blocks commission approval; school cannot submit the family's statement. |
| T-FR22 FR22 | Concurrent approvals create at most one entitlement; unknown tuition basis blocks percentage calculation; terms changes preserve the original calculation snapshot. |
| T-FR23 FR23 | Repeated billing actions or receipts cannot duplicate an invoice/payment; partial receipts leave a balance; refund adjustments preserve the original record. |
| T-FR24 FR24 | Other families, schools, public URLs and AI cannot read referral details; removed roles lose access; retention/deletion preserves only justified records. |
| T-FR25 FR25 | Teacher profile is private; another teacher cannot edit/read it; self-reported credentials do not acquire a verified label. |
| T-FR26 FR26 | Unverified/wrong-school member cannot publish; invalid deadline fails; draft and cancelled vacancies are not advertised as open. |
| T-FR27 FR27 | Published jobs appear on the correct school and job list; missing pay stays undisclosed; filtered results retain real vacancy facts. |
| T-FR28 FR28 | Deadline race and concurrent retries are handled; one active application is created; submitted CV/version stays unchanged after profile edits; unsafe files are unavailable. |
| T-FR29 FR29 | Cross-school CV access, role self-grant and stale review updates fail; authorised transitions preserve actor/history and private notes. |
| T-FR30 FR30 | Teacher sees only their applications, can withdraw, and retains records after vacancy closure; failed notification does not lose a valid submission. |
| T-FR31 FR31 | School-reported hire is not labelled teacher-confirmed; student commission billing cannot be triggered by a teaching application. |
| T-FR32 FR32 | Removed school membership loses document access; signed links expire; private applicant data is absent from analytics, search and shared logs. |

## Release dependencies

Before a referral pilot, settle school agreements, data-sharing arrangements, permitted evidence, identity/guardian handling, attribution and dispute rules, calculation terms, support capacity and privacy requirements. Before recruitment release, settle school hiring authority, vacancy moderation, file handling, retention, applicant communication and legal employment requirements. Rates, thresholds, dates and first-release module priority remain open.

The board may demonstrate these flows with fictional records. No planned test, approval illustration or synthetic payment establishes a real enrolment, hire, revenue amount or lawful production arrangement.
