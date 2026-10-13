# Scour Application Design Blueprint

SDLC Phase 3 Design | Version 0.3 design revision | 6 October 2026

Owner: Scour founder. Application experience design in simple English.

## Product experience and design scope

Scour is a complete school-choice application, not a single search page. Families explore, understand and compare institutions; school representatives maintain facts; reviewers protect publication quality. Every institution has a dedicated page. This expanded design replaces the visual and screen-scope assumptions in the small version 0.1 preview rejected by the founder on 5 October 2026.

### Current approved experience

The founder approved the cream, teal and coral website direction and D mascot on 6 October 2026. The mascot is named Skoo. The redesigned prototype applies this direction across every page family, with a sentence-based home entry, editable search workspace, explained results, rich school pages and distinct operator workspaces. This revision replaces the earlier cobalt palette and home-to-filter-only flow. It preserves factual matching and publication safeguards.

The founder has praised the visual direction. This is design acceptance, not evidence that Rwanda usability studies, production accessibility or live data checks are complete. Development remains on hold.

### What this design must achieve

- A first useful search stays free and does not force an account.
- A school page explains the applicable offering, cost, location, programmes, unknown facts and evidence.
- A connected workflow takes a family from needs to a shortlist, comparison and a prepared school visit.
- School and reviewer workspaces have distinct navigation and production permissions.
- The application feels coherent across pages, education stages and narrow phones.

### Vision versus first release

The national vision includes nursery, primary, secondary, TVET and university; public, government-aided, private and international institutions. Real release coverage must follow current permitted data and validated journey-specific rules. The first supported production journey is still unresolved. Screen breadth does not authorise launching unsupported matching.

### Prototype and production boundary

The current connected HTML prototype has 26 application routes and 50 individual fictional school URLs, including the dedicated /search/ page. It has shared styling and data, normal page navigation and tab/session state. AI, identity checks, import services, contacts and review evidence are simulated. The prototype is not the production framework, real dataset or evidence of adoption.

### Required foundation

Phase 2 FR01–FR16 and N01–N08 remain the production baseline. The architecture and API drafts are aligned to version 0.2; this blueprint supplies the current screen and interaction design. Provider/privacy, data rights, language, ranking and operational decisions remain open.

## Complete application sitemap

Use three navigation systems: public discovery, scoped school workspace and restricted review workspace. Families should not see administrative complexity during ordinary school choice. Prototype role links are review aids, not production permission grants.

| Area | Routes and jobs |
| --- | --- |
| Public discovery | index: home; search: editable request, progress, clarification and explained results; discover: results and filters; assistant: conversation; fit-profile: guided needs. |
| Institution | schools/{slug}: dedicated institution/campus page with overview, fees, academics, school life, location and evidence sections. |
| Choice tools | shortlist: temporary saved options; compare: up to three; visit: school-visit checklist. |
| Information | guides: guide library; guide: article; coverage: actual catalogue scope; report: fact correction; privacy: trust/data explanation. |
| School entry | for-schools: value and process; claim: correct institution/role request; sign-in: managed access and recovery in production. |
| School workspace | dashboard: tasks; profile-edit: campus identity/details; fees-edit: costs/period; programmes-edit: pathways; submissions: review history. |
| Review workspace | admin: prioritised queues; review: proposed change decision; imports: private source staging; corrections: triage/review. |
| Preview control | settings: prototype reset. Not a completed production account-settings screen. |

### Deep linking and ownership

A school URL identifies the institution; offering/campus selection must eventually have explicit URL state. Fee/academic/source sections can be linked directly. Production search URLs may preserve supported non-personal filters or a safe search reference; learner details and raw private requests must stay out of shareable URLs. The demo currently stores its editable sentence in q, with run and partial flags. Use fictional requests only: browser history and a server log can retain this URL. Do not copy that raw-text URL contract into production. Browser back returns to the previous page/filter/section, with selections retained.

### Later account capabilities

Permanent cross-device saved searches, notifications and family accounts were Later in Phase 2. A temporary guest shortlist and visit checklist are design proposals. Before making them production features, record storage, deletion, privacy and usability decisions. Do not introduce paid access for core choice tools.

## Public workflow and essential needs

### Journey A search to prepared visit

