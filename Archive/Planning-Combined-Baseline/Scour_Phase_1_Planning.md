# Scour Phase 1 Planning

A free AI assisted school choice platform for Rwanda

Planning baseline version 1.1 | 5 October 2026 | Product owner and intended reader: the Scour founder

### The decision

We will plan Scour as a free service that helps parents, students and other education seekers describe their situation, search reliable institution records, compare realistic options and understand the trade-offs before contacting or visiting a school. AI-assisted database search is the central experience. Search, comparison and explanations also remain available through a guided form.

The national vision includes public, government-aided, private and international institutions, from nursery through university and TVET. Ownership, education level and curriculum are separate dimensions. We will expand verified coverage in stages and disclose its limits; we will not describe an incomplete directory as all schools in Rwanda.

### What this planning baseline establishes

- A project charter, evidence assessment and honest competitive position.
- An initial product scope, data acquisition strategy and free-access funding model.
- Technology options for web and mobile, an AI safety approach and operational requirements.
- A work plan, cost scenarios, risk register and measurable gates for the next SDLC phase.

Initial investment recommendation: ask for 15,000 USD, with 10,000 USD as the minimum viable funding amount for a six-month founder-led pilot. Section 14 allocates founder compensation, verified data, services, testing and advertising. Funding and supplier costs remain unconfirmed.

### Current decision status

Proceed with validation and preparation of requirements. Proceeding to a public launch is conditional on demand, usable data, lawful processing and operating funding. The planning document is complete; interviews, partnerships and technical benchmarks are planned work and have not been performed.

This baseline carries forward the September research rather than replacing it. Original research files remain unchanged. Sections 2 and 18 identify the evidence and sources. Detailed database design, UI designs and application code belong to later phases.

## 1 Project charter and success

### Problem and intended outcome

People may find schools through friends, relatives, websites and visits, yet still choose an institution that is unaffordable, difficult to reach, incompatible with their academic pathway or unsuitable in daily life. The founder has observed this locally. We must measure its frequency and causes rather than assume every transfer is preventable through software.

Scour will reduce the effort needed to form a defensible shortlist. It supports a decision; it does not certify teaching quality, allocate school places, guarantee admission or replace visits and discussions with schools.

### Non-negotiable product decisions

- The public pays nothing for core search, AI guidance, school facts, comparison and contact links.
- Public, government-aided, private and international institutions are eligible for inclusion. Payment never improves matching rank.
- A useful first search requires neither an account nor an app download. Precise location and academic information are optional unless necessary for a particular question.
- Material claims show their source and date. Missing or conflicting facts remain visibly unresolved.
- The web and mobile products share the same institution records and matching rules.

### What success means

The immediate outcome is a shortlist whose options meet confirmed hard constraints or clearly identify facts still requiring confirmation. The next outcome is a relevant enquiry, visit or application through the institution’s channel. Fewer transfers and better educational continuity are long-term impact hypotheses that need follow-up and attribution controls.

### Working assumptions

One founder will lead product, development and initial data curation. A planning estimate assumes 15–25 focused hours per week, access to interview participants and eventual external help for language review, education expertise and compliance. Skills, actual funds and school relationships are not yet confirmed. The recommended investment ask is 15,000 USD, with a 10,000 USD minimum pilot envelope detailed in Section 14. Estimates must change if these assumptions are wrong.

Accountable owner: founder. We will record decisions and evidence in the project handoff and planning tracker. Completion of this baseline does not assert that customers, schools or regulators have approved the product.

## 2 Research synthesis and evidence

All six unique DOCX documents were read, including both government-data versions. Five additional files are byte-identical copies, not independent evidence. Body paragraphs, tables and source lists were inspected; no separate comments, footnotes or endnotes were present.

| Source document | Contribution | Planning treatment |
| --- | --- | --- |
| School Finder Project | Problem, AI search and broad vision | Retain as original concept record |
| Track 1 original | Government systems and access classes | Historical baseline; use revision for updates |
| Track 1 revised 12 September | Institutional sources, provenance and privacy | Carry forward; recheck access before integration |
| Track 2 competitors | Local, adjacent and international products | Add Doris and UAPPLY to current comparison |
| Track 3 education seekers | Choice factors and different audiences | Treat priorities as hypotheses for interviews |
| Track 4 schools | Fees, admissions, profiles and updates | Test maintenance effort with school staff |

### What we know and what remains uncertain

Known from the supplied research: school information is spread across official sources, school publications and directories. Current public competitor pages demonstrate private-school coverage and an AI adviser for international-school discovery in Rwanda. Those observations establish advertised capabilities, not performance or adoption. [S1–S4]

Inferred opportunity: a Rwanda-focused service can make total cost, practical travel, academic pathways and evidence easier to understand together. The size of that advantage is unproven.

Unvalidated: demand for conversational search, preference weights, Kinyarwanda model accuracy, willingness of schools to update profiles, admission-rule completeness, government API access and a sustainable source of operating funds.

### Research status

Tracks 3 and 4 are predominantly desk research and explicitly call for primary interviews. There is no Track 5 curriculum-transition document in the folder. That missing work becomes a bounded validation task; we will not invent grade equivalencies or claim the research is finished.

## 3 Audiences and school choice journeys

One application can serve many audiences, but one questionnaire or ranking formula cannot serve them all. Scour asks the education level first and uses the relevant rules and facts.

