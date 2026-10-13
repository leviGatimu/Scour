# Scour System Architecture and Flows

SDLC Phase 3 Design | Version 0.2 design revision | 6 October 2026

Owner: Scour founder. Production design draft in simple English.

## The production system

Scour helps people choose the right school using reliable facts about cost, location and education needs. This design follows the production Phase 2 requirements, FR01–FR16 and N01–N08. It is a proposed design, not a deployed system. The founder has authorised moving into design; unresolved user, data and provider decisions remain visible.

### Recommended system boundary

Responsive web client and future mobile client → versioned server API → school catalogue, matching rules and review workflow → relational database. The server may call an AI provider, email service or approved route service through replaceable adapters. Browsers and the AI provider cannot write directly to published school facts.

### What each part owns

- Client: forms, conversation, result groups, comparison and accessible status messages. It sends needs, never trusted ranking decisions.
- Catalogue: published institution, campus, offering and evidence records. Public reads exclude private claims and draft changes.
- Matching service: validates requirements, evaluates known and unknown facts and provides reasons. AI and guided search use the same service.
- Assistant: extracts a proposed need set, asks clarifying questions and explains returned facts. It cannot invent a school or publish a change.
- Review service: representative approval, imports, corrections, change proposals and audit events. Critical changes require authorised review.

### Two approaches considered

Separate native and web backends would offer platform freedom but duplicate matching and review behaviour. A shared API and web-first client cost less to operate and keep facts consistent. Use the shared approach. Design native clients later against the same contracts; a phone-friendly preview does not deliver a native app.

### Technology direction and scale

Proposed baseline: TypeScript web client/server, PostgreSQL and a managed identity service. Supabase and hosted web delivery remain candidates, subject to approved data location, vendor cost and configuration. Start as one modular application, not microservices. Add indexes, bounded pagination and queued imports; add workers or capacity after measurement. No government endpoint is assumed.

## Public school choice flows

### Flow A guided or AI search FR01 FR05 FR08 FR14 FR15

- 1. Visitor enters a sentence, presets or an education-stage path from home; open /search/ with an editable request. Direct catalogue and guided needs remain alternatives. No account or payment is required; show actual supported coverage and language.
- 2. Capture level, area, applicable school year/term, programme or grade, mode, budget and priorities. Use level-specific questions; do not force university costs into school terms.
- 3. Validate extracted fields and show interpreted needs. Ask about missing/ambiguous essentials. Retain unsupported needs visibly and require an explicit action before partial evaluation. A request ID prevents duplicate submission confusion.
- 4. Show truthful, accessible work status while the server validates units/periods, checks coverage and evaluates published offerings. Allow cancel; editing creates a new need version and invalidates older results. Demo delays must not become production waiting.
- 5. Return confirmed fit, unknown required facts and known failures as separate groups, with reason codes, evidence IDs and need-set version.
- 6. Client explains the groups and ordering. A follow-up changes only the named need after user confirmation; every result refers to the latest need-set version.

### Flow B shortlist compare and confirm FR06 FR09 FR12

Open a school → inspect campus/offering, costs, sources, dates and unknown facts → add up to three → compare equivalent fields/periods → use a reviewed official contact → confirm current fees, places, entry rules and travel → arrange a visit. Scour does not decide admission. Report a wrong fact through a guest form; return a reference and review status without exposing other reporters.

### Failure branches

- No confirmed fit: explain which needs ruled out choices. Offer explicit changes; never apply them silently.
- No coverage: say the area/level is unsupported; do not imply there are no schools there.
- AI timeout, quota or unsafe output: retain confirmed needs and offer guided matching if database services are healthy.
- Database unavailable: no fabricated results. Show a retry path. Cached public facts must carry cache time and stale status.
- Late response: discard results for an older search version; prevent a slow first request replacing a newer one.

### Result ordering draft

Until stakeholder testing approves preference scoring, sort confirmed fits by comparable known compulsory total, then normalised institution name and offering ID. Explain this ordering. Keep unknowns separate. Never mix terms, currencies or programmes to create a cheap-looking rank. This is a provisional rule, not a validated best-school score.

## Client interaction and status boundary

The implemented static prototype has 26 application routes and 50 fictional school pages. It uses local matching and staged progress, not a live AI/server. A sentence/preset → editable search → progress or clarification → explicit partial consent when needed → explained results → school profile → shortlist/compare → confirmation and visit is the primary demonstrated journey. The separate assistant conversation is an alternate route.

Guided needs shows three fieldsets on one page, then a confirmation dialog and discovery. Profiles put identity before gallery, keep linked sections and context actions; supporting pages have journey navigation. School/review workspaces use scoped navigation and visible simulated-role disclosures. These layout changes do not alter authorisation boundaries.

Production progress must reflect actual work, with bounded requests and a need-version/request identity on responses. Cancellation prevents a response from updating the client; server work cancellation depends on provider support. Do not promise refund or instant server termination. A response is accepted only for the current request/version. Store private raw text outside URLs; the demo q query is for fictional inputs only.

Skoo is the named D guide. Neutral SVG placements are implemented; 24 expression/reaction references are available, but animation and expression switching are not. Keep meaningful status text independent of mascot motion, respect reduced motion and avoid celebratory claims of admission or guaranteed fit.

## School and operational flows

### Flow C claim a school page FR10 N01

Representative creates an account → finds the correct institution/campus → submits role evidence → administrator verifies authority through an independently obtained official route → approve a scoped role or request changes. A matching email domain alone is insufficient. Until approval, the claimant cannot edit or see private school records. Revoke access when the role ends.

### Flow D school update and publication FR11 N06

Approved representative edits a draft → submits applicable offering, period, sources and base record version → validate → queue critical changes → reviewer compares before/after and evidence → approve transaction or request changes → publish new version and invalidate affected caches → record actor, time, reason and evidence in an append-only audit event. A version conflict returns a refresh/reconcile step instead of overwriting another update.

### Flow E permitted import FR13 N06

Data steward records source rights → uploads to private staging → validates schema, periods, identifiers and duplicate candidates → previews errors and proposed changes → reviewer approves → commits an import batch → records lineage and publication versions. Invalid rows are quarantined; no partial silent overwrite. Corrections use compensating versions, preserving history. No spreadsheet file is trusted as an instruction.

### Flow F correction and incident

Report received → severity triage → check source and school → hide or mark a harmful disputed fact if warranted → reviewer publishes a correction or closes with a reason. Operations also monitor errors, freshness, AI cost and latency, rotate/revoke access and rehearse restoration. Backups and observability are part of production design.

### Trust boundaries and launch conditions

- Public users, representatives, reviewers and system jobs have distinct permissions. Enforce these on the server and database, never only by hiding buttons.
- Minimise learner information. Raw conversations, IP logs, analytics, AI requests and backups need documented retention and approved processing arrangements.
- Synthetic demo fixtures stay in a separate environment. Current permitted real facts, validated language/matching, security checks and operational ownership are still needed before launch.
