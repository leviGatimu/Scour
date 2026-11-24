# Scour Product Requirements Document

SDLC Phase 2 Analysis | Version 0.2 | 13 October 2026

Product owner: Scour founder. Written for the founder, designers, developers, reviewers and future delivery team.

## Product brief

Scour is a free school-choice application for Rwanda. It helps people find the right school for their needs, rather than only find school names. A person describes their budget, area, education level and other needs. Scour clarifies the request, checks reviewed school facts and explains useful options, including what still needs confirmation. The person can inspect dedicated school pages, compare options and prepare to contact or visit a school.

This PRD brings the agreed product direction, production requirements and current design into one product brief. It is a working product baseline; open decisions and release conditions are listed below. It does not certify funding, national coverage, live AI, government access or production readiness. The founder authorised preparation for local development on 7 October 2026. This revision records referral tracking and teacher recruitment as product additions; it does not establish implementation, launch approval or settled commercial terms.

### Relationship to other documents

The charter explains the purpose and ownership. This PRD defines the product problem, outcomes, scope, journeys and priorities. Scour Production Requirements supplies detailed FR01–FR16 and N01–N08 requirements; AI and Matching Rules supplies BR01–BR10. Acceptance and Traceability links them to tests. Phase 3 defines screens, interactions, architecture and API drafts. This PRD adds a product-level baseline without replacing those contracts. Resolve contradictions explicitly and update affected documents together. The 13 October additions are detailed in Scour Referral and Teacher Requirements, which adds FR17 to FR32 and planned tests. Scour Revenue and Teacher Recruitment Plan extends planning; Scour Referral and Teacher System Design extends screen, data and API design. The original discovery contracts remain applicable.

## Problem and intended value

The founder observes that families often learn about schools through friends, personal enquiries and visits. Finding a name is only the beginning. Fees, travel, programmes or learning needs can make a school unsuitable after enrolment, leading to another move and further cost. These observations are the starting hypothesis; local interviews have not established prevalence or proven that Scour reduces transfers.

Our intended value is to help people narrow their choices before spending time and money on visits or enrolment. Scour should expose full known costs, relevant offerings and practical location facts early, while keeping missing information visible. Users should leave with useful options and specific questions to confirm, rather than an unexplained list or a false promise.

### Product advantages we are building toward

- Needs-based discovery with natural-language entry and an equally useful guided alternative.
- Public and private options in one catalogue, with government-aided and international types also represented where supported.
- Dedicated profiles, comparison and confirmation steps in one connected journey.
- Clear cost periods, missing facts, evidence and source dates.
- Free core public use without an account for the first useful search.

These are intended strengths, not a claim that competitors lack them or that Scour is the first to offer them. The quality and usefulness of real facts will determine whether the advantages hold.

## Users and jobs

### Primary users

Parents and guardians choosing for a child, students choosing a school or programme, and families moving or considering a transfer. Counsellors and sponsors may assist them. A useful search must work on a phone and without requiring a learner name or uploaded report card.

The central job is: “Help me find realistic options that fit my needs, understand the differences and know what to ask before I decide.” Budget, area, language, mode, programme and published entry requirements matter differently by education stage; do not force all users into a secondary-school form.

### Teachers and hiring users

Teachers need to find legitimate school vacancies, review requirements, create a private teacher profile, apply and track progress. Verified school hiring staff need to publish vacancies and review only their authorised applicants. A teacher account does not prove qualifications or grant school authority.

### School and operational users

An authorised representative needs to correct and maintain facts for the exact institutions/campuses they manage. A reviewer needs to check authority, evidence, changes and harmful corrections before publication. Education and language reviewers may check assigned rules or content. Data providers supply permitted information under an arrangement; they are not automatically users or authorised publishers.

These role descriptions are product assumptions to validate with real participants. No school partnership or review team is secured by this document.

## Goals and success measures

### Product goals

Help a visitor complete a useful search without payment or account creation, understand why options were returned and identify uncertainty. Enable comparison of applicable facts and a reviewed contact route. Keep critical school facts maintainable through controlled updates. Preserve national ambition while disclosing actual supported coverage.

### Measures for the first real pilot

