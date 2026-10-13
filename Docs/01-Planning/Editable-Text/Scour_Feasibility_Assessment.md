# Scour Feasibility Assessment

SDLC Phase 1 Planning | Version 1.0 | 5 October 2026

Owner: Scour founder. Planning document in simple English.

## Can we build and operate it

A small Scour pilot appears practical to investigate with a founder-led team. A dependable national service is not yet proven feasible. The largest uncertainty is reliable school information and ongoing maintenance, not whether we can build a search screen.

### Technical approach

We propose a phone-friendly website first, with a separate mobile app later. A shared database keeps school information consistent. AI interprets requests and explains records, while normal code checks essential needs. A form-based search remains available if AI is unavailable or unhelpful.

| Approach | Benefit | Trade off |
| --- | --- | --- |
| Phone-friendly web app first | Direct links, no required download and one first release to test. | Native mobile features and app-store distribution follow later. |
| Web and native apps together | Dedicated phone experience from the start. | More development, testing and maintenance before demand is known. |

Choose the web-first approach unless interviews reveal a strong requirement it cannot meet. Proposed tools are Next.js, PostgreSQL/PostGIS and bounded AI search functions. Supabase, Vercel and OpenAI are candidate services, subject to cost, language tests and privacy suitability. These are recommendations, not installed or purchased systems.

### Data and daily operations

Start with 30–50 profiles from permitted public sources and school confirmations. Record sources, dates and applicable grades/programmes. Government integration is optional. Identify who handles corrections, verifies school representatives and checks changes before publication. Measure this workload before expanding.

### People and skills

The founder leads development and the pilot. Confirm actual experience and 15–25 available focused hours per week before estimating delivery. Seek education and language reviewers, testing help and a qualified privacy adviser. No team members or contracts are confirmed.

### Financial feasibility

The recommended ask is 15,000 USD, with 10,000 USD as the minimum pilot planning envelope for six months. Obtain local quotes and confirm founder living needs. Free public access still costs money to operate. Optional school tools, sponsorship and grants are possible funding routes; willingness to pay has not been tested.

## Privacy feasibility and decision conditions

### Personal information and hosting

Guest searches, account details, location, grades and support needs may involve personal information. A search without an account is not automatically anonymous. Use made up learner details for early tests. Avoid report-card uploads and detailed child records in the first public product.

The Rwanda DPO law pages require registration for an intended data controller or processor. Article 50 states that personal data is stored in Rwanda, with storage abroad permitted only through a valid registration certificate authorising it. Transfers abroad have separate conditions and contracts. This means a low-cost overseas vendor is not automatically an acceptable deployment choice. [F1–F2]

Document actual data flows, including logs, analytics, email, backups and AI requests. A qualified adviser must resolve applicable registration, consent, child-data, retention, storage and transfer requirements before real personal-data processing. This document is a planning assessment, not legal clearance.

### Checks before choosing providers

- Can the provider meet the approved storage and transfer arrangement?
- Can we restrict access, protect accounts and avoid logging sensitive requests?
- Can we recover a backup and handle deletion or correction requests?
- Can we measure total cost per useful search and enforce usage ceilings?
- Does the AI handle Kinyarwanda and English without inventing critical facts?

### Proceed revise or stop

Proceed to detailed requirements when the evidence supports demand, the pilot records are usable, the update workload is manageable and funding/privacy plans are workable. Revise coverage, interaction or provider choices when a problem is fixable. Stop an unsafe feature or pause expansion when the risk cannot be controlled with available resources.

### Sources and current status

F1 Rwanda DPO registration law: https://dpo.gov.rw/dpp-law/registration-of-a-data-controller-and-a-data-processor

F2 Rwanda DPO sharing, transfer, storage and retention: https://dpo.gov.rw/dpp-law/sharing-transferstorage-and-retention-of-personal-data

Sources checked 5 October 2026. Interviews, deployment clearance, vendor configuration, actual school access, secured funds and AI benchmarks remain open. The next action is a small permitted data sample and interviews, followed by the checks in the Risks and Validation Plan.