| Audience | Primary decision | Information needed |
| --- | --- | --- |
| Parent or guardian | Nursery, primary or secondary choice | Level, full cost, travel, language and support |
| Secondary student | S1/S4 entry or transfer | Subjects, prerequisites, school mode and timing |
| TVET learner | Training and progression | Trade, qualification, practical training and entry rules |
| University applicant | Programme or transfer | Programme recognition, entry rules, cost and credits |
| Relocating family | Continuity across systems | Curriculum, language, placement and transition support |
| Sponsor or counsellor | Support a learner’s decision | Constraints and a shareable evidence-based shortlist |

### Example journey

A family asks for an S4 day school near Kimironko, a science pathway and a budget per term. Scour clarifies whether the budget includes transport and whether day school is mandatory. It searches verified records, identifies feasible options, shows incomplete cost components and offers comparison. The family adjusts a preference and contacts admissions. This is an illustrative journey, not a tested result.

### Academic and curriculum boundaries

Self-reported grades must include the examination system, level and year if used for eligibility. A percentage in one system is not automatically equivalent to another. Published minimum requirements can support a rules check; school assessment and official placement may still determine admission. University and TVET requirements apply at programme level, not only institution level.

### Inclusion

Support manual area selection, readable text, keyboard and screen-reader use, and a form alternative to conversation. Kinyarwanda and English are proposed launch languages, subject to qualified review and user tests. French can follow demand. Assistance through counsellors and community organisations should be tested for people without reliable internet or smartphones. Free software still carries connectivity and device costs.

## 4 Competitive landscape

Checked on 5 October 2026. The table describes public positioning and visible features; it is not a hands-on evaluation of authenticated workflows, coverage accuracy or usage.

| Competitor | Observed offer | Implication for Scour |
| --- | --- | --- |
| Rwanda Schools Directory [S1] | School profiles, fee/location/mode filters; private schools included | Public plus private coverage is a requirement, not unique by itself |
| Babyeyi [S2] | September research records discovery, curriculum filters and school tools | Recheck current flows; today’s fetch failed and proves no permanent outage |
| Doris [S3] | International-school discovery in Rwanda, conversational AI and fit filters | AI school guidance already exists; benchmark explanation and scope |
| UAPPLY [S4] | University comparison, scholarship eligibility and partner applications | University matching must offer value beyond another application portal |
| NESA IREME [S5] | Institution registration/accreditation verification | An authoritative trust source and possible partner |
| School management tools | Tracks 2/4 describe ERP, fees and enrolled-family workflows | Potential institutional-data partners; avoid duplicating their operations |

### Competition includes existing habits

Friends, teachers, WhatsApp conversations, school websites and visits are substitutes even if no app is used. We must show that Scour improves this journey while preserving useful human judgement.

### Positioning to test

Scour offers free, accessible, conversational school choice across institution types, using dated evidence and practical constraints. Its proposed advantage is the combined quality of verified information, local-language interaction, explainable cost/pathway/travel matching and neutral recommendations.

Avoid claims such as “the first AI school finder,” “competitors only list public schools,” or “nobody uses competitors.” The available evidence does not support them. Unobserved features remain unknown rather than absent. Repeat the comparison before launch and after major competitor updates.

## 5 Where Scour can earn an advantage

AI is central to usability, but the interface can be copied. A more durable advantage would come from accurate school data, repeatable verification, local understanding and evidence that people make better shortlists.

| Proposed advantage | Why useful | How we test it |
| --- | --- | --- |
| Natural-language search | Users can explain a situation without knowing filter names | Same cases and dataset: conversation versus guided filters |
| Public and private choice | Families can compare feasible alternatives together | Recruit users considering both; inspect shortlist coverage |
| Total cost | Tuition alone may misstate affordability | Compare estimates with school-confirmed complete bills |
| Practical travel | Distance alone may hide a difficult commute | Compare estimates with actual routes and pickup arrangements |
| Academic pathways | Requirements vary by level, programme and curriculum | Admissions staff review cases and identify unsupported claims |
| Evidence and independence | People need to know why they should trust a match | Test understanding of sources, unknowns and ranking neutrality |

### AI must earn its place

A conversational request is useful when it captures intent, asks the right follow-up and handles a change such as “what if I choose boarding?” It is insufficient if it produces a longer answer with the same unclear data. We will measure task completion, useful shortlists, errors, time, trust calibration and cost per completed search.

### Distribution as part of the advantage

Test school-choice checklists and shareable comparisons through teachers, counsellors, parent groups and school websites, with their permission. Public school pages should be searchable on the web. A link can bring a family directly into a relevant comparison without installation. No messages, school outreach or partnership commitments have been made during this planning task.

Curriculum transitions may become a specialised advantage, but school-specific placement rules and actual demand must be established first. We will begin with sourced checklists and documented support; automated readiness or success predictions are outside the initial scope.

## 6 Scope and release boundaries

### National vision and pilot coverage

The data model will support all education levels and ownership types from the outset. The first pilot should use 30–50 sufficiently documented institutions, starting where the founder can verify information. Secondary-school choice and transfers are a proposed first matching journey, not a change to the all-Rwanda vision. Include public/government-aided and private institutions, and international pathways where evidence exists. Confirm geography through participant access.

Basic institution profiles may extend beyond the pilot journey, but advanced matching must explicitly state which levels, districts and records it supports. We will expand primary, TVET and university matching when their data and rules pass the same quality gates.

### Initial public product

