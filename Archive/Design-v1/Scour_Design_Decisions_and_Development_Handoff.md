# Scour Design Decisions and Development Handoff

SDLC Phase 3 Design | Version 0.1 draft | 5 October 2026

Owner: Scour founder. Production design draft in simple English.

## Decisions assumptions and unresolved work

Phase 3 provides production design drafts plus an executable visual preview. It does not certify launch readiness. The user authorised design on 5 October 2026. The national vision remains all Rwanda school types/levels; the first supported production journey and actual coverage still require evidence.

| Decision | Reason and status |
| --- | --- |
| Web-first, shared API | Recommended for lower maintenance and consistent future mobile behaviour. Native app remains a later client, not delivered here. |
| Guided + conversational | Recommended: free alternative for users who prefer forms or when AI is unavailable. Same matching rules. |
| Deterministic fit groups | Known facts decide fit. Unknown required facts never become confirmed matches. Production rule review remains open. |
| No match percentage | Avoid false precision and admission promises. Explain criteria and evidence instead. |
| Provisional order | Comparable confirmed totals ascending, then name/ID. Preference scoring requires stakeholder evaluation; never paid placement. |
| Moderated school edits | Identity check before access; critical edits before publication. Staffing and evidence policy need approval. |
| Self-contained preview | No paid dependencies or live credentials needed for design review. Production framework choice still provisional. |

### Assumptions that must not become claims

- MINEDUC cooperation is planned, not secured. There is no authorised live government API or real dataset in this preview.
- Kinyarwanda/English are proposed production languages; English-only design fixtures do not validate translation or model quality.
- An eight-profile visual preview is not the planned 50-profile presentation dataset, a live backend or evidence of user adoption.
- Supabase, AI model and hosting candidates still depend on cost, residency/privacy and performance review.

### Open owners

Founder: first release journey, geography, budget and staffing. Data steward/reviewer: source rights, identity matching, fee completeness and freshness. Education/language reviewers: grade/entry rules and wording. Engineer: contracts, scope controls, latency and recovery. Qualified privacy adviser: processing, retention and provider arrangement. Named people are not yet assigned.

## Build sequence and definition of done

### Thin slices for development

- 1. Catalogue slice: permitted staging fixture/import → published offering → guided search → school detail. Prove cost-period integrity and unknown facts.
- 2. Choice slice: consistent comparison, correction report, actual coverage and contact verification. Observe users completing a useful shortlist.
- 3. Assistant slice: structured extraction/clarification → shared matching → grounded explanation. Evaluate Kinyarwanda/English with adversarial and ambiguous inputs.
- 4. School slice: real scoped identity → claim → draft/proposal → reviewer decision → atomic publication and audit. Test wrong-scope access and concurrent edits.
- 5. Operational slice: monitoring, cost/abuse limits, backup restore, incident ownership and privacy configuration. Ship only the journeys whose acceptance checks pass.

### Design review checks

Check each public flow against FR01–FR09/FR14–FR16, each school/admin flow against FR10–FR13, and contracts/quality against N01–N08. Exercise empty, partial, failed and successful states; budget equality, missing fees, wrong periods, old responses, four-school comparison, invalid input and review conflicts. The HTML verifies only its implemented interaction subset; production acceptance is not passed by a mockup.

### Before design is final

Record observed usability feedback, agree the first journey and level-specific questions, review academic and ranking rules, and resolve how actual sources are acquired and maintained. Refine claim/admin/import screens with those who will operate them. The current draft is a useful development starting point; these unresolved inputs can still change it.

### Before production release

Require current permitted facts, reviewed languages, tested AI and fallback, scoped access, integrity/concurrency checks, accessibility review, load/cost evidence, approved personal-data handling and a successful restore exercise. Assign support and freshness owners. Do not remove fictional labels to turn a demo into production.

### Files and use

Open Scour_Design_Preview.html locally in a modern browser. Nothing is transmitted or persisted. The phase folder contains four separate Word documents, matching Markdown text, this preview, an index and a ZIP. The next task is to review the design with users/schools and make a development plan for the first slice, preserving open decisions.
