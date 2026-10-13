# Scour Board Demo Requirements

SDLC Phase 2 Analysis | Version 0.1 draft | 5 October 2026

Owner: Scour founder. This is the first analysis document in simple English. It translates the approved demo direction into requirements and checks. It is not an application, detailed design or public-launch approval.

### The decision that starts Phase 2

The founder plans to approach MINEDUC for real school information. That information is not available now and no partnership is secured. We will analyse a board demonstration using exactly 50 fictional institution profiles. The purpose is to test and explain the proposed school-choice experience without waiting for real-data access.

The earlier Phase 1 plans describe a later real-data pilot with 30–50 verified profiles. That still applies to a public pilot. For the immediate board demo, fictional data replaces the real-data dependency. Interviews, lawful real-data arrangements and public-release checks remain open; they do not block analysis of a clearly labelled synthetic demonstration.

### What the demonstration should prove

- A person can express a school-choice need and receive explainable results from the fixed demo records.
- The app distinguishes essential needs from flexible preferences and missing facts.
- AI and guided search use the same facts and matching rules.
- The app handles no matches, incomplete costs and AI failures honestly.
- The board understands what is demonstrated and what still needs real-world validation.

### People and boundaries

The presenter runs the demo; the visitor searches and compares fictional schools; the administrator loads and checks the demo records. The board sees the results and asks questions. This demo does not enrol learners, contact real schools, collect payments or certify institution quality.

### Working assumptions to confirm

We recommend a phone-friendly web demo first. English is the initial presentation assumption; Kinyarwanda demonstration needs language review. The board date, presentation length, venue connectivity, presenter device and first education journey are not yet known. Record these before finalising the script. All Rwanda institution types and education levels remain the long-term vision.

### Scope choices

Required: search, clarification, evidence-based results, school details, comparison and failure handling. Optional: a clearly simulated school-profile update flow, if time permits. Real school onboarding, verified contact actions, government integrations and a separate native mobile app are later work.

## Functional requirements for the demonstration

Each requirement has an ID so the design and tests can refer to it. Required means needed for this demo draft. Detailed screens and APIs belong to the design phase.

### D01 Demonstration labelling

Show “Demo — fictional school data” on search, result, school and comparison views. Acceptance: the label is visible throughout the normal presentation and screenshots cannot reasonably be mistaken for real listings.

### D02 Natural language and guided search

Allow a first search without an account through a message or form. Use the same matching rules for both. Acceptance: equivalent explicit needs return the same eligible record IDs; explanations may use different words.

### D03 Clarification and essential needs

Ask when level, cost period or another necessary detail is ambiguous. Let the user distinguish essential needs from preferences. Acceptance: the app does not silently raise a strict budget, change school mode or guess an examination system.

### D04 Matching and missing information

Validate search details before checking records. Separate confirmed matches, options needing confirmation and known failures. Acceptance: an unknown required fee is not treated as zero or as confirmed affordability; a known essential-need failure cannot appear as a confirmed match.

### D05 Grounded explanations

Explain suggestions using returned demo facts and their record IDs. Acceptance: fees, subjects, school mode and entry claims trace to fields in the fixed dataset. AI cannot invent a school or use instructions embedded in school text to override the rules.

### D06 Detail and comparison

Open a result and compare up to three records with the same fields. Acceptance: details agree with results and comparison shows missing items, cost period and demo status. Show no overall unverified school-quality score.

### D07 Follow up and no matches

Keep relevant needs during a follow-up. When nothing fits, explain the failed needs and offer user-approved changes. Acceptance: adjusting one preference does not erase an unrelated essential need.

### D08 Safe contact and fallback

Disable real contacting, application and payment actions. Provide guided search when the AI fails. Acceptance: fictional records trigger no real message or call; an AI error explains what happened and offers a usable next step. Label any scripted replay as recorded, not live AI.

## Demo data and quality requirements

### The 50 fictional profiles

Use unique demo IDs and clearly fictional names. Every record must carry an explicit synthetic-data flag. Include public, government-aided, private and international examples. The exact level mix and leading presentation journey are open decisions. Do not imply that example admission rules are actual Rwanda rules.