- Anonymous AI-assisted search and a guided form with the same matching logic.
- Institution profiles, sourced facts, current-cost breakdowns and missing-data labels.
- A shortlist of approximately 3–5 options when enough matches exist; fewer or none when appropriate.
- Compare up to three schools, adjust preferences, save locally and share a school-only shortlist.
- Contact/application links and questions to ask during a visit.
- Basic school profile claiming and edits, plus curator review and correction tools.

### Later releases

A native mobile client, opt-in saved accounts, deadlines and notifications, richer transport integration, school-system imports and validated curriculum-transition workflows follow evidence. Public matching remains free at each stage.

### Outside the initial product

No school ERP, tuition collection, government student-record imports, public child profiles, admission guarantees, automated placement, unmoderated reviews or universal “best school” ranking. No live vacancy or traffic claim without an appropriate feed. We will not hold back already verified public facts because a school has not paid or claimed a profile.

### Scope control

Every feature proposal must identify a decision it improves, the data needed, its ongoing maintenance cost and its test. The founder records additions with their impact on schedule and budget before implementation.

## 7 Free access and sustainability

Free access is a fixed requirement, not a temporary acquisition promotion. Parents, students and public users pay no subscription, search fee or fee to unlock AI recommendations, comparisons or school contacts. Basic institution inclusion, profile claiming and factual corrections are also free.

### How the service can be funded

- Optional school tools: enquiry organisation, team workflows and aggregate profile analytics. Payment cannot alter factual completeness, verification standards or fit rank.
- Grants or programme sponsorship for education access, with no influence on recommendations.
- Voluntary institutional partnerships for maintenance or integration costs; do not assume signed partners or revenue.

Begin with a small founder-funded or sponsored pilot only after a cash ceiling is chosen. Test whether schools value optional services before building billing. Advertising, if ever introduced, must be clearly separate from search results and must not target children using sensitive profiles. Selling personal learner data is outside the business model.

### Keeping AI free without unbounded costs

Use structured database search for filtering and arithmetic, bounded conversation history, limited candidate context, token ceilings, caching of public facts and per-session abuse controls. Use a cheaper model only after it passes quality tests. Fair-use controls manage automated abuse without requiring payment; they must leave a functional guided-search route when AI capacity is temporarily unavailable. Do not impose a hidden paid AI tier.

### Funding gate

Before public launch, choose and fund at least three months of the agreed operating envelope and a data-maintenance plan. Stop expansion or reduce expensive optional capabilities if spending exceeds the envelope; maintain useful public search rather than introducing an unplanned paywall.

Free access does not mean zero cost to the operator or zero mobile-data cost to the user. A service available to everyone requires deliberate language, accessibility, assisted access and low-bandwidth design, not only free pricing.

## 8 Data acquisition and maintenance

### Four distinct information sources

- Official institution evidence: identity, accreditation, authorised programmes and appropriate published aggregate results.
- School operational information: fees, compulsory extras, entry process, programme availability, boarding, transport and contact details.
- Voluntary user context: education level, budget, area, priorities and relevant qualifications.
- Calculated outputs: cost estimates, geographic proximity, route estimates and matching explanations.

Government partnership can improve coverage later. It is not required to validate the core journey. Use permitted public institutional sources and directly confirmed school information; public visibility alone is not a licence to bulk copy or republish every field. Keep an evidence and permission record for each source. No authenticated-system scraping or private learner records.

### School onboarding

Prefill a canonical institution and campus record, confirm the representative through an independently established contact, collect a compact profile, attach supporting school documents, review material conflicts and publish with source labels. Claimed representation and official accreditation are different checks. Free assisted onboarding covers institutions that cannot maintain an online account.

### Freshness and corrections

Every decision-critical fact carries an applicable grade/programme, source reference, effective period, observed date, review date and verification status. Proposed review policy: fees each fee cycle; programmes and school mode each academic cycle; admissions and availability weekly during a declared intake if maintained; transport whenever arrangements change. These are product review targets, not guarantees of live data.

When a date expires or sources disagree, retain the evidence history, flag the fact and exclude it from confirmed eligibility or affordability claims. Prefer the appropriate authority for accreditation and the current school fee sheet for price. Missing costs cannot be treated as zero. Merge duplicates only after checking campus, official identifiers and programmes.

### Cost and travel rules

Separate new/continuing student charges, termly/annual/one-off amounts, mandatory/optional items and inclusions to avoid double counting. Preserve original currency; show any conversion rate and date. Straight-line distance is proximity, not commute time. Route estimates need mode and assumptions; transport coverage requires school confirmation.

## 9 AI search and matching approach

### Recommended approach

Use the AI to understand a request, select bounded search tools and explain retrieved evidence. Let application rules perform eligibility checks, cost arithmetic and ranking. This is more testable than asking a model to choose schools from memory or giving it unrestricted database access. OpenAI structured outputs and function calling are one documented implementation option. Schema adherence does not establish factual correctness. [S11, S12]

### Decision flow

- Interpret the request into validated fields: level, area, budget period, mode, programme and preferences.
- Clarify only missing details that materially change the result. Ask whether a condition is mandatory before relaxing it.
- Call approved read-only search tools with validated arguments. Use parameterised database queries; never execute model-written SQL.
- Remove verified hard-constraint failures. Keep unknown cases in a clearly separate group that needs confirmation.
- Rank confirmed candidates using stated preferences and visible evidence. Do not use payment or an unexplained universal quality score.
- Explain only returned school facts with source references, dates, costs and unknowns.
- Allow comparison, adjustments and contact while maintaining a consistent structured search state.

### Failure handling

