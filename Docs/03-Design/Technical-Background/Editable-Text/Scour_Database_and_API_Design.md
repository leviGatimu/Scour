# Scour Database and API Design

SDLC Phase 3 Design | Version 0.2 design revision | 6 October 2026

Owner: Scour founder. Production design draft in simple English.

## Proposed data model

Use a relational catalogue with explicit applicability and provenance. An institution can have several campuses; each campus can have several education offerings. Fees, entry rules and support facts belong to the correct offering and period. UUID keys and controlled reference tables are proposed. This is a design contract, not executable migrations.

| Entity | Important fields and integrity |
| --- | --- |
| Institution / campus | Institution ID, name, type; campus ID, institution FK, district/location, optional coordinates. A source identifier is unique within its issuing source, not assumed nationally unique. |
| Offering / period | Campus FK, level, grade/programme, curriculum/qualification, mode, intake/period. Keep applicable dates and published version. Validate level-specific combinations. |
| Fee item | Offering/period FK, currency, decimal amount, compulsory flag, charge category, recurrence, evidence FK and known/disputed status. Amount is non-negative; NULL is unknown, never zero. |
| Entry/support fact | Offering FK, criterion type, education system, grade/programme scope, applicability and evidence. No cross-system equivalence without an approved rule. |
| Source / evidence | Source identity, rights record, obtained/reviewed time, document/reference, effective dates, owner and restricted storage path. Public citations exclude private documents. |
| Claim / membership | Applicant account, institution/campus scope, evidence and status. Approved membership only; revoke and audit role changes. |
| Proposal / publication | Base version, proposed changes, evidence, status, reviewer and time. Atomic approval creates a new public version; only one accepted version per scope. |
| Correction / import / audit | Private reporter data separately; triage/reference; staging batch and errors; append-only audit actor/action/old-new version IDs. |

### Constraints and read model

Enforce foreign keys, scoped uniqueness, allowed status transitions and fee/date constraints in the database. Index published level/area/mode/period queries and exact source IDs; benchmark before adding extra indexes. Public reads use a sanitised published view. Keep audit/evidence history while applying approved retention to personal fields. Unknown, disputed, outdated and not-applicable are distinct statuses.

## Matching and API contracts

### Canonical search request

POST /api/v1/search receives requestId, needVersion, language, level, area, applicablePeriod, offering selectors, currency, budget amount/period, mode, essentials and preferences. Numeric limits, supported enums, length limits and compatibility are validated server-side. Location is optional and minimised. Unsupported/ambiguous needs return clarification instead of guessed matches. Retain unsupportedNeeds and any explicit partial-evaluation acknowledgement tied to the current needVersion. Editing needs invalidates earlier acknowledgement; consent is never inferred from a model response or a URL flag.

### Canonical search response

Return searchId, needVersion, interpretedNeeds, coverage, orderingRuleVersion, groups {confirmed, unknown, excluded}, bounded results/cursor and service status. Include unassessedNeeds and evaluated scope so the client can explain a partial result. The server must enforce evaluated-scope rules and must not label unsupported essentials as confirmed. Each result contains institution/campus/offering/version IDs, evaluated constraint outcomes, cost components/total status, evidence references and dates. Excluded totals and reasons are summarised; do not dump the whole database.

### Editable search and client state

The primary UI is /search/ with a sentence that can be edited before, during and after work. Extraction and guided forms must resolve to the same typed needs and matching contract. Use requestId and needVersion to associate status and results with the latest request. Changes/cancellation invalidate client results for older versions; retries have explicit identity/idempotency semantics. Final timeout, turn, text and request limits require service testing; the demo 1,200-character text cap is only a prototype value.

Progress may use ordinary request state or a bounded polling/event channel if service duration warrants it. Choose after measurement; no new streaming endpoint is approved by the visual design alone. Report actual stages or a simple truthful “Searching” status. Do not invent percentages, internal work or compulsory waits. Screen-reader announcements and reduced motion are client responsibilities.

The demo q/run/partial URL parameters are not production API contracts. Private request text belongs in a bounded POST body with approved handling, not query strings, analytics or share links. A production share link may contain safe filters or a suitably access-controlled opaque reference; retention and access rules remain to be decided.

### Public and assistant routes

- GET /api/v1/coverage: supported areas, levels, periods and completeness notes; not a fabricated national coverage count.
- GET /api/v1/offerings/{id}: published facts and citations; conditional version/ETag support for cache refresh.
- POST /api/v1/compare: maximum three offering IDs and applicable period; same data/rules as search.
- POST /api/v1/assistant: bounded turns/needs, structured extraction and validated tool calls; no arbitrary SQL, write tools or unrestricted browsing.
- POST /api/v1/corrections: fact ID, description, optional source/contact; private handling and a safe acknowledgement reference.

### Authorised school and review routes

POST /claims creates a pending claim, not edit access. POST /schools/{id}/proposals requires approved scoped membership and baseVersion. POST /review/proposals/{id}/decision requires reviewer permission, evidence and a valid transition. POST /imports stages permitted records; separate reviewer confirmation publishes them. Prefix all with /api/v1. Actor identity comes from the session, never from a trusted client role field.

### Errors and limits

Use {code, message, fieldErrors, retryable, requestId}. Examples: 422 clarification/validation; 401 sign-in needed; 403 wrong scope; 409 version conflict; 429 bounded usage with retry guidance; 503 dependency unavailable. Public matching remains usable without AI when the database is healthy. Apply pagination, timeouts, request/body/turn limits and rate budgets; final values must be load-tested.

## Publication safety and privacy

### Critical update transaction

- Lock/check the publication base version and reviewer scope.
- Validate proposed fields, periods and required evidence; check duplicate/campus/offering relationships.
- Create immutable publication version plus audit event in the same database transaction.
- Commit once with an idempotency key; repeat requests return the previous decision, not duplicate versions.
- Schedule cache invalidation after commit. If invalidation fails, retry via a durable job; public payloads still expose source/version dates.

### AI tool boundary

Model produces a constrained need extraction or read-tool request → server validates it → matching service executes a parameterised query → returns bounded public facts → explanation is checked against returned fact/evidence IDs. Reject unsupported citations or amounts. Timeout or validation failure falls back to structured results; never let fluent language override deterministic affordability or eligibility checks.

### Proposed access policy

Guest: published catalogue and own request/correction acknowledgement only. School member: scoped drafts/proposals, not publication or other schools. Reviewer: assigned queues/evidence and decision rights. Import job: staging only. Service publication role: transaction pathway only. Administrative role grants require MFA and audited access. If a backend service credential bypasses database row policies, the server must still enforce actor scope and minimise that credential’s use.

### Data processing choices still open

Choose permitted hosting, identity, AI, analytics, email and backups after mapping personal-data flows and obtaining the applicable review/arrangements. Do not send learner names, report cards or identity documents to the assistant. Raw searches may still contain personal details, so redact/minimise them and set approved retention. Actual retention durations and provider locations remain decisions, not silently assumed settings.

### Migration and recovery design

Version migrations with preflight validation, backups and a staging rehearsal. Prefer additive migrations and reversible changes; declare any irreversible transformation. Imports are recoverable by batch/version, not destructive replacement. Proposed Phase 2 RPO 24 hours/RTO 8 hours must be proved with a restore exercise before being promised.