- Home sentence, preset controls or education-stage link → /search/ with an editable request. Direct discovery and guided needs remain alternatives.
- Clarify offering, grade/programme, period, mode and essential cost/location/learning constraints.
- Review or clarify interpreted needs; explicitly agree before evaluating only a supported subset. Show truthful progress → evaluated matches, missing required facts and exclusion/coverage explanations.
- Open individual school pages → inspect comparable offerings/costs and sources → build shortlist.
- Compare two or three → review uncertainty → official contact → confirm current facts → prepare a visit.

### Essential versus preference

Essentials can exclude a known failure. Preferences affect ordering only after an approved scoring rule exists. Unknown required facts cannot become confirmed fit. Every result must name which needs were actually evaluated and what was not assessed. Changing an essential constraint is a user action, never an invisible AI convenience.

### Needs across education stages

Nursery and primary need year group, day arrangements and learning priorities. Secondary adds grade/pathway, school mode and applicable entry rules. TVET/university use programme, qualification, intake and their own cost periods. Support needs and academic systems require qualified rules and sufficient facts. A uniform form must progressively reveal relevant questions rather than forcing every user through all fields.

### Failure and recovery

- No catalogue coverage: explain unsupported area/level; do not say no schools exist.
- No confirmed match: preserve needs, show unknown facts and offer explicit revisions.
- AI unavailable: keep clarified needs and offer guided matching when catalogue services are healthy.
- Catalogue unavailable: useful retry/status, no invented results or stale facts presented as current.
- Older response arrives late: discard it using the need/search version.

### Prototype simplification

The prototype evaluates level, area, cost period, mode, type and known compulsory total only. It explains that academic, travel and support rules are unassessed. Its text parser is a simulation, not production AI logic.

## Home and discovery screen specifications

### Home page

Primary job: let a visitor describe the school they need without an account. The centered headline is “Find the right school for you.” The supporting line is “Your needs. Your school.” A prominent sentence input and coral Search button sit above compact location, budget and level controls. Cream space, layered teal landscape and Skoo make the entry welcoming without obscuring the task.

The sentence is carried to /search/ and remains editable. “Use these needs” converts preset selections into a readable request; it is not a fixed category search. University presets use a year; other current demo presets use a term. The period remains visible and can be corrected. An empty sentence uses an example in this prototype; production must clearly identify that example or ask for needs rather than imply the user supplied it.

Below the hero: three illustrative school cards, links for all five education stages, a sentence-search invitation and the find → compare → visit explanation. Show free exploration, public/private scope and guest access. Featured cards are starting points, not ranks or complete coverage. Demo schools and stock photos remain labeled fictional/illustrative.

### Discovery page

Desktop uses a left needs panel and explained results. On phones the needs panel precedes results and can later become an accessible disclosure. Inputs include level, area, mode, maximum required total, period and institution type; the fuller needs page captures additional context. The result heading and summary reflect the current request, never the previous search.

### Result card contract

- Dedicated school link, institution type, applicable level/mode/location and programme.
- Known compulsory total plus currency and period. Missing required charges produce “Not confirmed”.
- Short evaluated-fit label, temporary save and compare controls.
- A visible route to detail/source information and clear synthetic labels in demo environments.

### Result ordering and groups

Provisional confirmed ordering is comparable known totals, then stable name/ID; name sorting is an alternative. It is not a school-quality score. Unknown fees form a separate group. Period, programme or currency incompatibility cannot be “fixed” by arbitrary conversion. Payments must not affect ranking or verification.

### Acceptance

Complete a first search without account/payment. Exact budget equality passes. Missing fee never becomes zero. Changing a filter changes the visible summary. Unsupported coverage and zero matches differ. A page reload/deep link reconstructs the supported query; browser back preserves the expected journey.

## Guided needs and AI conversation specifications

### Guided needs page

The current form groups its eight fields into three visible fieldsets: “Where your next chapter starts”, “Budget and everyday life” and “What else matters”. Submit opens a review dialog; it does not jump directly to results. The visitor confirms the summary and uses “Explore evaluated example matches” to open discovery. Additional preference/programme context remains visibly unassessed. These are grouped fields on one page, not an implemented three-screen wizard.