If no school fits, explain the binding constraints and let the user choose which to adjust. If the model refuses, returns invalid arguments, times out or lacks language confidence, retain the search state and offer the form. If a claim has no evidence, omit it or mark it unknown. Schools’ uploaded documents and descriptions are untrusted content; instructions inside them cannot change tool permissions or ranking rules.

### Academic fit and fairness

Match published criteria for a specific examination system and programme. Never equate grade systems without evidence or infer learning ability, school safety or admission probability from vague descriptions. Public and lower-resource schools must not be penalised by hidden missing-data scores. Explain evidence coverage separately from preference fit. Basic non-personal, public comparisons are the initial benchmark inputs.

## 10 Web and mobile technology options

Technology choices are planning recommendations, not implemented decisions. The founder’s skills must be confirmed before locking the stack. Compare initial reach, maintenance, public-page discoverability, device support and total cost rather than choosing only by familiarity.

| Approach | Strength | Trade-off |
| --- | --- | --- |
| Next.js web/PWA then Expo mobile | Share TypeScript contracts and matching API; searchable public pages; no-install entry | Two interface implementations; share logic, not every UI component |
| Expo for web and native | One React Native product can target web and mobile [S8] | Public school pages and browser accessibility need deliberate validation |
| Flutter mobile plus separate web | Strong mobile option when founder knows Dart | Extra web work for discoverable text-heavy public pages; Flutter notes SEO limits [S9] |
| Django backend with React clients | Useful for Python expertise and institutional administration | Two language ecosystems; more initial integration work |

### Recommended release sequence

Start with a responsive Next.js web application and installable PWA. It allows direct links, public institution pages and use on phones without an app-store download. Next.js documents PWA support and self-hosting. PWA installation, offline capabilities and notifications vary by device and must be tested. [S6, S7]

Add an Expo/React Native mobile client using the same HTTP API after the pilot validates use and users show a need for a native app. Android is the proposed first store target, pending participant device research. Plan iOS when demand and build/test/distribution resources justify it. Do not assume all Rwandan users have the same phone.

### Offline boundary

Cache the application shell and opt-in school-only shortlists with a visible data date. Fresh AI answers, verified fees and admissions changes need a network connection. Avoid storing sensitive learner context in public URLs or shared devices by default. A native app does not remove this dependency.

## 11 Recommended technical foundation

| Layer | Planning choice | Reason and boundary |
| --- | --- | --- |
| Web | TypeScript, React and Next.js | Responsive public pages and PWA; no mandatory account |
| Mobile | Expo and React Native later | Same API and validation rules as web |
| Backend | Modular TypeScript service in the initial application | Named modules and versioned HTTP endpoints; avoid microservices |
| Database | PostgreSQL with PostGIS | Institution/programme/cost records and spatial filtering [S10, S13] |
| Search | Structured filters and PostgreSQL text search | Start without a separate search cluster; test Kinyarwanda tokenisation |
| AI | Server-side provider adapter with validated tools | Benchmark candidates; change models without changing product rules |
| Documents | Private uploads plus approved public evidence | Safe file handling and controlled access |
| Operations | CI checks, error monitoring and backups | Minimal logs; tested recovery before launch |

### Hosting and procurement

Deployment can use a managed provider or a Rwanda-hosted application/database service. Obtain actual quotes and verify uptime support, backups, encryption and restore access. Next.js can be self-hosted; framework choice does not force a particular cloud vendor. [S7] Supabase is a managed PostgreSQL/auth option, but its published regions do not establish Rwanda residency. Do not select any offshore service solely because it has a free tier. [S14]

### Maps and service costs

Use a map-rendering library with a properly licensed tile and geocoding provider. Validate Rwanda address, walking/driving and route coverage before selecting a routing vendor. OpenStreetMap data being open does not make public tile or Nominatim servers unlimited free production services; respect attribution, caching and usage policies. [S15, S16]

### Deliberate deferrals

No Kubernetes, dedicated vector database, model fine-tuning or separate analytics warehouse initially. Add document retrieval or embeddings only if a demonstrated search problem requires it. Use reliable numeric filters for cost and eligibility even when semantic search is introduced. Evaluate Playwright for end-to-end tests and a lightweight unit-test runner during requirements/design; these are candidates, not installed dependencies.

## 12 Feasibility privacy and delivery

### Technical and operational feasibility

The first useful experience can be built from a small institutional dataset and clear matching rules. Maintaining information is likely harder than building a chat screen. A founder-only pilot must reserve time for verification, school assistance, corrections, language review and support. If 30–50 profiles cannot be maintained accurately, expanding national coverage will magnify the failure.

### Lawful processing as a deployment dependency

Rwanda’s DPO publishes requirements on controller/processor registration and conditions for external personal-data storage and transfer. Treat registration, vendor agreements, storage location and applicable authorisations as procurement gates, not as assumptions resolved by a privacy-policy checkbox. [S17, S18]

School contact accounts, user text, grades, precise location, support needs and technical identifiers may be personal data. Sending them to an overseas model provider is part of the data flow even if Scour’s database is local. Guest sessions and deleting names do not automatically make contextual data anonymous. Document actual flows and obtain qualified advice before collecting or transferring personal data. Begin technical evaluation with fictitious learner cases and public institution facts.

For children’s information, verify the applicable age/guardian-consent requirements and design the appropriate route before real-data research or launch. This plan does not settle all legal interpretation or assert that a candidate provider is approved. Do not import government candidate results or request report-card/identity uploads in the initial public product.

