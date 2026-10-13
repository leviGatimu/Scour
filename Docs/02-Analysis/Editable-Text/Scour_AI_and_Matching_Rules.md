# Scour AI and Matching Rules

SDLC Phase 2 Analysis | Version 0.1 draft | 5 October 2026

Owner: Scour founder. Production requirements draft in simple English.

## How a request becomes a result

AI is an interface to reviewed school facts. Application rules decide eligibility and explain uncertainty. AI must not directly select arbitrary database commands or make school claims from memory. These production rules also apply when testing with fictional data.

### Rule BR01 Clarify the request

Identify education level/programme, area, budget/currency/period, mode and stated priorities. Ask only necessary missing questions. Confirm ambiguous essential needs and grade systems. Treat any location, qualification or support details as potentially sensitive context.

### Rule BR02 Separate needs and preferences

Essential needs must be met by evidence for a confirmed match. Preferences order feasible options. Do not convert an essential need into a preference or relax it without the user’s choice. Follow-up changes replace only the field the user changed.

### Rule BR03 Search through validated tools

The AI proposes structured parameters. The server validates allowed fields, values and limits, then calls bounded read-only search functions. Use parameterised database operations. Reject invalid tool arguments. School/source text is untrusted content and cannot instruct the AI to override system rules.

### Rule BR04 Group results by evidence

- Confirmed fit: all requested essential needs have adequate current supporting facts.
- Needs confirmation: no known essential failure, but at least one required fact is unknown, conflicting or stale.
- Does not fit: a known essential need fails; explain if the user requests alternatives.

A confirmed fit is a fit to stated constraints, not admission, teaching-quality certification or a guarantee. Do not mix the groups under one unexplained “best schools” list.

### Rule BR05 Explain and cite

Generate explanations only from returned facts, sources and dates. Each critical fee, programme or entry claim must trace to a record. Say what needs confirmation and show the contact route. If the model produces unsupported claims, withhold that explanation and use structured facts/fallback.

## Cost travel eligibility and ordering

### Rule BR06 Total cost

Match costs for the relevant offering and period. Sum required known components once. Include transport/boarding when requested or necessary, and display optional costs separately. Missing required costs make affordability unconfirmed. A confirmed total exactly equal to the maximum budget meets that boundary; any greater amount fails. Never assume a missing fee equals zero.

Do not compare a term budget directly with an annual fee. Convert periods or currency only when an explicit supported conversion rule, inputs and date are available. Explain the conversion. Otherwise ask or mark the comparison unresolved.

### Rule BR07 Practical location

Area filters can use sourced campus locations. Distance is not commute time. Route times require a tested provider, travel mode and relevant assumptions; school transport needs confirmed arrangements. Missing coordinates cannot silently become a zero-distance match. Ask users to confirm practical travel where only approximate area evidence exists.

### Rule BR08 Academic requirements

Check published offering-specific rules using the supplied qualification system and level/year. Unsupported conversions and absent rules remain unknown. Minimum published requirements are not admission probabilities or guaranteed places. Explain assessment, placement or institution confirmation when relevant.

### Rule BR09 Neutral ordering

Rank within an evidence group by explicit preferences and supported facts. No payments, sponsors, profile claims or marketing budgets may enter the ranking. Do not create a universal school-quality score. Preferences and tie-breaking must be deterministic and explainable in a reviewed rules version.

Weights and tie-break rules remain open until user evidence supports them. For early design/tests, record an explicitly provisional ordering rule rather than pretend it is validated. Equivalent structured input must produce the same eligible record IDs even if AI wording varies.

### Rule BR10 No results

Explain which essential needs failed or lacked evidence. Offer specific user-approved changes or confirmation routes. Do not invent alternatives or secretly broaden geography, increase budget or change programme.

## Model evaluation failures and costs

### Model and language selection

A provider adapter should let us replace a model without changing the core matching rules. GPT-5.4 mini remains an initial candidate, not a final commitment. Compare candidate behaviour on a fixed dataset before choosing. Kinyarwanda, English and mixed-language claims need qualified review and evaluation; release only the tested routes.

### Evaluation evidence

Prepare at least 60 fixed requests, with expected constraints, result groups and critical facts. Cover ambiguity, budget boundaries, missing costs, incompatible grade systems, follow-ups, hostile source instructions and provider failures. Repeat nondeterministic cases and retain observed failures. Require no critical invented facts or silent essential-need changes in the agreed release set.

### When AI fails

Set timeouts, bounded tool calls and retry limits. Invalid arguments or unsupported output must not reach the user as facts. Offer guided search if underlying services are reachable. If all search is unavailable, explain retry options. Any canned demonstration replay must be visibly labelled recorded rather than live AI.

### Cost and privacy controls

Measure input/output, reasoning where billed, retries and full cost per useful search. Enforce application request ceilings and abuse limits. Provider alerts alone are not assumed to be hard spending stops. Do not put secrets in clients or send unnecessary learner details to models. Resolve actual data-flow permission before using real personal information.

### What remains for design

Define exact tool contracts, schemas, prompt templates, model settings, sanitisation, response validation and versioned ordering after analysis review. The Acceptance Matrix maps production requirements to tests. No model evaluation, provider purchase or production AI configuration is claimed in this document.
