# Scour Production Requirements

SDLC Phase 2 Analysis | Version 0.2 | 13 October 2026

Owner: Scour founder. Production requirements draft in simple English.

## Purpose users and scope

This software requirements specification describes the production Scour app: the service intended for real families and institutions. It states what the system must do before detailed design. It is a draft based on the founder’s direction and existing research; stakeholder interviews and real-data validation remain open.

The board demo with 50 fictional profiles is a separate test environment. It can demonstrate these requirements, but it does not define production data or reduce the national vision. No MINEDUC partnership, API, data delivery or production approval is assumed.

### Product purpose

Help people choose schools that fit their budget, area, education needs and priorities. Core search, AI help, comparison and school contact information remain free. The national vision includes public, government-aided, private and international institutions from nursery through university and vocational training.

### Roles

- Visitor or education seeker: search, compare, ask follow-up questions and contact an institution.
- School representative: claim and manage only approved institution profiles.
- Administrator: review sources, claims, imports, changes, corrections and access.
- Education/language reviewer: review assigned rules or test cases with limited access.
- Data provider: provide permitted records under an agreed arrangement; not automatically a system user.

### Release boundaries

Production requirements apply to each education journey we release. Coverage grows in stages and is disclosed. Web-first delivery and a native app later remain recommendations. Later clients must use the same school facts and matching rules. The first supported area/journey still needs an evidence-based decision.

Core first production release includes grounded search, institution pages, comparison, contact links, school updates and correction review. Public reviews, school-fee collection, automatic admission/application decisions, learner report-card uploads and a school management system are outside this baseline.

### Requirement priority

Must means required before releasing the affected journey. Should means useful but can be deferred with a recorded reason. Later means outside the first production scope. The separate acceptance matrix links requirements to observable checks. A written requirement is not a claim of implementation.

## Functional requirements

### Must requirements FR01 to FR08

- FR01 Guest access: let someone complete a useful first search without an account or payment.
- FR02 Search inputs: accept natural language and a guided form for supported education levels, area, cost period, mode, programmes and priorities.
- FR03 Clarification: ask about necessary ambiguous details and separate essential needs from preferences.
- FR04 Matching: apply validated rules; separate confirmed matches, unknown required facts and known failures. Never silently relax an essential need.
- FR05 Explanations: explain results using returned records, sources and dates. Do not invent institutions, fees, requirements or admission probabilities.
- FR06 Institution pages: show relevant campuses, levels/programmes, costs, contacts, evidence status and missing/conflicting facts.
- FR07 Comparison: compare up to three institutions using consistent fields and applicable periods.
- FR08 Follow-up: preserve unchanged needs, apply an explicit change and explain no-match outcomes.

### Must requirements FR09 to FR16

- FR09 Contact: provide reviewed official contact routes and state that users must confirm current facts and available places.
- FR10 School claims: check a representative through an independent route before allowing edits to the approved institution.
- FR11 Updates: review critical changes before publication and keep an audit history.
- FR12 Corrections: accept an error report, track review status and prioritise harmful misinformation.
- FR13 Administration: review/import permitted records, reject invalid changes and manage role access.
- FR14 Coverage: state actual supported areas, levels and data limitations; never present partial coverage as every Rwanda school.
- FR15 Recovery: explain service errors and offer guided search when AI fails and underlying data services remain reachable.
- FR16 Fairness: payments, sponsorship and profile claims must not buy match position or factual verification.

### Should and later capabilities

A shareable non-personal short list is a Should feature. Saved searches, notifications, native clients and further institutional tools are Later until requirements and privacy decisions support them. Referral and teacher recruitment are now specified additions below; their delivery priority remains open. Do not collect learner identities merely to support a first search.

## Referral and teacher additions FR17 to FR32

Scour Referral and Teacher Requirements is the detailed module specification, including new use cases, data/privacy rules and T-FR17 to T-FR32 acceptance cases. It extends this specification and the supporting data, journey, integration and quality documents for these modules. The original FR01 to FR16 and N01 to N08 remain valid. These new requirements are Must before releasing their module, not an automatic expansion of the first school-choice release.

| Requirement | Required behaviour |
| --- | --- |
| FR17 | Scope partner terms and disclose referrals without affecting free choice or rank. |
| FR18 | Register a verified permitted contact and consented introduction to a named school. |
| FR19 | Preserve origin and school acknowledgment; resolve duplicates and pre-existing prospects. |
| FR20 | Show real referral progress; visits, offers and failed delivery are not enrolment. |
| FR21 | Review school evidence and family statements; hold unknown or disputed outcomes. |
| FR22 | Qualify and calculate at most one commission per eligible enrolment under saved terms. |
| FR23 | Invoice approved commissions and reconcile actual payments and adjustments safely. |
| FR24 | Protect referral details, evidence, access, retention and operational history. |
| FR25 | Provide teacher accounts and private profiles with accurate qualification labels. |
| FR26 | Permit verified hiring members to draft and publish reviewed school vacancies. |
| FR27 | Show public jobs, vacancy details and school Careers sections accurately. |
| FR28 | Submit consented application snapshots with deadline, file and duplicate checks. |
| FR29 | Give scoped hiring staff recorded applicant review and status transitions. |
| FR30 | Let teachers track their applications and withdraw with useful status updates. |
| FR31 | Distinguish reported and confirmed hires; exclude student commission billing. |
| FR32 | Protect private applicant data and files, and handle abuse and role removal. |

School agreements, commission basis/rate, proof standards, staffing, recruitment moderation, actual processing arrangements and release priority remain decisions. Do not collect real personal data, bill schools or report a confirmed outcome merely because this specification exists. The new journeys are not implemented in the current static prototype.

## Quality dependencies and completion

### Quality requirements N01 to N08

- N01 Protect identity, account access, school-edit permissions and secrets.
- N02 Resolve personal-data flows, legal obligations, retention and overseas vendors before real processing.
- N03 Make core journeys readable and accessible, including keyboard/screen-reader and low-bandwidth use.
- N04 Set and verify search latency and payload targets on agreed devices/networks.
- N05 Monitor service health, restore backups and define incident ownership.
- N06 Validate data at boundaries, keep sources/history and reject unsafe imports.
- N07 Measure AI cost, control abuse and provide fallback without a hidden paid AI tier.
- N08 Keep test/demo and production environments separate and prevent synthetic facts from being published as real.

### External dependencies

Real school information needs permission, current facts and manageable updates. MINEDUC is a planned source to approach, not the only possible source. AI, hosting, email and map providers need evaluation. The system must tolerate unavailable integrations without pretending stale or incomplete data is current.

### How we will judge requirements

Use the Acceptance and Traceability Matrix for checks linked to FR and N IDs. The Data Requirements document defines information and integrity rules. AI and Matching Rules defines affordability, eligibility, unknowns and ordering. Security and Quality Requirements expands the N IDs. Integration and Data Acquisition defines external boundaries.

### Open questions

Confirm the first release area and journey, actual user needs, verified datasets, language review capacity, representative verification routes, support staffing and approved hosting configuration. Kinyarwanda and English remain proposed launch languages; release a language only after its quality checks pass.

### Moving from analysis to design

The founder reviews the scope, open dependencies and acceptance criteria, records changes and identifies which journeys are approved for design. Synthetic examples may support design while real-data work continues. Public launch still requires current permitted facts, tested behaviour and an approved operational/privacy arrangement. Phase 2 document completion does not automatically pass those gates.