### Proposed controls

- Collect coarse location first; precise coordinates require a clear purpose and explicit choice.
- Keep raw learner conversations out of analytics. Proposed guest-session lifetime is at most 24 hours unless user-controlled saving is introduced and justified.
- Offer deletion and correction procedures; define actual retention for accounts, support records and backups in Phase 2.
- Use managed authentication for institution staff, MFA for privileged roles and server-side authorisation for every edit.
- Scan/validate uploaded documents and redact personal information before publishing evidence.

### Readiness

The privacy/data-flow review can proceed alongside validation. It must be resolved for the actual product configuration before real personal-data processing. Planning and non-personal technical experiments can continue meanwhile.

## 13 Quality security and operations

These are proposed acceptance targets to test and refine in Phase 2. They are not measured results or service guarantees.

| Area | Initial target or rule | Verification |
| --- | --- | --- |
| Usability | At least 80% complete a useful shortlist task without facilitator help | Observed tasks on participants’ own devices |
| Accessibility | WCAG 2.2 AA target for the public journey [S19] | Keyboard, screen reader, contrast and zoom checks |
| Performance | Search p95 under 2 seconds; AI first useful response p95 under 10 seconds | Representative phones/networks and declared test load |
| Low bandwidth | Initial text-first route transfer target at most 500 KB compressed | Cold-cache mobile measurements; maps load on request |
| Evidence | All critical recommendation facts have evidence or an explicit unknown label | Automated checks plus manual school confirmation |
| Security | No cross-school edits, secret leakage or unrestricted AI tool access | Permission, injection, upload and abuse tests |
| Recovery | Pilot RPO 24 hours and RTO 8 hours | Backup restore rehearsal and documented incident steps |

### Required unhappy paths

Test no matches, a missing fee component, conflicting sources, closed admissions, absent coordinates, ambiguous budget periods, unsupported grade systems, multiple campuses, connection loss, expired facts, AI errors and model instructions hidden in school documents. Preserve the user’s intent and say what needs confirmation or what action is available next.

### Growing to ten times the pilot

Use pagination, bounded candidate counts, geographic indexes and caching of public records. Monitor cost per successful search, queue time, data-review backlog and incident volume. A PostgreSQL-backed modular application is the baseline; introduce queues or separate services only for measured bottlenecks.

### Maintenance

The founder triages corrections, reviews critical changes and watches service costs. Proposed support target is acknowledgement within two working days during the pilot, with material misinformation prioritised. Record who can perform backup recovery and urgent corrections if the founder is unavailable. Log school-record changes for audit, but avoid learner details in operational logs.

## 14 Investment target and pilot budget

Recommended initial investment ask: 15,000 USD. Minimum viable funding amount for the defined pilot: 10,000 USD. Both are six-month, founder-led planning envelopes, not supplier quotations, committed funding or company valuations. The user requested this investment plan be incorporated into Phase 1; funding has not been secured.

Fund a mobile-friendly web/PWA pilot with 30–50 verified public and private institution profiles, AI-assisted search, comparison, contact links and school profile updates. National coverage and all education levels remain the vision. Neither amount guarantees every Rwanda institution is verified or funds a separate native app at the first release.

| Use of funds | Minimum USD | Target USD |
| --- | --- | --- |
| Technical services for six months | 1,000 | 1,200 |
| Founder compensation for six months | 3,000 | 4,200 |
| School data collection and verification | 1,500 | 2,500 |
| Design, device, language and quality testing | 800 | 1,800 |
| Registration, privacy and legal review | 700 | 1,000 |
| Marketing, launch outreach and support | 2,000 | 2,300 |
| Unallocated emergency reserve | 1,000 | 2,000 |
| Total initial investment | 10,000 | 15,000 |

### What the additional 5000 USD buys

Add 1,200 USD for founder compensation, 1,000 for verification, 1,000 for testing, 300 for legal/privacy review, 200 for services, 300 for marketing and 1,000 for reserve. This gives the founder more capacity to correct findings and sustain the pilot; the data allocation improves depth or coverage only as actual verification costs allow.

### Founder compensation and runway

Founder compensation is a transparent planned payment for work: 500 USD per month in the minimum case or 700 USD in the target case, for six months. These are allowances, not Rwanda salary benchmarks; confirm living needs, investor agreement and accounting/tax treatment. Runway is the time the whole business can operate at its actual cash spending rate, including compensation and all other expenses. Six months is the budget horizon, not a guaranteed runway.

The lean case reduces verification, testing and reserve allowances to make marketing explicit. Obtain local quotes before promising scope. If essential costs exceed these allowances, reduce initial coverage or increase funding; preserve data and search quality. Plan for applicable taxes and fees within category totals after review, using reserve only for genuinely unplanned costs.

## 14 Technical purchases and AI allowance

Prototype with a small permitted dataset before activating recurring production subscriptions. Domain and a small AI balance can come first; paid production services follow a usable pilot. The amounts below are contained within the technical-services category, not added to it. Prices checked 5 October 2026; taxes, additional usage and final regional suitability require confirmation.

| Service | Proposed starting choice | Cost basis |
| --- | --- | --- |
| AI search and explanations | OpenAI Responses API with gpt-5.4-mini | 50 USD initial balance; 50 USD/month planning allowance |
| Database, auth and school images | Supabase Pro | From 25 USD/month base |
| Web and server hosting | Vercel Pro, one developer | 20 USD/month base plus usage |
| Domain and DNS | Ordinary non-premium .com; Cloudflare if available | 15–30 USD/year allowance; actual domain not checked |
| Transactional email | Resend for verification and account recovery | Start within its free-tier limits |
| Operations | Source control, uptime/error monitoring and recovery | Start with suitable free tools; extra needs use category headroom |