| Measure | Definition and collection |
| --- | --- |
| Task completion | Observed participant reaches relevant profiles and compares options without facilitator intervention. Record failures and causes as well as completion. |
| Useful choice action | Visitor compares two or three applicable options or opens a reviewed contact/visit action. A click is intent, not completed contact or enrolment. |
| Match integrity | Agreed fixture cases produce expected constraints, evidence groups and critical facts. No invented critical fact or silent essential-need change passes the release set. |
| Understanding of gaps | In observed tasks, users can identify unknown fees, unassessed needs and different periods. Record mistaken interpretations. |
| Data maintainability | Critical published facts have applicable sources/dates; measure stale facts, harmful corrections and review turnaround. |
| Service sustainability | Measure full AI cost per useful search, provider failures, latency and review/support workload against the approved operating budget. |

No adoption or conversion targets are approved yet. The founder must agree task definitions, pilot sample, observation period and numerical thresholds before treating these measures as success gates. Privacy-safe event names may include search_completed, profile_opened, comparison_opened and contact_route_opened; exclude raw requests, grades and precise location from analytics.

Reducing avoidable transfers is a longer-term outcome requiring follow-up evidence. Do not use early clicks or prototype approval as proof of that result.

## Scope and delivery boundaries

### National vision

All Rwanda school types and education levels: public, government-aided, private and international; nursery, primary, secondary, TVET and university. The data model and navigation must allow that breadth. Actual published coverage and supported matching rules grow with permitted facts and validation; do not present partial coverage as every school in Rwanda.

### First public release proposal

Deliver a complete search-to-confirmation journey for a founder-approved area and education journey, with public and private options where sufficiently checked data supports them. The planning proposal is 30–50 verified real profiles. The exact area, level, record count and language scope remain decisions, not new commitments made here. The separate board/demo environment contains 50 fictional profiles and cannot establish production coverage.

A phone-friendly web experience is the current delivery recommendation. A separate native app is later unless the founder revises that choice with user/device evidence. Web-first is not a removal of mobile users from the product. English and Kinyarwanda remain proposed languages; release only reviewed, tested routes.

### Feature priority

Must means required before releasing the affected production journey. Should may be deferred with a recorded reason. Later and outside features must not silently enter the first release.

| Priority | Capabilities | Existing requirements |
| --- | --- | --- |
| Must | Free guest search; sentence and guided entry; clarification; validated matching; grounded explanations and follow-up. | FR01–FR05, FR08 |
| Must | Rich school profiles, applicable facts, comparison of up to three and reviewed official contact routes. | FR06, FR07, FR09 |
| Must | Verified claims, scoped updates, critical-change review, correction handling and permitted administration/imports. | FR10–FR13 |
| Must | Accurate coverage, helpful failure recovery and neutral ordering unaffected by school payment. | FR14–FR16 |
| Must | Permission, privacy, accessible phone use, performance, recovery, data integrity, cost limits and environment separation. | N01–N08 |
| Should | Temporary guest shortlist, practical visit checklist and helpful guides; validate storage and content responsibilities. | Design proposals supporting the core journey |
| Module release pending | Registered school introductions, evidence-based enrolment review and school commission billing. | FR17 to FR24; Must for this module |
| Module release pending | Teacher accounts, school vacancies, private applications and hiring progress. | FR25 to FR32; Must for this module |
| Later | Native clients, cross-device accounts/saved searches, alerts, richer transport information and further institutional tools. | Separate approval and requirements needed |

The current prototype demonstrates some Should features; that does not automatically promote them to production Must. A temporary guest shortlist differs from permanent saved searches. The smallest development milestone may omit operator screens while being built, but public release must meet the applicable Must requirements.

### Outside the first release

Fee collection, school ERP, automatic application/admission decisions, public ratings, unverified quality scores, learner report-card uploads and guessed grade equivalencies. Do not promise full offline search or guaranteed admission. Sponsorship or future paid institution tools cannot purchase match rank, a verified badge or free-core restrictions.

## Referral tracking and teacher recruitment

### Registered introductions and income

Scour needs a sustainable income while families continue to search freely. A school-page view cannot establish that a student enrolled because of Scour. Register an introduction only when a family chooses a supported contact or visit action, verifies the permitted adult contact and consents to sharing with the named school. Save the learner, school/offering, intake, origin, introduction date and relevant partner terms. The school acknowledges a new prospect or disputes a pre-existing application.