Production must use level-specific fields and visible labels. Collect essential area, budget amount/period, mode and offering context; make other priorities explicit. Avoid learner names and report-card uploads. Review needs before results. A changed education level suggests an appropriate period but the interpreted period remains visible and confirmable. Validate incompatible or ambiguous selections before matching.

### Editable search page

The primary AI-style entry is /search/. Its request box stays editable before, during and after evaluation. An example fills the box; the visitor may change it. Ctrl/Cmd plus Enter submits; ordinary Enter adds a line. Empty or overly long requests receive an actionable error. The demo accepts at most 1,200 characters; production limits require service and language evaluation.

Search shows a centered Skoo progress area with four named stages: reading the request, looking through the example database, checking fees and cost periods, preparing options. Cancel retains the request. Editing while busy cancels the older run; late callbacks must not overwrite newer input. Browser back restores the prior request and state, and a canceled run stays idle on reload.

Missing level, area, budget/limit, period or mode leads to clarification. Unsupported or unfamiliar needs remain visible. The explicit “Show matches for the needs we can check” action authorizes partial evaluation; it does not certify the additional needs. After clarification, rerun the current request rather than using a stale summary.

Results replace the central progress stage with a needs summary, explained cards, unknown-fee group when relevant, and links to profiles, shortlist and comparison. The result heading receives focus. No-match, no-coverage and service-error states each retain the request and offer a useful next action. Result groups are not a quality ranking.

### Search transition contract

| Trigger | Visible response | Protection |
| --- | --- | --- |
| Submit current request | Named progress stages and cancel | Bound work and prevent duplicate submission. |
| Missing essential detail | Clarification fields | Do not guess the missing value. |
| Unsupported need | Unassessed notice and explicit partial action | Keep that need in the summary. |
| Edit or cancel during work | Stop old run and keep editable text | Invalidate older results. |
| Valid evaluation completes | Needs summary and result groups | Explain only returned facts. |
| Dependency fails | Error and retry or guided alternative | Preserve input; invent no result. |

### AI conversation page

The older assistant route remains a separate conversational exploration in the prototype. It is not the primary homepage search path. Both interaction styles must use the same production matching contract.

### Conversation workspace

A dedicated conversational workspace, not a textarea attached to the catalogue. It has a conversation thread, clear composer, useful starters, interpreted-needs panel and linked result suggestions. Ask one relevant clarification at a time. The user can correct a field without restating all needs. Conversation and guided search call the same matching service.

### AI data contract

- Extract typed needs from bounded messages; validate allowed fields and units.
- Call read-only validated tools; no arbitrary SQL or direct publication.
- Return facts/reasons with offering/version/evidence IDs and coverage.
- Explain only returned facts; reject unsupported fee, eligibility or source claims.
- Preserve essential constraints and the latest need version.

### States

Initial guidance; typing/submitted/loading; clarification; confirmed need summary; results with unknowns; blocked unsafe/unsupported request; timeout or quota fallback. Production needs bounded turns, timeouts and cost controls. A retry must not create duplicate search state or replace a newer answer.

### Acceptance and prototype limits

A request missing period asks about period. A request adding learning support must not silently ignore it. Fictional conversations retain clarification state and point to full results. The prototype is explicitly simulated and cannot establish Kinyarwanda model quality, security or production grounding.

## Individual school page overview and academics

### Dedicated URL and structure

Each institution gets its own URL. The identity header appears before the gallery and identifies institution type, location, mode and applicable level; includes save and compare. A gallery can show permitted actual school photography in production. On wide screens a contextual cost/contact panel sits beside the content. On phones it stacks in reading order. Section tabs expose overview, fees, academics, life, location and evidence through linkable state; changing tabs must update the visible content. A small Skoo note encourages a useful visit without endorsing the school. This prototype uses illustrative stock imagery with clear attribution and fictional profile labels.

### Overview section

Explain the school/campus in plain language and provide structured year groups, languages, modes, programmes and institution type. Show actual applicability and unknown facts. Avoid unsupported marketing claims such as “best”, fake acceptance rates, star reviews or invented accreditation. School-provided narrative and reviewed factual fields remain distinguishable.

### Academics section

Represent supported programmes, curriculum/qualification, grade groups, teaching language and exact entry criteria for an applicable intake or year. Entry rules link to evidence. Academic system and grade meaning are explicit. Unknown criteria remain unknown; conflicting versions need review. No cross-system equivalent or probability is guessed by the assistant.

