# Application architecture and decisions

A single Next.js App Router app with server route handlers, strict TypeScript and Supabase PostgreSQL/Auth was retained. A Vite SPA plus separate API would add deployment and session boundaries without solving a current problem. The static prototype remains a reference; its simulated authority/publication code was not imported.

The editable requirements in the linked Docs tree remain authoritative. This writable web application is an isolated source continuation copied from the existing OneDrive foundation. New engineering evidence lives here; reconcile the canonical source and phase index deliberately before adopting this as the Git checkout. No Word/source pairs were regenerated.

## Boundaries

Browser → versioned JSON handlers → domain validation and matching → published catalogue RPC. Operator handlers use managed server sessions and authenticated, actor-scoped database calls. Public requests use the anon role; no service-role key substitutes for actor authorisation. Security-definer functions fix the search path, check scope and MFA, and expose only permitted published projections or scoped operator metadata.

Canonical needs are shared by guided search and the labelled keyword reader. Matching uses exact integer minor units, current fact/evidence checks and offering/campus/period applicability. Missing essentials clarify; unsupported needs require version-bound partial acknowledgement. Search cancellation/edit revisions suppress older responses; backend calls and bodies have independent limits.

Sources retain rights, dates and environment. Offering essentials have explicit fact statuses and evidence. Reviewed source intake keeps source references and permission notes in private audit records; only public summaries are projected after publication. Restricted file upload is not implemented or exposed; assets are local. Storage policies must accompany any later upload pathway.

Institution → campus → offering → applicable period → fee items preserves monetary scope. Claims, memberships, proposals, correction reports and staged imports are private under RLS. Reviewers are provisioned out of band, need an aal2 session and cannot approve their own claims/proposals. Reviewer imports also need another reviewer to publish. A campus membership cannot stage an institution-wide import.

Publication locks proposal and institution, checks current base version/evidence and active author authority, writes facts, increments offering/institution versions, captures a snapshot and appends an audit event in one transaction. A repeated approval returns the same publication. Conflicting bases fail rather than overwriting. There is no public catalogue data cache: reads are uncached, so no post-commit cache invalidation job is needed. Only slow-changing area reference data has a ten-minute per-process cache.

Search candidates are bounded at 400 and truncation is visible. Detail has at most 50 institution offerings; compare has at most three options. Public catalogue seek pagination finds a bounded ID page before reusing the same evidence projection, so browsing can traverse beyond the single-search ceiling. Operator queues retain bounded recent windows (100); reviewed evidence has a 500-record cap. Large institutions/queues need further pagination before a larger deployment.

## Assistant status

No live model/provider is selected. The pure extraction boundary validates canonical output, request version and partial-acknowledgement authority, enforces deadline/abort, and admits only read-only validated tools. Critical programme/fee/entry claims must exactly match returned versions and current evidence. The API reports assistant_not_connected and offers guided/basic search.

The 60 fixed evaluation cases use an explicit test adapter returning expected canonical needs. They test the boundary/matching contract, not language-model accuracy. Separate rejection/timeout/tool/grounding tests run locally. Live extraction quality, variable repeats, follow-ups, Kinyarwanda language review and provider cost telemetry remain blocked pending selection/processing approval.

## Controls and limits

SCOUR_APP_ORIGIN is the trusted CSRF origin; proxy/internal URLs and client forwarding headers cannot define it. Production requires an explicit HTTPS origin. Managed session cookies are HttpOnly/SameSite and secure in production; getUser validates protected identity. RLS enforces school scope and JWT aal2 at the publication boundary.

Request bodies have byte/deadline/UTF-8 bounds. A PostgreSQL counter is shared across instances, has action/global limits and expires after ten minutes. Guests share a provisional budget; account budgets use server-verified IDs. This is a coarse local control, not a production ingress/fairness arrangement. Direct Supabase access can call public RPCs: configure approved gateway/direct-API protection before release. No AI spending is possible with provider=none.

React encodes source/operator content; SQL uses parameters. No arbitrary source browsing or HTML injection exists. Logs retain safe request IDs, counts, event categories and timing; errors log categories, not exception bodies. No external analytics/monitoring SDK is enabled. Raw requests and exact needs are not logged or persisted server-side.