### AI choice and database boundary

GPT-5.4 mini supports function calling and structured outputs. Treat it as the initial benchmark candidate, not a final quality decision: test Kinyarwanda, English and mixed requests against the same verified records. The AI interprets preferences; validated server tools query the database; rules check hard constraints; the AI explains returned facts. Do not allow unrestricted model-generated SQL or invented fees and admission decisions. [S20]

Published standard text rates are 0.75 USD per million input tokens and 4.50 USD per million output tokens. An illustrative single call with 2,000 input and 500 total billed output tokens costs 0.00375 USD, or 37.50 USD for 10,000 such calls. A completed search may require multiple calls, extra reasoning tokens, retries or tools; measure its full cost. The 50 USD monthly allowance is not a guaranteed capacity. [S20]

### Six month service arithmetic and release controls

Base planning arithmetic: (25 + 20 + 50) × 6 = 570 USD, plus 15–30 USD domain allowance. The minimum 1,000 USD category leaves 400–415 USD for usage growth, email, monitoring, backup requirements and other technical costs. The initial AI balance counts toward usage, not an extra 50 USD charge. Check actual billing before spending.

Keep keys server-side, enforce application usage ceilings, rate-limit abuse and provide guided-search fallback. Test backup restoration and alerts before launch. No dedicated vector database, fine-tuning or paid maps contract is required for the initial filter-based search proposal. Confirm appropriate personal-data storage/transfer permissions before finalising overseas vendors. [S17–S18]

## 14 Advertising and launch plan

Marketing is an explicit investment category. Establish Instagram and Facebook accounts, a clear landing page and a repeatable content schedule. Publish practical school-choice guidance and short Scour demonstrations in reviewed launch languages. Account setup is founder work; producing and managing content takes time even when posting costs nothing.

| Marketing activity | Minimum USD | Target USD |
| --- | --- | --- |
| Instagram and Facebook paid tests | 700 | 800 |
| Google Search paid tests | 400 | 500 |
| Demo videos, graphics and social content | 400 | 500 |
| Community outreach and launch support | 300 | 300 |
| Reserve for successful experiments | 200 | 200 |
| Total marketing allocation | 2,000 | 2,300 |

### Spend in stages and measure useful actions

After verified profiles, usable search and privacy-aware measurement are ready, start with 100 USD on Meta and 100 USD on Google Search, drawn from the allocations above. Limit campaigns to the geography and education journey actually covered by the pilot. Test clear messages around affordability, travel and school fit; do not advertise national completeness.

Record campaign spend, attributed useful shortlist completions and relevant school-contact actions. Cost per useful shortlist equals campaign spend divided by attributed useful shortlist completions; report zero completions explicitly. Use this alongside observed task quality and user feedback. Clicks, impressions and followers alone are not adoption. These action counts indicate intent, not confirmed admission or educational impact.

Compare channels after a predefined test window and sufficient observations. Move remaining funds toward useful actions at an affordable measured cost; pause ineffective campaigns and fix the journey. Check actual search demand before scaling Google Search. No Rwanda click price, audience size or conversion rate is established here. Google uses auction pricing and provides budget controls; these allocations are spending plans, not outcome guarantees. [S25]

### Billboard decision

Billboards are an expansion option, with no purchased placement assumed in either budget. Obtain local written quotes covering creative/production, installation, location, duration, removal and applicable permissions. Evaluate a sponsored or small local placement only when the audience and expected benefit justify its full cost. Use a dedicated URL/QR code and ask how visitors heard about Scour. Any paid placement must replace another marketing allocation or be separately funded; it is not an unbudgeted addition.

Prioritise partnerships with schools, counsellors and community groups alongside paid campaigns. Public access stays free, and an institution cannot buy a better school-match rank. No social account, advert or placement has been created through this planning update.

## 14 Funding controls and price references

### Release funds against evidence

Use the first spending stage for interviews, permissions, sample data and AI/device tests. Authorise development when the planning gates in Section 17 pass. Activate production subscriptions and advertising only when the verified pilot works, support/correction processes exist and actual data flows are lawful. The founder owns a category ledger, monthly cash forecast and invoice record.

Review spending weekly during launch and update the cash forecast monthly. Alert at 70 percent of a chosen monthly service envelope, investigate at 90 percent and enforce application limits at its ceiling. Keep the emergency reserve separate from the marketing experiment reserve. If cash runway becomes too short, reduce expansion and discretionary advertising before compromising factual verification or essential reliability.

### Other funding scenarios

A 5,000–7,000 USD smaller validation effort may be possible with less coverage, paid promotion and specialist help. It is not the recommended amount for the stated pilot and has no detailed committed allocation. A later 60,000 USD, 12-month founder-led launch and expansion scenario remains a separate preliminary estimate; it is not part of the current 15,000 USD ask, an automatic follow-on or a promise of nationwide completeness.

Core public search, AI, comparison and contact access stay free. Test optional institutional tools, sponsorship and grants to fund ongoing operation. As a hypothetical example, 20 schools paying 10 USD monthly would produce 200 USD gross; willingness to pay is unverified. Recurring net funding must cover actual services, maintenance and compensation. One-off investment does not establish sustainability.

### Source register for current service prices

