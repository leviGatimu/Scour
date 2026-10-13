# Scour Data Requirements

SDLC Phase 2 Analysis | Version 0.1 draft | 5 October 2026

Owner: Scour founder. Production requirements draft in simple English.

## Information the production service needs

This document defines logical information needs and integrity rules. It is not an SQL schema or a claim that data has been acquired. Actual MINEDUC access and school confirmations remain open. The production service must identify what is known, current, permitted and relevant to a particular search.

| Record | Information needed |
| --- | --- |
| Institution | Internal stable ID, official/known name, ownership type, evidence of identity and status. |
| Campus | Institution link, campus identity, area/address and sourced coordinates if available. |
| Offering | Campus/institution link, level/grade or programme, curriculum, subjects, mode and language. |
| Cost item | Offering scope, amount/currency, period, compulsory/optional, applicable dates, known/unknown status. |
| Entry rule | Offering scope, qualification system, applicable year/level, rule text and structured checks supported by evidence. |
| Source and assertion | Source ID, permission status, observed/effective dates, fact supported, review status and reviewer. |
| Claim and account | Institution assignment, representative authority check, access role and account status. |
| Change and correction | Affected record/fact, proposed value, review evidence, decision, timestamps and audit history. |

### Relationships that matter

An institution may have several campuses. A campus may have several offerings. One offering may have several costs and entry rules. A source can support several facts and a fact may have multiple sources. Keep official recognition evidence separate from identity and school-submitted claims.

### Search context is not a learner database

Keep the minimal context needed for the current search: requested level/programme, area, priorities and optional qualifications. Detailed learner identity, report-card uploads and saved sensitive histories are outside the initial scope. Decide any later persistent preferences through separate requirements and retention review.

## Field meanings and integrity rules

### Scope and dates

Every fee and entry rule must state the relevant offering, grade/programme, academic/effective period and source. A term amount is not a yearly amount. A campus location does not prove daily commute time. Separate admission opening dates from an unverified claim that places are available.

### Amounts and unknown values

Use non-negative monetary amounts with explicit currency and period. Keep missing amounts unknown, not zero. Zero is a factual value needing evidence. Store compulsory extras separately to avoid double counting. Do not infer term count or currency conversion without an explicit supported rule and date.

### Grades and programmes

A self-reported grade must identify its system and level/year when used for eligibility. Unsupported equivalence remains unknown. Different institutions and programmes can have different entry rules. Store each rule with its source; official placement or assessment may still decide admission.

### Evidence states

- Draft: collected but not approved for public claims.
- Supported: reviewed evidence supports the fact for its stated scope and period.
- Unknown: no adequate fact is available.
- Conflict: sources disagree and require resolution.
- Expired or stale: the effective period ended or a required review is overdue.

Supported does not mean permanently true or officially accredited. Critical stale/conflicting facts cannot support a confirmed cost or eligibility match. The administrator records resolution rather than deleting counterevidence.

### Validation and history

Require stable unique IDs and valid record links. Detect possible duplicate institutions/campuses for review rather than merge by name alone. Reject malformed values and unsafe source content. Record revisions and concurrent-edit conflicts. A new import cannot silently erase higher-quality current facts or another institution’s account assignments.

## Acquisition privacy and test separation

### Source strategy

Seek an agreed MINEDUC dataset or integration, documenting its scope, freshness, reuse rights and identifiers. In parallel, evaluate permitted official publications and school-provided facts. Public visibility does not automatically establish reuse permission. Record what can be published and when permission must be rechecked.

### Data acceptance before real release

Inspect field completeness for the exact journey. Identity, offering scope and contact routes must be adequate. A confirmed match additionally needs all essential cost/entry/location facts required by that request. An 80% profile completeness planning target does not allow misleading claims from the remaining incomplete records.

### Personal information

Account, claim, support and search context can contain personal information. Define access, purpose and retention for each category. Separate identity/contact details from shareable research and analytics. No-account use is not automatically anonymous. Resolve approved hosting, backups, logs and AI transfers before real processing; see Security and Quality Requirements.

### Synthetic data for tests and presentations

The board demo uses 50 fictional profiles with synthetic flags, distinct IDs and visible labels. Use no real representative contacts or learner identities. Cover cost boundaries, missing fields, conflicts, multi-offering rules and no-match cases. Production publication must reject synthetic records. Importing real records is a reviewed acquisition process, not relabelling the demo data.

### Data dictionary to complete in design

Choose exact field names, types, allowed values, mandatory rules, relational constraints, indexing and migration steps after this logical model is reviewed. Record units, null meaning, source relationships and examples. No production database or import has been created through this analysis task.