For the demo, one profile represents one fictional institution with one campus. Store programme, grade and cost facts at their applicable level within the profile. This avoids treating one fee or entry rule as correct for every programme. Real institutions may need a richer campus structure later.

### Minimum information to define

- Identity: demo ID, fictional name, ownership type, demo area/campus label and education level.
- Offering: programme or subjects, teaching language and day/boarding options where relevant.
- Costs: currency, period, applicable grade/programme, tuition, required extras, transport if used, and explicit unknown values.
- Entry rules: fictional qualification system, year/level and published-style minimum where the demo needs one.
- Evidence: synthetic source description, effective period and last review date; never cite MINEDUC as the source of made up facts.
- Contact: disabled demo action or non-routable placeholder; no real contact details or student identities.

### Test cases built into the data

Include records that meet all needs, exceed a budget, sit exactly on a cost boundary, miss a required subject, have unknown compulsory fees, have conflicting facts, lack location details or use a different qualification system. Keep the real-world validity of these examples separate from internal test correctness.

Add intentionally incomplete cases as declared fixtures, not accidental data errors. Reject duplicate IDs, malformed amounts, unsupported values and unexplained mismatched cost periods. Store expected matches for the demonstration cases separately so we can test the app against a fixed answer.

### Quality requirements

Q01: keep model keys on the server and validate tool arguments; the AI receives no unrestricted database credentials. Q02: use made up learner requests and avoid personal information in logs. Q03: keep fictional and later real datasets separate and prevent accidental publication as real data. Q04: use readable text and keyboard-accessible search/comparison. Q05: set timeouts, bounded results and application usage limits.

Q06 proposed performance target: guided results within 2 seconds and the first useful AI response within 10 seconds for at least 95% of repeated demo cases on the agreed test setup. Measure network conditions and full completion separately. These are targets, not measured results. Slow or failed requests must show clear status and a fallback.

## Acceptance checks and next analysis work

### The board presentation sequence

- Show the demo-data notice and explain the real-data plan without claiming a MINEDUC agreement.
- Run a normal request with a strict budget, area and academic need.
- Answer one clarification and compare two or three matching examples.
- Show a missing-cost case and explain why affordability is unconfirmed.
- Show no matches and change one need only after the user chooses to do so.
- Demonstrate guided-search fallback or a clearly labelled recorded example if connectivity fails.
- Close with what was tested and what real data and user research must establish next.

### Evidence required before calling the demo ready

Load exactly 50 unique labelled fictional profiles and validate their expected fields. Run at least 60 fixed requests covering normal, boundary, missing-data, conflicting-data, follow-up, malicious-input and failure cases. The 60 test requests are separate from the 50 institution profiles.

Require zero invented critical school facts and zero silent essential-need changes in that test set. Check that known failures and unknown required facts are separated properly. Equivalent form and AI requests must agree on eligible record IDs. Review all languages actually presented with a qualified speaker. Record cost, latency, repetitions and failures rather than claiming a single successful run proves quality.

Rehearse the full script on the presentation device and network. Verify labels, comparison, disabled contact actions, loading/error states, secret handling and fallback. Save the test report and known limitations. No acceptance check has passed merely because this document defines it.

### Analysis documents to prepare next

- User journeys and use cases: normal and failure steps for each role.
- Demo data dictionary and scenario catalogue: fields, allowed values, the 50-profile mix and expected outcomes.
- AI matching rules: clarification, essential needs, unknowns, ranking and explanation rules.
- Acceptance and traceability matrix: connect each requirement ID to its design and test evidence.
- Board demo script: final date, device, language, connectivity plan and presentation cases.

### Limits of the evidence

Synthetic tests prove behaviour on our examples. They do not prove actual school accuracy, national coverage, adoption, grade equivalence or long-term impact. Real-data permission, current facts, stakeholder research and deployment/privacy clearance remain required before a public pilot. Phase 3 design follows an agreed demo requirements baseline; application implementation has not started.
