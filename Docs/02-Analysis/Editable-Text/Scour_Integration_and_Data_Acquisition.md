# Scour Integration and Data Acquisition

SDLC Phase 2 Analysis | Version 0.1 draft | 5 October 2026

Owner: Scour founder. Production requirements draft in simple English.

## External boundaries and data access

This document defines what Scour needs from external parties. It does not invent a MINEDUC endpoint, agreement or delivery schedule. Detailed endpoint and database designs follow review of the real contracts.

### MINEDUC and official data

The founder intends to seek collaboration. Ask about available fields, institution/programme identifiers, licensing/reuse, publication rights, update frequency, historical periods, corrections, transport method and responsible contact. A file export may be enough; an API is not required for the first useful production journey.

### Schools and permitted publications

School-confirmed documents and permitted publications can complement official identity data. Institutional authority data may not contain current full costs or practical travel details. Attribute each fact at field level and resolve disagreements. Do not scrape private systems or assume public visibility authorises unrestricted copying.

### AI boundary

The backend sends only needed context to an approved model provider. The model calls validated tools with bounded read parameters. It does not receive direct database credentials or permission to publish facts. Timeouts, invalid responses and unavailable providers lead to honest fallback. A provider adapter allows replacement after evaluation.

### Other provider boundaries

Hosting/database providers must meet the approved data-flow and recovery arrangement. Email supports necessary account messages; reviewed official school contacts remain separate. A routing provider is optional until practical commute functionality is tested. Public map/geocoding services cannot be assumed to provide unlimited production capacity. Analytics events must be minimal and privacy-approved.

## Reviewed import and production transition

### Receiving real data

Stage new data outside public records. Validate format, source permission, stable IDs, scope, periods, amounts and duplicate candidates. Review rejected and conflicting facts. Link external identifiers to internal records through a reviewed mapping. Publish approved changes with audit history. A new batch must not silently overwrite better current evidence.

### Updating and losing access

Agree freshness windows and review ownership. Missing updates or expired permissions may require flags, disabling claims or withdrawal. Maintain the last permitted approved records only where the agreement allows it, and disclose age. A source outage must not become a claim that current information was checked.

### Demo to production

Keep the 50 fictional profiles in a separate environment with visible labels and disabled real contacting. When real data arrives, create a reviewed real-data import and run production integrity/matching tests. Do not simply rename fictional institutions or remove demo banners. Confirm actual privacy, role access, recovery and contact actions before public release.

### Integration checks

- Malformed or missing fields do not partially corrupt public records.
- Repeating the same import does not duplicate institutions or costs.
- Conflicts and external-ID changes trigger review.
- Provider timeout, rate limit or changed fields produce controlled failure.
- Only authorised operators approve batches and representatives cannot edit other institutions.
- Source permission and deployment-data flows are documented before use.

### Open dependencies

MINEDUC agreement, actual source content, government identifiers, refresh frequency, final provider contracts, lawful hosting configuration and real contact evidence remain unresolved. They may affect delivery and supported coverage. They do not prevent analysis/design using clearly separated synthetic examples.
