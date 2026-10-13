# Scour User Journeys and Use Cases

SDLC Phase 2 Analysis | Version 0.1 draft | 5 October 2026

Owner: Scour founder. Production requirements draft in simple English.

## Education seeker search and comparison

These use cases describe production behaviour, not screen layouts. Fictional test records can exercise them, but real public results need permitted and current evidence.

### UC01 Find suitable institutions FR01 to FR05 and FR14

Actor: visitor. Starts when the visitor needs an education option. Preconditions: the requested journey is supported and records are available. The visitor chooses a level or describes a need. The app asks necessary questions, confirms essential needs and searches. Results show reasons, dates and gaps. Outcome: a useful short list or an honest explanation of why none is confirmed.

Alternatives: ask for cost period when ambiguous; show unsupported journey limits; place missing essential facts in a confirmation-needed group; do not raise a strict budget when no school fits. If connectivity fails, explain retry options. If AI fails but data search works, offer the form.

### UC02 Compare and refine FR06 to FR08

Actor: visitor with results. Open a school page, select up to three choices and compare equivalent fields. Change one stated need and search again. Outcome: the new result set reflects only authorised changes. A cost for a different grade or year is marked inapplicable, not silently compared.

Alternatives: compare fewer than three; remove a choice; show a blank/unknown field clearly; explain conflicting costs; preserve an unchanged day-school requirement when a budget changes. Do not merge campuses or present a single fee as covering every programme.

### UC03 Contact an institution FR09

Actor: visitor. Preconditions: a reviewed contact route exists. The visitor opens a contact action and sees a reminder to confirm current fees, requirements and places. The app opens the selected route; the institution manages the conversation. Outcome: access to contact, not proof of enquiry success or admission.

Alternatives: if a route is missing or reported invalid, show the limitation and offer a correction report. In a synthetic demo disable real contact actions. Do not send messages on the visitor’s behalf without a separate explicit feature and permission.

## School claims updates and correction

### UC04 Claim an institution FR10 and FR13

Actor: school representative. Find an existing page or request a new one. Submit a claim through the agreed process. An administrator checks authority using an independent contact route. Approve or reject with a clear reason and review trail. On approval the representative receives access only to assigned institutions.

Alternatives: duplicate claim, multiple campuses, unreachable independent contact or disputed authority. Keep the claim pending or reject; do not grant editing access just because an email was submitted. Official accreditation evidence is separate from representative identity.

### UC05 Update a profile FR11

Actor: authorised representative. View current facts and submit changes with effective period and supporting evidence. Critical fees, programmes, entry rules or identity changes await review. An administrator publishes approved facts and records the previous values. Outcome: traceable current information.

Alternatives: reject invalid amounts or missing periods; request evidence; resolve conflicting sources; detect a concurrent update rather than overwrite it silently. Representatives can edit drafts but cannot bypass review or alter another institution.

### UC06 Report and correct a fact FR12

Actor: visitor, representative or administrator. Identify the record and fact, describe the problem and provide supporting information if available. The administrator triages, checks evidence, records a decision and updates or flags the fact. Outcome: corrected information or an explicit unresolved status.

Alternatives: anonymous report, repeated spam, conflicting evidence or incorrect report. Keep a controlled review trail. Never automatically publish user accusations. Urgent cost/eligibility errors take priority. A response target is defined in the quality document; it is not a guaranteed resolution time.

### Optional assisted workflow

If staff cannot use the portal, accept updates through an agreed institutional contact route, then apply the same evidence and review rules. This is administrator-assisted publication, not a bypass of permissions.

## Administration outages and measurement

### UC07 Review and import records FR13 and N06

Actor: authorised administrator. Preconditions: the source and reuse permission are recorded. Receive records, validate them in a staging area, inspect missing/conflicting fields and check duplicates. Approve a reviewed batch for publication or reject it. Outcome: traceable changes, with no partial hidden overwrite of production facts.

Alternatives: invalid format, unknown institution IDs, expired permission or changing provider fields. Hold the batch, explain errors and retain the previous approved version. Demonstration records use a separate environment and never enter a real-data batch.

### UC08 Recover from AI or data service failure FR15 and N05

Actor: visitor and operator. The app detects a timeout or outage, explains the state and offers an available fallback. Operators inspect health and restore service or a backup through the agreed procedure. Outcome: an honest user state and controlled recovery.

Alternatives: guided search also unavailable; imported facts suspected wrong; model returns invalid tool arguments. Show a retry or limited-service message and do not fabricate results. Replayed responses used during presentations must be labelled recorded.

### UC09 Observe useful outcomes N07

Actor: operator. Measure search completion, useful short-list actions, contact-link actions, failure rate and cost with approved minimal analytics. Record limitations: contact clicks do not prove admission; fictional tasks do not prove adoption. Do not put grades, support needs or raw learner conversations into advertising events.

### Use case review

Check normal, empty, error, partial and unauthorised paths with users and reviewers. Exact screens, endpoint contracts and recovery tooling belong to design. Interviews have not occurred; these are draft journeys to validate, not observed customer behaviour.