Track the visit/application separately from enrolment. The school supplies agreed enrolment evidence; the family confirms or disputes the outcome. Scour reviews the statements, evidence and qualifying conditions. Only an eligible reviewed enrolment creates a commission under active school terms; invoicing and payment reconciliation are separate. School silence, a click, a visit or an offer never becomes a paid outcome automatically. Offline enrolments without a registered introduction may remain unknown. No government student database is required for this flow.

The school pays, not the family. Rates, fixed versus percentage basis, attribution windows, refunds, evidence standards and payment terms remain undecided. A percentage option needs a defined collected tuition period, exclusions and cap; recurring future fees are not assumed. Subscription tools and sponsor services remain alternative income hypotheses. School payments cannot affect recommendations. School-origin applications using Scour software are not automatically recruitment referrals.

### Teacher vacancies and applications

Schools with verified hiring authority create reviewed vacancies with subject, education level, location, contract, requirements and deadline. Teachers browse public jobs and the school Careers section, create a teacher account, complete a private profile, select a CV and review information sharing before applying. School hiring staff review their applicants and publish useful progress such as received, shortlist, interview, offer and rejection. Teachers can track and withdraw applications. School-reported hiring and teacher-confirmed employment are distinct.

Private applications are separate from school discovery and student referrals. Qualifications remain self-reported unless checked. Job browsing and applications remain free for teachers; no hiring commission, public CV directory, payroll or automated hiring is approved. FR25 to FR32 define the minimum recruitment module. The original prototype has not been updated to implement either new journey.

### Delivery and success conditions

Both additions are accepted for documentation and product design. The founder still needs to assign them to a delivery milestone; neither is silently made mandatory for the first school-choice pilot. FR17 to FR32 and N01 to N08 are Must before releasing the respective modules. Measure introductions, verified enrolments, disputes, invoices and collected revenue separately. For recruitment, measure legitimate vacancies, submission completion, school response and confirmed outcomes. New delivery estimates and operating costs require review; the existing budget is not automatically sufficient.

## Core product journeys

### Visitor search and decision

1. Start with a sentence, home location/budget/level presets or an education-stage link. The primary path opens an editable /search/ request. Direct discovery and guided needs remain alternatives.
2. Clarify missing essential details and separate essentials from preferences. Retain unsupported needs visibly; ask before showing matches for only the needs we can check.
3. Show truthful progress and a cancel action. Editing invalidates earlier work; responses must belong to the latest needs. Preserve the request through cancellation and failure.
4. Show explained groups and what was evaluated. Missing required fees never mean free, and an unassessed need never means met. No coverage and no matching options are different states.
5. Open a dedicated school page. Read identity, applicable offerings, cost periods, evidence, unknowns and contact details. Identity precedes imagery; photos do not establish quality or verification.
6. Compare two or three options. Confirm equivalent offering/period scope and keep incompatible or incomplete values visible.
7. Use a reviewed contact route and prepare questions or a visit. The school decides admission and confirms current fees and places; a contact click or checklist is not a booking.

### Guided needs alternative

The current design groups needs into education/location, budget/daily life and other priorities. Submit opens a review dialog, then the user confirms and proceeds to evaluated discovery. It is one form with grouped fields, not an implemented multi-screen wizard. Production needs stage-specific questions and the same matching contract as natural-language entry.

### Representative and reviewer

Claim the exact institution/campus → independent authority check → scoped membership → draft against current published version → submit with required source/reason → reviewer compares evidence and changes → publish or return for correction. A pending claim grants no edit rights; a submitted proposal changes no public fact. Review decisions require a reason. Stale or wrong-scope actions cannot overwrite published information.

### Data and correction work

Record permission and source → privately stage/validate/reconcile records → review proposed changes → publish with history. MINEDUC is an intended partner, not an assumed endpoint. Schools and other permitted sources may support early coverage. A public correction report enters triage and review; the reporter does not publish directly. Assign an owner and prioritise harmful inaccuracies.

## Matching and information contracts

AI translates a request into typed needs and explains returned facts. Validated application rules determine the result groups. Equivalent structured needs must lead to the same eligible record IDs regardless of conversational wording. Use bounded read-only tools; source text cannot instruct the assistant to change rules or publish facts.