### Campus and offering choices

An institution may have several campuses and offerings. Selection must update fees, entry rules, contacts and sources together. Do not combine a cheap primary fee with an international secondary programme. The prototype has one example offering per profile; multi-campus/period selection belongs in the production design backlog and acceptance scenarios.

### Acceptance

- A school is reachable directly and from search/shortlist/compare.
- School-section URLs work after reload and through browser back.
- The page’s cost and comparison use the same offering and period.
- Unsupported entry or support criteria remain visibly unconfirmed.
- Contacts and photos do not create false verification claims.

## Individual school page fees life location and sources

### Fees and costs

Show tuition, compulsory charge categories, recurrence, currency, offering scope, applicable period and required-total status. Optional/transport purchases are separate. A missing compulsory item prevents a confirmed total. A current source and effective/review dates explain why a fact is usable; a stale or disputed fee cannot masquerade as current.

### School life

Useful facts include learning support, safeguarding, meals, transport, class sizes and co-curricular options when sourced. Unknown facts become useful questions. Photos are permitted and accurately described; a photo does not prove quality, accessibility or a service is available. Public reviews remain outside the first baseline.

### Location

Show campus identity, actual reviewed location and transport context. Clearly distinguish straight-line distance from a route/time estimate. Ask before using precise device location. The prototype map is illustrative and calculates no route; production needs an approved map/routing source with cost and usage limits.

### Sources and updates

Group critical facts by source, applicable period, obtained/reviewed dates and status. A school claim, source verification and factual publication are separate events. Expose useful evidence summaries without leaking private claim documents. Link to correction reporting and explain disputed/unknown facts.

### Contact and visit action

Use reviewed official routes with freshness and an external-action confirmation. State that fees, places and requirements must be confirmed before enrolment. A visit checklist does not reserve a place or book a tour. The prototype places no call, email or message.

### Acceptance

Never render missing fees as free. Never show illustrative map data as a measured journey. Display changed approved facts consistently across cards, details and comparison; preserve version/evidence history in production.

## Shortlist comparison and school visit tools

### Shortlist page

A place to hold useful options while exploring. A contextual journey rail links search, discovery, shortlist, comparison and visit tools; on phones it stacks without hiding actions. Empty lists show Skoo, explain what is missing and link to discovery. The guest first-search flow stays free. In the prototype, school IDs live in browser-tab session storage and survive page navigation. Permanent cross-device saving and accounts remain Later until their requirements are approved. Explain temporary storage and a reset/deletion path instead of implying cloud backup.

### Comparison page

Compare two or three applicable offerings in a dedicated page, with headings, a stable field order and explicit currency/period. Show institution type, location/mode, programmes, languages, tuition, required charges, total status, entry/support facts and evidence dates. Mark period/programme incompatibility rather than ranking incomparable totals.

### Interaction contract

- Save/remove is distinct from compare selection.
- Fourth comparison selection is rejected with a useful explanation; existing three remain.
- One selected school produces a direction to add another, not a broken empty table.
- Removing a column updates the selection and source pages.
- Small-screen table scrolling is labelled and keyboard reachable. No page-wide overflow.

### Visit checklist

A contextual checklist helps users confirm the full fee schedule, places, entry requirements, practical journey, support and daily arrangements. It can be opened from a school or shortlist and printed. It does not send a booking request. Learner information is unnecessary for these tasks.

### Acceptance

Save in discovery and reach the same school in shortlist. Compare from individual pages and return correctly. Keep unknown facts visible. A fee publication affects the table on next read. Make storage/print behaviour clear; do not claim a completed contact or booked visit.

## Guides coverage correction and trust pages

### Guides and articles

A library of useful school-choice content with dedicated readable article pages, section navigation and links to matching/visit tools. Guides, articles, visit, coverage, privacy and report pages use a shared contextual navigation rail with a distinct main content area. Institution entry pages instead offer claim/workspace/data links. Example topics: a useful school visit, compulsory costs and thoughtful AI use. Production needs an editor, review dates, qualified education sources and reviewed local terminology. Content in the prototype is general draft guidance.

### Coverage page

State supported areas, levels, offerings and freshness/completeness notes. Distinguish the national vision from actual usable coverage. If data are not available, say so. The 50 fictional examples show varied journeys and types but do not substantiate a real national database or government partnership.