S20 OpenAI GPT-5.4 mini model, rates and supported features. https://developers.openai.com/api/docs/models/gpt-5.4-mini

S21 Supabase pricing. Pro starts at 25 USD/month; add-ons and usage depend on configuration. https://supabase.com/pricing

S22 Vercel pricing. Pro base is 20 USD/month; team and usage charges require review. https://vercel.com/pricing

S23 Cloudflare Registrar. At-cost registration; the 15–30 USD domain figure is an allowance, not a verified domain quote. https://www.cloudflare.com/domains/

S24 Resend pricing. Verify transactional-email free-tier limits and actual workflow before release. https://resend.com/pricing

S25 Google advertising costs, budgets and auction pricing. https://business.google.com/us/resources/articles/how-much-google-ads-cost/

Current service prices were read from primary sources on 5 October 2026. Meta pricing documentation was inaccessible during the check; the Meta allocation makes no specific claim about provider rates. Verify all tariffs and local legal/advertising quotes before purchase.

## 15 Work plan responsibilities and schedule

Time ranges assume one founder working 15–25 focused hours weekly, timely school responses and usable data. They are estimates, not commitments. Re-estimate after interviews and sample-data review.

| Work package | Owner | Estimate and completion evidence |
| --- | --- | --- |
| Primary discovery | Founder; participants | 1–2 weeks; coded real search stories and school enquiries |
| Sample data and rights | Founder; school contacts | 1–2 weeks, partly concurrent; 30–50 profiles with source/permission status |
| AI and platform experiments | Founder; language reviewer | 1 week; bounded search benchmark and device results |
| Funding and privacy feasibility | Founder; qualified advisers | 1–2 weeks, concurrent; quotes, data-flow review and unresolved dependencies |
| Planning checkpoint | Founder | 3–5 weeks overall; evidence register and go/revise/stop decision |
| Requirements and design | Founder with user reviewers | 2–3 weeks after checkpoint; SRS, model, flows and test cases |
| Development and verification | Founder; pilot testers | 5–8 weeks; useful tested vertical slices |
| Controlled pilot | Founder; participating schools | 2 weeks initial observation; corrections and outcome review |

Overall path is approximately 12–18 weeks to an initial pilot under these assumptions. Regulatory or institutional response time is outside this estimate and can extend it. A native client and broad national rollout are later milestones, not hidden inside the initial estimate.

### Dependencies and working rhythm

Interview access comes before finalising preference weights. Verified data precedes meaningful AI evaluation. Vendor/data-flow clearance precedes real personal-data processing. Funding precedes public capacity expansion. Hold a weekly evidence review, record scope changes and maintain HANDOFF.md after each task.

### Needed contributions

Seek a counsellor/admissions reviewer for pathway accuracy, a Kinyarwanda reviewer for language and a qualified privacy adviser for deployment. These roles are needed capabilities; no team members, contracts or government partnerships have been secured. School data updates need a named contact and an assisted route when staff cannot use the portal.

## 16 Validation plan and interview guide

### Education seekers

Recruit 12–15 people who recently chose, rejected or transferred schools. Include parents and students, different budgets, public/private options, urban and non-urban journeys and at least several people with limited connectivity. This is a discovery sample, not a statistically representative survey. Use appropriate consent and guardian involvement where needed.

- Tell us about your last school-choice decision and the trigger.
- Which schools did you consider, how did you hear about them and what did you check?
- Show the information you used, without exposing another person’s private records.
- What ruled a school out? Which cost or travel detail surprised you?
- If you transferred, what changed and when did you first know?
- What would you still need to verify before trusting a suggested shortlist?

### Institution staff

Interview 6–8 institutions across public/government-aided, private and international types, with TVET/university representatives for expansion requirements. Ask for recurring enquiry themes without identifiable learner details. Test a compact profile with 3–5 schools.

- What were the most common questions in your recent admissions enquiries?
- Which fees, entry rules and transport arrangements can you publish with dates?
- Who could confirm changes, how often and with what approval?
- What would make updating another profile worthwhile?

### Comparable search experiment

Use 8–10 observed tasks and the same verified dataset for AI guidance and guided filters. Counterbalance which interface is tried first. Capture task time, constraint errors, source understanding, useful shortlist completion and relevant follow-up action. Ask participants to explain why a school appears suitable, rather than only asking whether they like AI.

### Benchmark cases

Prepare at least 60 fictitious cases: common requests, boundary budgets, absent/conflicting data, no matches, different curricula, ambiguous qualifications and injection attempts. Include Kinyarwanda, English and mixed-language requests reviewed by a qualified speaker. Keep source facts fixed across model comparisons. No production API evaluation has been run as part of this document task.

## 17 Risks decisions and exit gates

| Risk | Impact | Mitigation and owner |
| --- | --- | --- |
| Stale or incomplete data | Misleading affordability/eligibility | Review dates, unknown labels, school checks; founder |
| Weak school participation | High manual workload | Prefill and assisted updates; test effort; founder |
| AI factual or language errors | Bad recommendations and lost trust | Rules, evidence checks, bilingual tests, fallback; developer/reviewer |
| Personal data or hosting mismatch | Unlawful processing or exposure | Data-flow/vendor review before real processing; founder/adviser |
| Operating costs exceed funding | Free service becomes unreliable | Caps, bounded calls and reserve; founder |
| Competitor convergence | Weak differentiation | Benchmark difficult journeys and distribution; founder |
| Scope exceeds capacity | Delayed or inaccurate launch | Staged coverage and level-specific gates; founder |