For full confirmation, each essential need requires adequate current evidence. Unknown, stale or conflicting required facts lead to a needs-confirmation group. A known essential failure is excluded from confirmed matches. If the user explicitly asks for evaluation of a supported subset, label the result partial and name unassessed needs; never call the full request satisfied. An edit invalidates earlier partial-scope acknowledgement where it changes the needs.

Fees apply to the correct campus/offering and currency/period. Exact budget equality passes; a higher required total fails. Missing compulsory charges prevent a confirmed total. Do not compare a term directly with a year or invent a conversion. Location is not commute time. Published entry minima are not admission probabilities; unsupported grade systems, programmes or support criteria remain unassessed.

Ordering is neutral and explainable. Until preference rules are reviewed, the design uses provisional comparable known totals followed by stable name/ID, with unknowns separate. This is not a universal school-quality score. Preserve version/evidence context across results, details and comparison.

## Experience and quality requirements

### Current visual and interaction direction

Use the approved cream/teal/coral direction, navy text, Nunito headings and Manrope body. The 76-route static prototype demonstrates the page families and current home/search flows. Keep free guest entry, readable labels, a visible request, meaningful status, actionable recovery and predictable navigation. Different tasks deserve distinct discovery, profile, guidance and workspace compositions.

Skoo is the named D guide. The neutral SVG is used by the prototype. Twenty-four still emotion/reaction references are available; expression switching and animation are not implemented. Mascot emotion must support the task without shaming users about budget, grades or absence, and must never imply admission. Text status must work independently of Skoo; respect reduced motion. Full mascot animation is not a prerequisite for a useful first release.

### Quality targets and safeguards

Keep keyboard access, readable contrast, semantic status/errors and local rather than whole-page table overflow. Target WCAG 2.2 AA for released journeys; demonstrate conformance with appropriate checks rather than treating prototype screenshots as certification. Review local language and representative phones/networks.

Existing proposed targets are guided search p95 within 2 seconds, first useful AI response p95 within 10 seconds and first useful text view below 500 KB compressed. Measurement boundary, devices, sample and provider failures must be specified before judging them. These targets are not achieved production results.

Use managed identity and scoped server-side permissions for operators; minimise personal data and resolve actual provider/retention arrangements before real processing. Do not put private request text in shared URLs or analytics. The demo q/run/partial parameters are demonstration state, not a production privacy contract. Keep demo facts, credentials and publication separate from production.

Measure AI usage, cap work, control abuse and retain guided fallback when underlying data services work. If all catalogue services fail, show retry/status rather than invented options. Name support and correction owners; rehearse recovery. Existing RPO/RTO and support targets remain proposed until staffing/configuration and tests support them.

## Dependencies risks and open decisions

The largest dependencies are permitted current data, complete cost periods, reviewed matching rules, user/language evidence, operational owners and sustainable service limits. A polished UI cannot resolve these by itself. The exact deferred planning work must stay visible; this PRD does not mark it complete.

| Decision | Owner | Evidence or action needed |
| --- | --- | --- |
| First production coverage | Founder | Agree area, education journey, records and explicit exclusions based on usable facts and user evidence. |
| Web and mobile delivery | Founder | Confirm web-first/native-later recommendation and actual device needs. |
| Supported languages | Founder and language reviewer | Review terminology and observed search/clarification behavior for each released route. |
| Ordering and academic rules | Founder and education reviewer | Approve deterministic preferences/ties and applicable rules; keep unsupported criteria unknown. |
| Data access and freshness | Founder and data owner | Secure permitted sources, fields, contacts, update responsibility and recheck policy. |
| Claims and review capacity | Founder | Agree independent verification, evidence policy, ownership and workload. |
| Providers and processing | Founder and adviser | Choose replaceable providers after technical evaluation and actual data-flow/configuration review. |
| Pilot success and schedule | Founder | Agree sample, thresholds, capacity, spending ceiling and release conditions. |
| Referral and teacher release priority | Founder | Select milestones and review cost, staffing and tests; no new release date is promised. |
| Referral agreements and evidence | Founder and adviser | Agree participating schools, lawful processing, attribution, fee basis, disputes, refunds and payment terms. |
| Hiring authority and private files | Founder and reviewers | Agree vacancy moderation, credential labels, access, retention and application communication. |