### Correction report page

A guest can select the institution/fact, describe the issue and optionally supply evidence or contact. Keep learner identity out. Validate empty reports and bound lengths; apply abuse controls. Return a safe reference and triage status. Reporter/private evidence is not public. Harmful inaccuracies receive a severity review; acknowledge timing is not a resolution guarantee.

### Privacy page

Explain actual guest/search/AI/log/storage/analytics flows and retention. An account-free request can still contain personal data. Provider/residency and applicable legal arrangements require qualified review before real processing. The prototype page explains tab state and external font/photo requests; it is not a final legal notice.

### Acceptance

Coverage wording does not overclaim. Reports produce honest acknowledgements and cannot publish facts directly. Display user text safely. Source/status information and reset controls are understandable. Guide/coverage links are reachable from ordinary navigation and school details.

## School entry claiming and verification

### Institution entry page

Explain the free basic page, update responsibilities and the verification process. Keep matching neutrality clear: payment, profile richness or a claim cannot purchase a match position or automatic factual verification. Do not promise analytics or admission tools that are outside the baseline.

### Claim a school page

Representative identifies the institution and exact campus, provides a role and appropriate evidence/contact route. The system creates a pending claim only. If the institution is missing, production needs a reviewed new-page request with identity reconciliation; not an unrestricted instant public listing.

### Independent verification

- Check authority through a separately obtained official contact or an agreed trusted process.
- Domain matching alone does not establish permission.
- Review role evidence privately and record approver, scope, reason and expiry/recheck conditions.
- Approve/reject/request evidence with an actionable response.
- Revoke scope when the role ends and preserve an audit history.

### Sign in and recovery

Production uses managed identity, session security, scoped membership, appropriate administrative MFA and recovery. The prototype offers clearly marked role-preview entry routes rather than a fake credential form. Any person opening those routes has design access only; no production authorisation is demonstrated.

### Acceptance

Pending/rejected claims never obtain edit access. Representatives cannot change other institutions or approve their own publication. Duplicate/conflicting claims are reviewed without overwriting authority. Private claim documents never appear on public school pages.

## School dashboard and profile editor

### School dashboard

A focused task centre for the approved institution/campus. Use a scoped sidebar/local navigation, task-oriented heading, visible role context and publication tasks. The demo displays a role-preview badge and explicit simulated-access notice. Public visitor navigation must not be confused with real operator permission. Show publication state, outstanding critical changes and missing facts. Provide clear routes to profile, fees, programmes and submissions. Use tasks and verifiable history rather than fabricated traffic/conversion charts. Real analytics require separate metric/privacy requirements.

### Profile editor

Edit scoped identity, campus details, mode, supported level, narrative and official contacts. Separate critical facts from cosmetic content. Show published values, applicable source requirements, draft state and a preview. A base version travels with the proposal. Cancel preserves the published record; submitting does not instantly publish critical facts.

### Validation and concurrent work

- Validate names, scoped identifiers, mode/level combinations, contact format and length at server boundaries.
- Keep original values and evidence for review.
- A changed base version returns a conflict with refresh/reconcile instructions.
- Duplicate submission is idempotent; it does not create uncontrolled review rows.
- Save failure retains the draft input and explains recovery.

### Representative states

No approved institution; claim pending; published with no draft; unsent draft; validating; submitted; review pending; changes requested; rejected; published; revoked permission. The user should always know whether they are editing a draft or the public page.

### Acceptance

A draft change leaves public information intact. Publication occurs only through the authorised transaction. Invalid/stale proposals cannot overwrite current data. The workspace remains usable on phones without leaking reviewer/private claim controls.

## School fees and programmes editors

### Fees editor

Select the correct campus/offering and period before editing. Record each compulsory item, amount/currency, recurrence, applicable dates, required/optional status and source. A required-total calculation reports complete/incomplete/conflict, not merely a sum of visible items. Source changes and deletion of fee items deserve explicit review.

### Fee update flow

- Published schedule → create draft against version → change item(s)/period → attach permitted source/reference and reason.
- Validate missing amounts, negative values, period scope, currency and duplicate items.
- Submit proposal → reviewer compares changes and evidence → request changes or approve.
- Commit publication and audit together → invalidate relevant cached cards/details/comparison.
- Preserve old versions and applicable history; do not delete evidence to hide a wrong fee.

