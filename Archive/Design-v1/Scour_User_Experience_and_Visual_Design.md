# Scour User Experience and Visual Design

SDLC Phase 3 Design | Version 0.1 draft | 5 October 2026

Owner: Scour founder. Production design draft in simple English.

## Purpose and screen map

The visual goal is a calm, useful choice tool: warm ivory backgrounds, deep green actions, generous space and clear factual school cards. Families should understand why an option fits and what still needs checking. Essential search, comparison and contact remain free. This document accompanies Scour_Design_Preview.html; its fictional English fixtures do not represent actual Rwanda coverage.

### Information architecture

| Area | Screens and purpose |
| --- | --- |
| Public | Search home; guided or AI needs; clarification; results; school/campus/offering details; compare; contact; report a fact; coverage/help. |
| Representative | Sign in; claim/request page; verification status; scoped school workspace; drafts; submit change; review feedback. |
| Reviewer/admin | Claim queue; critical change review; source/import staging; correction queue; audit history; access and service health. |

### Main public screen

Desktop: headline and free-access promise above a two-column workspace; needs form at the left and explained results at the right. Mobile: search form first, then results; one card per row on narrow phones. Keep entered needs after errors. A persistent comparison bar appears only after selection. Avoid a compulsory login or chat-only entrance.

### School cards and detail

Cards show institution type, exact offering/location, known compulsory total and period, a short fit reason and a view/compare action. Distinguish unknown costs from zero and real verification from school claims. Detail shows a cost breakdown, evidence dates, campus/offering choices, entry rules, unknown facts and a visit checklist. Contact is a next step, not an enrolment promise.

### Level-specific questions

Nursery/primary: year group, day arrangements, costs and family priorities. Secondary: grade/pathway, mode, curriculum and entry rules. TVET/university: programme, qualification, intake, cost period and entry criteria. Ask only supported questions with usable facts. A learner can describe needs without uploading a report card or identity document.

## Interaction rules and visual system

### Simple workflows

- Guided and conversational routes produce the same visible need summary. Mark essential needs separately from optional priorities.
- Conversation asks one useful clarification at a time. Confirm “per term” versus “per year” and education system before academic matching.
- Search results expose unknown and excluded groups with plain-language reasons. Do not show a misleading percentage fit or admission probability.
- Comparison allows two or three schools. The fourth selection explains the limit and preserves the current shortlist. Horizontal scrolling is labelled on phones.
- Critical school edits show draft, pending review, changes requested and published states; publication is a separate authorised action.

### Design tokens for the preview

| Token | Value and use |
| --- | --- |
| Colour | #163D35 text; #185C48 primary action; #F7F6EF background; #FFFFFF surface; #53675E secondary text; #D9DFD6 borders. |
| Typography | System sans-serif for readable offline rendering. Georgia italic for the headline emphasis only. Body 15px with 1.55 line height; mobile headline 38–40px. |
| Spacing | 8px base; 12/16/24px internal groups; 18px card gaps; fluid page gutters. Corners 10px controls, 18px cards. |
| Actions | Primary: find/contact/submit. Secondary: view/compare/retry. Visible focus, clear labels and disabled/loading states. |

### States and content

Loading names the current action and avoids duplicate submissions. Empty results preserve needs and suggest explicit next steps. Limited coverage differs from no match. Errors explain what happened and how to recover. Unknown/disputed/stale facts include text, not colour alone. Success is confirmed without claiming an unperformed call, application or saved report.

### Accessibility and language

Target Phase 2 WCAG 2.2 AA: semantic landmarks, labelled controls, visible focus, keyboard access, understandable error/status text, reduced motion and readable contrast. Modal comparison/detail must trap focus and return it to the trigger. Use reviewed Kinyarwanda and English strings, formatting and dates in production. This preview is English only; accessibility conformance still needs a full audit.

## Preview scope and usability validation

### What the HTML demonstrates

- Eight fictional secondary profiles, guided inputs, limited simulated text extraction, three result groups and a transparent provisional ordering.
- Cost breakdown, school detail, a three-school comparison limit, example contact feedback and an unsent correction report.
- Representative submission and administrator approve/request-changes states. Approval updates fictional cards in browser memory only.
- Responsive layouts, native modal focus handling, loading, invalid input, missing coverage and AI-error examples. Reload resets all changes.

### What it does not deliver

No live AI, authentication, backend, real contacts, maps, saved state, approved translations or native app. It is a visual interaction prototype, not the 50-school board dataset or production implementation. The school and administrator views are side by side for inspection; production separates their permissions. Illustrations and distances are invented.

### Usability study before finalising screens

Observe 5–8 varied parents/students and 3–5 school staff completing tasks without coaching: find an affordable option, recognise a missing fee, compare two schools, recover from no match, prepare a visit, and submit/correct a fee update. Include a narrow phone, keyboard use and a low-bandwidth setting. These are planned participant ranges, not completed interviews.

### Evidence to collect

- Task completion, time, wrong assumptions, unclear words and abandoned steps. Ask users to explain “needs confirmation” and the fee period in their own words.
- Record whether users mistake synthetic facts, eligibility or distance for a guarantee. Revise any design that encourages that mistake.
- Test reviewed Kinyarwanda content and local cost/grade terminology with qualified reviewers before releasing it.
- Retain changes and reasons in the design decision register; do not claim visual polish proves adoption or school-fit accuracy.

### Screen handoff

Use this preview as a starting design specification. The next iteration adds validated level-specific flows, claim verification, source-level details and independent administrator screens. Build shared reusable form, card, table, status and dialog components in development; do not port simulated text parsing into production.
