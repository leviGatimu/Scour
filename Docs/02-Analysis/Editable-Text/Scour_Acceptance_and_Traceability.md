# Scour Acceptance and Traceability Matrix

SDLC Phase 2 Analysis | Version 0.2 | 13 October 2026

Owner: Scour founder. Production requirements draft in simple English.

## Functional acceptance checks

This matrix links production requirements to observable tests. IDs refer to Scour Production Requirements; UC IDs refer to User Journeys and Use Cases. All checks are planned, not passed. The founder owns the test evidence and release decision.

| Requirement and journey | Test evidence required |
| --- | --- |
| FR01 UC01 | Guest completes a useful search; no account/payment required. |
| FR02 UC01 | Equivalent explicit form/AI needs produce the same eligible IDs on fixed records. |
| FR03 UC01 | Ambiguous budget period asks a question; strict needs remain unchanged. |
| FR04 UC01 | Known failures excluded from confirmed group; required unknown facts shown separately. |
| FR05 UC01 | Critical explanation facts trace to returned fields/sources/dates; no invented school. |
| FR06 UC02 | School details use correct campus/offering/period and display conflicting/stale facts. |
| FR07 UC02 | Up to three comparisons use consistent cost scope and show unknowns. |
| FR08 UC02 | Changing budget preserves an unchanged programme and mode; no silent relaxation. |
| FR09 UC03 | Reviewed contact routes open correctly; absent route is explicit. |
| FR10 UC04 | Pending/disputed claimant cannot edit; approved claimant assigned only authorised institution. |
| FR11 UC05 | Critical update stays pending until review; history and concurrent change preserved. |
| FR12 UC06 | Report is triaged and evidence decision tracked; spam does not auto-publish. |
| FR13 UC07 | Invalid/duplicate import held; authorised reviewed batch produces traceable changes. |
| FR14 UC01 | Coverage labels match actually supported records/journeys. |
| FR15 UC08 | AI timeout yields actionable fallback; total outage produces no fabricated results. |
| FR16 UC01 | Payment/sponsor changes do not change eligible IDs or ranking. |

Use test IDs T-FR01 through T-FR16 for these families. Define detailed input, fixture version, expected output and observed result in the testing phase. Several examples and negative paths may be needed for each family.

## Quality rules and test environments

| Requirement | Evidence required |
| --- | --- |
| N01 T-N01 | Server permission tests across roles; no secrets in clients/logs; privileged account protection. |
| N02 T-N02 | Reviewed data-flow/retention and applicable approval evidence for actual vendors and data. |
| N03 T-N03 | Manual keyboard/screen-reader checks and accessibility/language review of released journeys. |
| N04 T-N04 | Recorded p95, payload and completion measurements on agreed device/network/load. |
| N05 T-N05 | Backup restore rehearsal, integrity checks, named incident owner and measured recovery. |
| N06 T-N06 | Malformed values, broken links, duplicate candidates and concurrent/import conflicts handled. |
| N07 T-N07 | Cost measurement, application ceilings, abuse limits and guided fallback verified. |
| N08 T-N08 | Synthetic publication blocked; demo accounts/exports remain separated and labelled. |

### Matching-rule tests

BR01–BR10 must be covered by the relevant FR tests. Add budget-equals-boundary, missing compulsory transport, incompatible time periods, unknown coordinates, different examination systems, hostile source content and follow-up changes. Run at least 60 fixed request cases in the AI evaluation suite, with repetitions where output can vary.

### Three distinct evidence stages

- Synthetic: 50 fictional profiles test deterministic behaviour and board presentation; results do not prove actual school accuracy.
- Controlled real-data pilot: permitted current records, real users and school updates establish practical usefulness for the stated scope.
- Public production: operational, privacy, access, recovery and current-data checks pass for each released journey.

Passing one stage does not automatically pass the next. Regression tests must run when model, rules, data handling or provider behaviour changes. A small successful sample does not establish national adoption.

## Acceptance ownership and review records

### Record for every test

Store requirement/test IDs, versioned fixture, steps, expected result, observed result, date, environment, model/rules version, reviewer, status and evidence location. Use Pending, Passed, Failed or Blocked. Never mark a test passed because its document exists. Keep sensitive user data out of shared evidence.

### Critical release blockers

- Invented critical school facts or silent essential-need changes.
- Cross-institution unauthorised edits, secret leaks or synthetic facts presented as real.
- Unresolved actual personal-data processing/hosting requirements.
- Missing evidence for a claimed confirmed cost or eligibility fit.
- Unrehearsed required recovery or no accountable critical-correction owner.

### Who reviews

The founder coordinates testing and scope decisions. Institution/education reviewers check facts and eligibility rules; language reviewers check supported language behaviour; pilot users test usefulness; a qualified adviser reviews actual privacy arrangements. Needed roles are not confirmed team members.

### Analysis exit

Review requirements, use cases, logical data rules, matching boundaries and unresolved dependencies before design. Record what is approved for design and what remains conditional. Analysis can be ready for design while data access is pending; public deployment cannot bypass the affected release checks.

### Public release evidence

Require passed checks for the released scope, current permitted records, approved configuration, actionable error/fallback states, support ownership, budget limits and recovery rehearsal. Document exclusions and known non-critical limitations. Any deferred requirement must have an owner and explanation; no defect is hidden by a broad “complete” label.


## Referral and teacher module acceptance

Scour Referral and Teacher Requirements defines UC10 to UC12 and FR17 to FR32. The following checks extend the existing matrix and remain Pending. Each module must pass its applicable checks and N01 to N08 before release. Existing prototype checks do not verify these additions. Record evidence using the same test record rules above.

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

Rates, school agreements, evidence policy, private-file/retention arrangements and module milestones must be resolved for actual deployment. Use fictional referrals, documents and payments for initial verification; a synthetic confirmation is not production evidence.