### Programmes editor

Manage curriculum/qualification, programme/pathway, grade groups, mode, language, intake and entry requirements with applicability. Academic systems and official criteria need qualified review. Unsupported equivalencies and admission probabilities are not valid fields. Missing criteria stay unknown even if a programme is advertised.

### Prototype scope

The fee editor demonstrates a tuition/required-charge proposal for one example offering. Programme/profile editors show a draft and publication pathway with fictional data. Production still needs full item-level schemas, attachments, authorised source handling, identity checks and reviewer policy. No prototype editor is a live school management system.

### Acceptance

Known total updates only after approval, in all consuming pages. A zero amount is an explicit real amount, not a substitute for missing evidence. A term/year mismatch is flagged. Mode/programme changes cannot keep an unrelated earlier fee hidden underneath them.

## Submissions review queue and publication decision

### Submission history

Representatives can inspect their own proposal history, status, reviewer feedback and the next action. Draft, pending review, changes requested, rejected and published are different statuses. A feedback message must explain what evidence is missing. This is an update history, not a permission to change audit records.

### Administrator queue

Prioritise claims, critical field changes, harmful correction reports and source batches. Show actual workload and ageing once services exist; do not fill design charts with fictitious business performance. Filtering/sorting should help reviewer triage, with scoped evidence access and a clear assigned owner.

### Review decision

Display institution/campus/offering, base publication version, before/after fields, effective period, source/evidence and submitter context. Reviewer writes a decision reason. Approve and request-changes are separate actions. Production can reject a proposal; no decision is implied by merely opening its page.

### Publication contract

- Server verifies reviewer identity, scope, transition, evidence and base version.
- A transaction creates the new published version and audit event together.
- Repeated action uses an idempotency key and returns the existing decision.
- A conflict does not silently overwrite another publication.
- After-commit cache invalidation uses durable retry; public payloads expose dates/version.

### Acceptance

A requester cannot approve their own critical change without authorised separation rules. A missing reviewer note/source blocks the required decision. Pending facts remain unpublished. Wrong-scope, duplicate, revoked and stale actions have tested failures. Sensitive evidence stays private.

## Data imports and correction operations

### Imports workspace

Importing begins with rights and a source owner, not a “connect government” button. Stage files privately, validate format and rows, normalise units/periods, reconcile institution identities and show a change/error preview. Batch actions do not bypass critical fact review. MINEDUC is an intended source to approach; an endpoint and delivery agreement are not known.

### Import states

- Source permission recorded → uploaded/staged → validating → invalid rows quarantined → preview ready → reviewed → published or rejected.
- Missing scope/rights blocks publication.
- Duplicates require reconciliation, not arbitrary name-based merging.
- Batch/version lineage makes mistakes recoverable through compensating versions.
- File errors explain expected headers/units and preserve a safe retry path.

### Corrections workspace

Incoming reports are triaged by potential harm, assigned, investigated and resolved with a reason. Review sources and contact the institution where appropriate. A harmful disputed fact may need a visible warning or temporary suppression before the full investigation ends. The reporter is not automatically treated as authoritative.

### Operational integration

Monitor freshness, queue age, dependency errors, search latency, AI costs and access changes. Assign update/support owners. Rehearse backup restoration and revocation. Phase 2 recovery/latency targets remain proposals requiring actual evidence; a nice dashboard is not an operational test pass.

### Prototype limits

CSV header preflight and a staged sample illustrate validation; no file is uploaded or real batch published. Reports are tab-local unsent fixtures. Real security, identity reconciliation, workload estimates and recovery are future implementation checks.

## Visual system and page composition

### Approved design direction

Warm cream surfaces, layered teal landscapes, coral primary actions and dark navy text define the current Scour experience. Rounded Nunito headings and Manrope body text keep the application friendly and readable. D is the approved identity; Skoo is the character name. H and the earlier cobalt system are historical references.

