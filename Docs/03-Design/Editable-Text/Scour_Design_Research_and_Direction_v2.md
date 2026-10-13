# Scour Design Research and Direction

SDLC Phase 3 Design | Version 0.3 design revision | 6 October 2026

Owner: Scour founder. Application experience design in simple English.

## What changed and why

The founder rejected the first mockup because its scope and visual quality did not represent the intended large application. This revision treats the public catalogue, individual school experience and operator workspaces as a connected product. It improves scope and information architecture before decoration. The 6 October revision records the founder-approved D website direction, the mascot name Skoo and the implemented home/search/whole-application redesign. The earlier rejected preview and palette remain historical context.

### Reference research method

Read primary product pages and current help documentation for school-choice workflows, then apply lessons to Rwanda-specific constraints. Visible features are evidence of product patterns, not proof of competitor adoption, complete coverage or data accuracy. Do not claim Scour is first to offer AI or private school coverage.

### Doris

Doris exposes discovery, saved schools, comparison, a dedicated AI entry and parent guides. Its own product page describes side-by-side fees/curriculum/class-size comparisons and a location search. Lesson: families need a connected research journey and an assistant embedded in useful factual discovery. Scour keeps matching neutral and does not borrow unsupported rankings or identity.

Source: https://go.doris.school/ — accessed 5 October 2026.

### GreatSchools

Its help documentation connects dedicated institution profiles to saved options and table comparison, with overview and academic modules. Lesson: profiles deserve their own substantial page and the shortlist/compare journey should survive navigation. Scour will not transplant US school ratings or entry criteria to Rwanda.

Sources: https://greatschools.zendesk.com/hc/en-us/articles/14018663136923-How-to-compare-schools and https://greatschools.zendesk.com/hc/en-us/articles/54750764863515-Your-guide-to-GreatSchools-profiles — accessed 5 October 2026.

### Design interpretation

These are our design inferences from visible workflows. They are not completed Rwanda usability interviews. The founder’s observation remains the starting problem: discover the right school before fees, travel or learning mismatch forces a transfer.

## Skills and deliberate choices

### Installed skills

UI/UX Pro Max from nextlevelbuilder/ui-ux-pro-max-skill and Frontend Design from anthropics/skills were installed through the skill installer and read. The skills.sh listing and source repositories were checked before use. The first provides searchable UX/design recommendations; the second drives deliberate visual direction and self-critique.

Sources: https://www.skills.sh/nextlevelbuilder/ui-ux-pro-max-skill/ui-ux-pro-max and https://www.skills.sh/anthropics/skills/frontend-design — accessed 5 October 2026.

### Recommendations evaluated

The initial “education school discovery platform” query suggested playful children’s learning typography and clay styling. We rejected that fit: Scour serves families, students and professional operators making important decisions. A narrower “trusted comparison directory” query returned a useful search-led directory structure and clean flat style. The initial v2 design used cobalt/navy and Manrope. The later founder-approved D website reference supersedes that palette: cream, teal, coral, Nunito headings and Manrope body text. Automated palette suggestions remain advisory; the accepted reference and readable interaction states govern current design.

### UX guidance applied

- Dedicated deep links and predictable browser back.
- Consistent navigation, meaningful SVG icons and visible control labels.
- Minimum touch areas, accessible states and no hidden essential information.
- Different compositions for discovery, rich profiles, conversation, comparison and operations.
- Loading/error/empty/partial states and clear action vocabulary.

### Two implementation choices

A single modal-heavy HTML screen is fast but hides product architecture and weakens deep links. Separate route files with shared assets give a more realistic application journey and consistent facts. This iteration chooses the second. Production can later implement the same information architecture using the agreed framework and shared API.

### Component source

Magic tools were not available in the session. The prototype uses directly authored reusable styles, forms, tables and SVG icons. No claim is made that an unavailable component server was used.

## Visual assets scope and honest presentation

### Stock imagery