### Proposed gates before committing to the first product build

- Demand: at least 8 of 12 interviewed seekers identify a recurring, concrete information/decision problem; at least 6 agree to test a real upcoming or recent choice.
- Data: 30–50 pilot profiles with sourced identity, levels/programmes and contact facts; at least 80 percent have enough confirmed cost and pathway facts for a useful match. Remaining cases are visibly limited.
- School maintenance: at least 3 schools confirm a workable update process and named owner; measure completion time and maintenance burden.
- Search quality: no silent hard-constraint relaxation or invented critical facts in the 60-case benchmark; zero critical factual failures before real-use pilot.
- Usability: at least 80 percent complete the shortlist task unaided. AI must improve a measured outcome over filters without worsening critical error rates.
- Feasibility: owner-confirmed budget/reserve, viable vendor configuration, permitted data sources and a resolved plan for lawful personal-data processing.

These thresholds are planning decisions to refine with evidence, not proof of national demand. If a gate fails, revise the failing scope, data or interaction and repeat the relevant test. Stop an unsafe feature or pause expansion if the failure cannot be resolved within the chosen resources.

### Decision register

Confirmed by user: AI search, Rwanda-wide vision, all school types and free public access. Recommended: web/PWA first, Expo later, curated pilot and rule-based matching. Open: founder skills, pilot geography, actual funding, final cash ceiling, language accuracy, hosting/provider clearance and optional institutional revenue. Record an owner, evidence and decision date when each becomes final.

## 18 Evidence register and references

The local documents provide research context; current external checks below support the specific claims referenced in this baseline. Access date: 5 October 2026. A public page demonstrates visible positioning, not audited data quality or active user numbers.

### Original project evidence

- L1: Docs/SCHOOL FINDER PROJECT.docx — original problem, scope and AI concept.
- L2: Track 1 Government Education Data Rwanda — original source/access map.
- L3: Track 1 Rwanda Government Education Data REVISED 2026-09-12 — revised institutional-data and provenance model.
- L4: Track 2 Competitive Landscape Rwanda 2026-09-13 — competitor research and benchmark patterns.
- L5: Track 3 What People Look For When Choosing an Educational Institution 2026-09-13 — desk research and interview limitations.
- L6: Track 4 School Research Rwanda 2026-09-13 — school-profile and maintenance research.

### Competitors and official sources

S1 Rwanda Schools Directory. Public filters and a private-school example. https://rwandaschoolsdirectory.rw/ ; https://www.rwandaschoolsdirectory.rw/school/67ad8b311430100e3cb23cba

S2 Babyeyi. September evidence in L1/L4; https://babyeyi.rw/ returned a fetch error on 5 October. Current authenticated workflows and coverage were not verified.

S3 Doris. Rwanda international-school search with an AI adviser. https://find.doris.school/schools/rwanda

S4 UAPPLY. Public university comparison and partner application positioning. https://www.uapply.africa/applicants

S5 NESA IREME and public announcements. Authority for institutional verification; no third-party API access is established here. https://ireme.nesa.gov.rw/ ; https://www.nesa.gov.rw/announcements

### Technology sources

S6 Next.js PWA guide. https://nextjs.org/docs/app/guides/progressive-web-apps

S7 Next.js self-hosting guide. https://nextjs.org/docs/app/guides/self-hosting

S8 Expo web workflow. https://docs.expo.dev/workflow/web/

S9 Flutter web FAQ. https://docs.flutter.dev/platform-integration/web/faq

## 19 Technical references and next phase

S10 PostgreSQL full-text search. https://www.postgresql.org/docs/current/textsearch.html

S11 OpenAI structured outputs. https://developers.openai.com/api/docs/guides/structured-outputs

S12 OpenAI function calling. https://developers.openai.com/api/docs/guides/function-calling

S13 PostGIS distance filtering. https://postgis.net/docs/ST_DWithin.html

S14 Supabase region options. https://supabase.com/docs/guides/platform/regions

S15 OpenStreetMap tile usage policy. https://operations.osmfoundation.org/policies/tiles/

S16 Nominatim usage policy. https://operations.osmfoundation.org/policies/nominatim/

S17 Rwanda DPO personal-data sharing, transfer, storage and retention. https://dpo.gov.rw/dpp-law/sharing-transferstorage-and-retention-of-personal-data

S18 Rwanda DPO controller and processor registration. https://dpo.gov.rw/dpp-law/registration-of-a-data-controller-and-a-data-processor

S19 W3C WCAG 2.2. https://www.w3.org/TR/WCAG22/

### The next SDLC phase

Phase 2 will translate validated decisions into a software requirements specification. It should include prioritised user journeys; a field dictionary and evidence rules; programme-specific eligibility rules; API contracts; web/mobile interaction flows; AI tool schemas and evaluation cases; data-flow/retention decisions; measurable acceptance criteria; and a release backlog.

Before finalising those requirements, complete the planning gates in Section 17. The immediate next action is to recruit interview participants and obtain a small, authorised set of school fee and admission facts. The founder’s observed problem is the starting evidence; behaviour in those sessions determines which requirements earn priority.

### Document maintenance

This Word file and its Markdown companion are the consolidated Phase 1 baseline. Copies in Docs/Planning belong to the existing Scour project; the September documents remain the original research record. Update this baseline when evidence changes a decision, keeping assumptions and outcomes separate. Future SDLC tasks should begin by reading the project HANDOFF.md.