| Token | Value and use |
| --- | --- |
| Main surface and hero | #FFFCF4 page; #FFF6E3 warm hero/mascot cream. |
| Brand and hover | #087F75 teal; #075E59 dark teal. |
| Text and secondary text | #102E43 ink; #506561 muted text. |
| Primary action | #FF6348 coral with #242D36 dark text; never assume white text passes. |
| Supporting surface | #E4F2ED pale green for helpful/context areas. |
| Typography | Nunito 800–900 headings; Manrope body/forms; resilient sans-serif fallbacks. |
| Spacing and targets | 4/8px spacing rhythm; readable gutters; primary targets at least 44px; visible keyboard focus. |

These are current prototype values, not a complete audited production token library. Verify contrast for each text, control, hover, disabled and focus combination. Do not communicate a status through color alone.

### Different compositions for different tasks

| Page family | Structure |
| --- | --- |
| Home | Centered search hero, landscape/Skoo, three examples and education-stage paths. |
| Search | Editable request, central progress/clarification, then explained result groups. |
| Discovery | Needs/filter panel with school cards and missing-fact explanations. |
| School profile | Identity before gallery, section tabs, rich facts and contextual contact/visit panel. |
| Choice and guidance | Page heading, contextual journey rail and task-specific content. |
| Guided needs | Three semantic fieldsets, validation and confirmation dialog. |
| School and review workspaces | Scoped navigation, role context, drafts/review history and tables. |

### Skoo identity and expression use

Preserve Skoo’s cream loop shape, top-right tuft, unequal cream eyes, navy pupils, coral right eyelid and flexible pointing arm. The neutral SVG is the logo master. A clean redraw and original D reference are stored in Branding/Official. Two sheets in Branding/Mascot contain 24 still expressions/reactions; they are not animation or transparent individual exports. Generated proportions vary and need cleanup before production asset use.

Use welcoming for first entry, curiosity for questions, thinking/searching for real progress, explaining beside reasons, listening beside editable needs, comparing for shortlists and reassurance for recovery. Celebrate completing a useful step, never imply admission or guaranteed suitability. Sad/frustrated poses must not shame people for grades, budget, leaving or missing a streak. A strongly determined retry pose needs softening if used with an error. Keep operator decoration restrained.

The prototype currently uses the neutral Skoo SVG in headers, progress, helper notes and empty states. The 24-expression library is available design work, not integrated behavior. Animation, blinking and expression switching remain future implementation. Provide text status independently; decorative Skoo has empty alternative text, while meaningful standalone illustrations need useful alternatives.

### Photography and icons

Use consistent stroke SVG controls. Meaningful images have descriptive alternatives; decorative icons are hidden from assistive technology. Stock imagery is explicitly illustrative. Production needs permitted accurate school assets and appropriate handling of people pictured. Do not imply the stock campus belongs to a named fictional school.

### Content voice

Simple English, useful verbs, clear next actions and no invented metrics. “Confirmed evaluated needs” describes only evaluated facts. A claim is not factual verification; submit is not publish; a checklist is not a booking. Skoo guides the decision without making it for the user.

## Responsive accessibility and state design

### Layout behaviour

Desktop: full navigation, multi-column discovery, contextual journey rails, school contact panel and scoped workspace sidebar. Tablet: fewer columns and responsive task stacking. Phone: accessible menu, compact/stacked home controls, one school card per row, identity before profile photos, stacked contact/actions and locally scrollable tabs, workspace navigation and comparison tables. These local scroll areas must not create whole-page overflow. Do not hide useful actions just because a screen is small.

### Accessibility quality target

- Semantic header/main/nav/footer; one main heading; useful reading and keyboard order.
- Visible labels and bounded inputs; field errors say how to recover and retain data.
- Focus rings, accessible names/pressed/selected states; modal Escape, focus containment and return.
- Target readable contrast, text enlargement, reduced motion and 44px touch areas.
- Sticky elements must not obscure focus/content. A colour alone never indicates fit, error or approval.

### Shared state matrix

| State | Expected behaviour |
| --- | --- |
| Loading | Keep the request editable, name actual progress, offer cancel and prevent duplicate work; bound timeout. |
| Empty | Distinguish empty shortlist, no confirmed fit and no coverage; give a relevant next action. |
| Partial / stale | Show unknown required fields, source dates and stale/disputed status; no invented completion. |
| Error | Explain cause category, retained data and retry/fallback; no raw secrets or stack traces. |
| Success | Confirm only the completed action: saved, submitted, reviewed or published. |
| Conflict / revoked | Stop unsafe action; show refresh/reconcile or access recovery without overwrite. |