The prototype uses remote illustrative stock education images, not photographs of the fictional named institutions. This avoids fabricating school assets or implying a real partnership. Production needs permitted actual school photography with accurate captions and appropriate handling where people are pictured.

- Campus stock reference: https://unsplash.com/s/photos/school-building
- Classroom, mouad bouallayel: https://unsplash.com/photos/a-row-of-desks-and-chairs-in-a-room-Y4pvI2pFkTY
- Classroom learning, Doug Linstedt: https://unsplash.com/photos/children-sitting-on-chairs-inside-classroom-jEEYZsaxbH4
- Empty classroom, Nguyen Phan Nam Anh: https://unsplash.com/es/fotos/un-aula-vacia-con-pupitres-y-ventanas-fKAUB1uYFcc

### Network and storage

Photos load from images.unsplash.com; Nunito and Manrope load from Google Fonts with resilient sans-serif fallbacks. These are external requests. The HTML does not submit school/learner forms to a backend. The demo search sentence appears in the URL query and browser history, so use fictional requests. Production must keep personal text out of shareable URLs and document processing, retention and redaction before real use. Fictional choices, proposals and reports persist in browser-tab session storage so the multi-page workflows work; reset clears them.

### Production scope decisions

The design models all education journeys and distinct user roles. The first real launch still needs an evidence-based release area/journey, permitted facts, reviewed languages and an approved processing/provider arrangement. Temporary guest shortlist and visit tools are design proposals; permanent family accounts/notifications remain Later. No fee payment, automatic admission or school ERP was added.

### What a professional review still needs

School/parent task trials, level-specific questions, accessible language, actual campus/period switching, claim evidence policy, review staffing and tested privacy/security/operational configuration. We must revise any screen that leads a family to mistake unknown facts for a guarantee.

## Current design decisions and evidence

### Why this direction was selected

The founder preferred the D brand application website: a warm search-led entry with cream space, teal landscape, coral action and an expressive guide. The current design adopts that direction across the application, rather than recoloring the homepage alone. Discovery, school profiles, choice tools, guidance and scoped workspaces retain different compositions suited to their tasks.

Retaining the existing HTML routes and behavior behind shared brand-design.css/js was chosen over rebuilding the prototype in a new framework. This made the full revision reviewable while preserving matching, cost periods, clarification and publication behavior. These layers are prototype organization; production should use maintainable components against the approved shared API.

### Workflows now demonstrated

- A sentence, home preset or education-level link opens an editable /search/ request. Category presets provide starting wording, not fixed search constraints.
- Search shows named progress, cancellation, clarification and explicit partial-evaluation consent before explained results. Editing invalidates older work; keyboard submission and browser back are supported.
- Guided needs groups fields into three sections and opens a review dialog before discovery.
- Individual school identity appears before photos; linked tabs and a contact/visit panel support detailed investigation.
- Contextual rails connect choice/guidance tasks. School and reviewer workspaces retain separate navigation, simulated-role disclosures and draft-to-review-to-publication distinctions.

### Skoo and character continuity

Skoo is the founder-approved name for D. His neutral cream loop silhouette, tuft, unequal eyes, navy pupils, coral eyelid and pointing arm define continuity. Imagegen produced two sheets containing 24 labeled still emotions/reactions. They are available references, not live animation or individually cleaned production sprites. The current prototype uses the neutral SVG. Motion and expression switching must later be tested for comprehension and reduced-motion handling.

### What the evidence supports

The founder accepted the visual direction. Three browser suites passed 449 checks; the redesign suite covered 76 routes at phone and desktop widths. Twenty-four screenshots capture 12 page examples, with representative screenshots reviewed. This supports connected prototype behavior and responsive layout; it does not prove adoption, conversion, learning outcomes, live model quality, accessibility certification or completed local user research.

### Next validation

Observe parents/students and school operators completing the actual journeys, including unclear budgets, unknown fees, no coverage, partial evaluation, returning from a school profile and phone comparison. Test reviewed local language, slower connectivity and assistive technology. Record task completion and mistaken assumptions before production design is frozen. Development remains on hold.
