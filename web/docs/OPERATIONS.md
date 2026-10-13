# Operations, deployment and recovery

## Local ownership and identity

A trusted developer may create fictional @example.invalid accounts through the managed sign-up page. Copy the signed-in userId from /api/v1/auth (this endpoint exposes no token) and the institution ID from the published catalogue/operator identifier list. Provision only the intended scope:

~~~powershell
node scripts/provision-local-reviewer.mjs <fictional-user-uuid> <institution-uuid>
~~~

The helper refuses non-loopback/non-synthetic databases and non-fictional account emails. It grants no school membership and does not bypass MFA or independent review. The reviewer verifies /security, checks a separate claimant and decides in /review. Production administrator provisioning requires an approved named operator, trusted infrastructure and audit procedure; no public admin onboarding endpoint exists.

## Health and observability

GET /api/health performs an uncached reference-table read, reports ok or degraded with status 200/503 and no configuration values. It proves reference connectivity, not complete catalogue/Auth/provider health. Smoke-test search, a published profile, compare and the managed review journey independently. Structured logs contain request IDs, duration/counts/error categories. External error monitoring and alerts require an approved recipient/configuration. Do not collect raw requests, passwords, contacts, source notes or session data in logs/screenshots.

Critical correction owner: founder must nominate a catalogue reviewer. Security/availability incident owner: founder must nominate an on-call technical operator. Privacy requests: founder must designate an accountable contact before real processing. No funded staffing or response-time guarantee has been configured.

## Release sequence (not executed)

1. Approve the target area, languages, permitted real catalogue, operator ownership, hosting/region and budget.
2. Provision a separate staging and production Supabase environment. Do not copy synthetic database dumps or .env.local.
3. Apply reviewed migrations to a new disposable staging environment; exercise full Supabase reset, Auth, Storage if used and permissions.
4. Initialise the production catalogue environment as production before loading any records. Migrations default to synthetic for development; a trusted administrator must change the single environment setting in the empty deployment and verify there are no synthetic source/institution rows. Never change an existing seeded database into production.
5. Disable synthetic seeding in production configuration. Supply HTTPS SCOUR_APP_ORIGIN and secure managed provider settings from protected configuration. Production operator sign-up stays disabled at the application layer until onboarding is approved; also configure Auth provider registration restrictions.
6. Test approved ingress/distributed abuse protection, direct Supabase limits, dependency failures, MFA recovery, source rights and real-data publication. Review data retention and privacy notice with qualified owners.
7. Build the pinned app; run acceptance/smoke checks against staging. Obtain explicit publication authority. No deployment happened in this session.

## Rollback and correction

Keep a compatible previous app artifact for application rollback. Additive application migrations were used; reverting deployed schemas/data is not automatic. Do not reverse a publication by deleting history. Submit and independently approve a compensating proposal from the current version. Stale proposals are returned/reconciled. CSV errors remain quarantined; correct source rows and stage a new batch. Corrections enter private triage and cannot publish facts directly.

Public facts are read without catalogue caching, so a committed publication is visible on the next read. No stale cache queue is claimed. In-flight/browser data remains versioned; reload to see a newer publication.

## Backup and recovery gates

No production backup schedule, RPO or RTO was configured, and no infrastructure restore drill was performed. The temporary-database application migration rehearsal is separate evidence, not backup recovery.

Before a pilot, the infrastructure owner must configure protected backups and test restoration into an isolated environment: verify migration versions, institution/campus/offering/fee relations, exact amounts, public versions/snapshots, audit continuity, source rights, private RLS, membership revocation and MFA rules. Confirm Auth/session and any Storage object restoration. Record measured elapsed recovery and data-loss window, then approve targets and incident procedures. Never run restore/reset commands against the live database as a rehearsal.

## Local data flows and retention

| Data | Purpose/access | Storage/recipient | Current retention |
| --- | --- | --- | --- |
| Raw request and canonical needs | Guest interpretation/matching | Bounded POST to local app; no server persistence | Tab restore expires after 30 minutes; discarded on next read; open form until leave/clear |
| Shortlist/compare | Guest organisation | Tab sessionStorage; public IDs/names only | Until tab closes or Settings clear; max 20/3 |
| Password/session/MFA | Managed operator identity | Local Supabase Auth, protected cookies | Managed Auth defaults; deployment policy and recovery pending |
| Claims/proposals/imports | Authority and reviewed changes | Scoped private PostgreSQL records | Retained locally; approved production schedule pending |
| Source reference/permission notes | Evidence audit | Private audit detail | Immutable local audit; approved retention/restriction pending |
| Public facts/evidence summaries | Published school catalogue | Public versioned PostgreSQL projection | Publication/snapshot history retained |
| Corrections | Fact triage without reporter contact | Private scoped reviewer queue | Local retained reports; real-processing retention pending |
| Request counters | Admission controls | Private PostgreSQL counters | Ten-minute expiry |
| Logs | Debug/health, safe IDs/counts/timing | Local stdout | No external sink; production retention pending |
| AI/email/analytics | Not connected externally | None | Not applicable until approved |

Temporary browser state is not encrypted and users should omit personal/learner information. No claim of legal compliance, national coverage or government endorsement is made.