### Motion and perceived speed

Use a restrained search orbit/stage entrance and short result reveal; give immediate visible feedback when a control is used. Respect prefers-reduced-motion by removing animation and staged waits. The demo uses artificial stage delays to show the concept. Production must show actual service progress; do not introduce mandatory waiting or false claims that database work has occurred. Expression sheets are not animated in the current prototype.

### Validation limits

Keyboard/viewport checks support this prototype. They do not prove complete WCAG conformance, screen-reader quality, reviewed Kinyarwanda, actual-device performance or production error handling. Those remain explicit acceptance activities.

## Production boundaries contracts and implementation sequence

### Shared production architecture

Web and future native clients use one versioned API for catalogue reads, matching and moderated updates. Begin with a modular server and relational database. Separate catalogue, matching, assistant, claims/review and import boundaries. Providers are replaceable adapters, not hidden business logic in screen code. No new microservice is justified by screen count alone.

### Data and API design dependencies

Reuse the Phase 3 Database and API draft: institution → campus → offering/period → costs/entry/support facts → evidence/publication. Search responses expose groups, evaluated needs, versions and source IDs. Critical writes require scoped identity, proposal base version, authorised review, transaction and audit. The prototype’s shared JS/session state must not become a trusted production write path.

### Development slices

- Permitted catalogue import/staging → published offering → guided search → dedicated school detail.
- Choice tools → compare → coverage/correction → reviewed contact and useful visit preparation.
- Assistant extraction/clarification → same matching service → grounded explanations and language evaluation.
- Real role verification → scoped drafts → reviewer decision → publication/audit/conflict tests.
- Operations → usage/cost controls → accessibility/performance → backup/incident rehearsals.

### First release and later work

Core search, details, comparison, contacts, claims, updates and corrections follow the Phase 2 Must baseline for released journeys. Content/tools can be phased deliberately. Family accounts, notifications, admissions, fee payment, public reviews and ERP remain Later/outside. A broad design is not a promise to implement all pages before the smallest useful launch.

### Decisions still required

First real journey/area, catalogue rights, academic rules, reviewed languages, preference ordering, verification evidence, reviewer staffing, approved vendor/privacy arrangements, costs and operational service levels.

## Review evidence and next design decisions

### What must be checked now

- Does each role understand its next action without coaching?
- Can a family recognise a missing fee, different period or unsupported criterion?
- Does each school page provide enough useful detail for a better visit?
- Can users move between results, school pages, shortlist and comparison without losing context?
- Can school staff distinguish draft, submission and publication?
- Can a reviewer detect stale scope/evidence rather than simply click approve?

### User study

Observe 5–8 varied parents/students and 3–5 school staff completing real tasks on agreed devices. Include people with limited connectivity and reviewed Kinyarwanda terms. Record completion, wrong assumptions, confusion, time and abandonments; revise before freezing design. These are proposed participant ranges, not completed research.

### Prototype verification

Current evidence records 449 browser checks: 42 search checks, 91 search audit checks and 316 redesign checks. The redesign suite exercises all 76 routes at 360px and 1440px, with 24 screenshots across 12 phone/desktop examples. Representative screenshots were visually reviewed. The reports are in outputs/D-Brand-Redesign. These are browser checks, not completed parent/student usability studies. Dedicated URLs, ordinary back navigation, result/fee integrity, tab state, comparison limit, update review and mobile layout are testable here. No live AI, production data, authority check or real-source validation is claimed.

### Design completion criteria

Founder and representative users understand the proposed screens; critical journeys are reviewed; open release and data decisions are assigned; states/permissions/contracts are agreed; usability findings are addressed. An HTML prototype plus a long document does not by itself meet those evidence gates.

### Files and next step

Serve Docs/03-Design/Prototype and open http://127.0.0.1:8766/. Use the screen directory to inspect all 26 application routes and 50 fictional school URLs. Design-System/MASTER.md and its page notes describe the current layers; Branding/Mascot holds Skoo sheets and usage notes. The previous prototype and pre-revision documents are dated archive snapshots. Review the connected journey and visual direction, record feedback, then refine level-specific/campus/claim/reviewer details before production development.