These are accountable roles, not confirmed hires. No current provider prices or purchase recommendation is made here. The existing investment document remains the funding planning reference; actual secured funds, quotes and delivery capacity are unconfirmed.

## Delivery sequence and acceptance

### Proposed development sequence

Start with an isolated synthetic-data implementation: published catalogue → structured search → detail → comparison. Then connect real AI extraction/clarification to those same validated rules. Add verified membership, draft/review/publication and correction/import operations. Validate permitted real records, phones/languages, performance, costs and recovery before the controlled public pilot. This is a sequencing proposal. The 7 October development prompt authorises local implementation of the discovery baseline; new-module milestones remain to be selected. No incomplete Must journey is approved for public release.

The board demo can use the 50 labeled fictional profiles and representative requests. A controlled real-data pilot is a different environment with permitted records and real users. Wider public release follows evidence and operational readiness. Government access need not block synthetic implementation, but synthetic results cannot pass real-data launch gates.

### Product acceptance scenarios

- A guest can complete a useful search and comparison without registration or payment.
- A request with a missing period asks for clarification; a support need cannot disappear silently.
- A partial result requires explicit scope choice and still names unassessed needs.
- Editing or canceling an active search prevents an older response replacing the current request/results.
- A known compulsory total at the budget boundary passes; missing required charges and incompatible periods are visibly unconfirmed.
- Profile and comparison facts use the same applicable offering/version; a fourth compare choice is rejected without losing the existing three.
- A pending claimant cannot edit; an approved representative cannot change another school; drafts do not publish directly.
- A reviewer must supply the required reason/evidence; stale publication cannot silently overwrite a newer version.
- AI failure has guided recovery when data services are healthy; unavailable data produces an honest error.
- Released journeys meet agreed language/accessibility, permission, cost and recovery checks, with coverage stated accurately.

Use existing Acceptance and Traceability test IDs for the detailed procedures. AI evaluation proposes at least 60 fixed requests covering ambiguity, boundaries, missing data, hostile instructions and failures. Retain failures and require no critical fabricated facts or silent essential changes in the agreed release set. This evaluation has not been run against a live model.

### Current evidence and release conditions

The founder has accepted the visual direction. The static prototype has passed 449 browser checks across search and redesign suites. These checks support prototype behavior, not live AI, real school accuracy, user adoption or production security. Interviews, representative-user tasks, real-data checks and provider evaluations remain open.

Before coding, agree the first build milestone, resolve implementation-blocking choices and record accepted scope and conditional items. Before public release, pass applicable Must checks, secure current permitted records, resolve real processing arrangements, demonstrate scoped updates/corrections, rehearse recovery and fund/support the service. Record any exclusion or deferred Should feature with an owner and reason.

### Change control and document status

Version this PRD when goals, scope, priorities or product contracts change. Record owner/date, reason, evidence and effects on requirements, design, budget and tests. Founder confirmation approves product scope; education, language and technical reviewers provide evidence within their responsibilities. This initial PRD is ready for founder review, not final approval of unresolved choices.

## Related project documents

- Phase 1 Project Overview and Charter, Scope and First Release, Risks and Validation Plan, and Investment and Budget Plan.
- Phase 2 Production Requirements, AI and Matching Rules, Data Requirements, Integration and Data Acquisition, Security and Quality Requirements, User Journeys and Use Cases, and Acceptance and Traceability.
- Phase 3 Application Design Blueprint version 0.3 and Design Research and Direction version 0.3; architecture/API drafts version 0.2; current design system and Skoo library.

The current phase indexes provide Word and editable-source links. The prototype is served from Docs/03-Design/Prototype at http://127.0.0.1:8766/ when the local server is running. Local development preparation was authorised on 7 October. Referral and recruitment documentation is complete for review; implementation and production operation are not claimed.


## Revision history

Version 0.2 on 13 October 2026 adds the referral attribution and enrolment verification approach, school-paid commission boundaries, teacher vacancies and private applications, FR17 to FR32 references, and new release decisions. Original matching and free guest discovery requirements are preserved.
