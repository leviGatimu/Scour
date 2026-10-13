# Scour Security and Quality Requirements

SDLC Phase 2 Analysis | Version 0.1 draft | 5 October 2026

Owner: Scour founder. Production requirements draft in simple English.

## Privacy accounts and environments

These requirements expand N01–N08 in the production specification. Targets are proposed until measured and reviewed. Real personal-data processing cannot begin merely because a demo works.

### N01 Identity and permissions

Use established authentication and protect administrator accounts with multi-factor authentication. Authorise every school edit on the server using reviewed institution assignments. Test visitor, pending claimant, approved representative and administrator boundaries. Keep secrets out of code, client bundles, logs and error responses. Validate inputs and safely encode displayed source content.

### N02 Privacy and actual data flows

Record the purpose, access, retention and recipients for account, claim, support and search data. Minimise grades, precise location and support details. Avoid report-card/identity uploads and raw conversation analytics in the initial public service. Identify AI, email, analytics, logs, backup and support transfers rather than only the main database.

Rwanda DPO pages state registration requirements for intended controllers/processors and conditions for storage abroad, sharing/transfer and retention. Obtain a qualified review of the actual configuration, child-related requirements and applicable approvals. No vendor choice is automatically cleared by price or a guest-search feature. [Q1–Q2]

### N06 Integrity and accountability

Validate import data, duplicate candidates, record relationships and effective periods before publication. Keep reviewed versions and attribution for critical edits. Detect concurrent changes. Administrator access must not remove the need for traceable evidence. Validate source-file content and restrict any supporting document uploads.

### N08 Demo and production separation

Use distinct environments, credentials and synthetic IDs. Production publication must reject demo facts. Synthetic tests contain no real learner identities or active school contacts. Backups, exports and analytics must preserve environment labels. The board demonstration is a test/presentation aid, not a real-data source.

Q1 https://dpo.gov.rw/dpp-law/registration-of-a-data-controller-and-a-data-processor

Q2 https://dpo.gov.rw/dpp-law/sharing-transferstorage-and-retention-of-personal-data . Checked 5 October 2026; actual deployment review remains open.

## Accessibility performance and operations

### N03 Access and language

Target WCAG 2.2 AA for the public journeys, verified through appropriate manual and automated checks. Support keyboard operation, screen-reader semantics, clear contrast, readable text and helpful errors. A form alternative must not be less useful for confirmed constraints. Propose Kinyarwanda and English after qualified review; do not use translation alone as proof of accuracy.

### N04 Proposed measurable targets

On agreed representative phones/networks, target search p95 within 2 seconds for guided search and first useful AI response p95 within 10 seconds. Define the measurement boundary, sample size and provider/network failures in test plans. Target a first useful text view below 500 KB compressed; defer heavy images. Measure complete AI-answer latency separately. Targets are not achieved results.

### N05 Reliability and recovery

Define service health metrics, timeout behaviour, backup ownership and incident contacts. Initial proposed recovery targets are at most 24 hours of data loss (RPO) and restoration within 8 hours (RTO), subject to actual service configuration and rehearsal. Restore backups in a test environment and verify records and access, not just that a backup file exists.

Acknowledge pilot support reports within two working days as a proposed staffing target; prioritise harmful errors sooner. Do not promise a fixed resolution time without evidence. Keep user messages actionable when providers or the internet fail. Use bounded queries, pagination and indexes for actual queries rather than unlimited result loads.

### N07 Sustainable free service

Monitor full cost per useful search, failures, traffic and school-review backlog. Implement rate limits, bounded calls, monthly application ceilings and graceful guided-search fallback. Keep public core use free; do not hide AI behind a paid tier when usage grows. Review logs without storing unnecessary learner context.

### Further evidence

Before public release, verify malicious input, permission failures, empty/partial states, expired facts, concurrent edits, outage recovery, phone accessibility and agreed performance targets. Provider contracts and local review can change targets; record changes before release rather than quietly failing them. Accessibility reference: https://www.w3.org/TR/WCAG22/
