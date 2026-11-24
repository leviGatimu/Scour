# Scour UI and Account Experience Repair Prompt

Work in C:\Users\user\Downloads\scour, inside the existing web app. This request supersedes backend work in earlier prompts for this task. Improve presentation and frontend interactions only. Do not change databases, migrations, RPCs, API contracts, server business rules, authentication permissions, environment files or Supabase configuration. Preserve existing functionality and uncommitted work.

Priority correction from the founder: the account experience and application flow feel wrong even where pages look acceptable. Repair the frontend product journeys first; homepage imagery, height and visual polish come second. This supersedes the earlier homepage-first implementation order. The pages must behave as connected tasks with meaningful state, not a directory of unrelated forms.

The current homepage has a good brand foundation but feels too compact. School cards use short decorative strips instead of convincing imagery, the hero needs more presence, and navigation reflects internal features rather than people's goals. Refine the actual interface, not just its colours.

Read the current homepage, header/navigation, OfferingCard, school profile and global styles, plus the approved design system. Use UI/UX Pro Max and frontend-design guidance if available. Source suitable components through Magic MCP first when available; if it has no suitable result, continue using accessible existing components. Keep Scour's approved cream, teal, coral, navy, Nunito, Manrope, D logo and Skoo identity.

## First repair the account journeys

Walk through the actual app as a new family user, a teacher applicant, pending school claimant, approved school member and authorised staff user. Inspect sign-up, email-confirmation, safe return paths, AccountMenu, /account, role layouts and current empty/error states. Record where the user loses their task, sees irrelevant options, repeats information, gets sent to a generic account directory or encounters contradictory session state. Show a brief before/after flow plan before changing the interface.

The current account page lists family, teacher and school destinations together. Replace its default directory presentation with a clear relevant home and next action. If someone registered while applying for a job or contacting a school, preserve that intent and return them to that task after the required existing confirmation/access steps. Do not restart the journey or make them search for the same vacancy/school again.

For a new user without a pending task, offer a short optional purpose choice: Find a school, Find a teaching job, or Manage my school. This is navigation intent, not an authority grant or a compulsory global role. People can use multiple parts of Scour. Teachers continue through the existing private profile/application flow; school staff continue through the existing claim/approval flow. Never offer Become an admin or let choosing School bypass approval. Keep purpose preferences as minimal frontend state where appropriate; do not add schema fields.

Design these connected paths:

- Family: school discovery/profile → permitted introduction action → sign-in/signup only when needed → consented enquiry → receipt and next action → introduction progress. A newly created account with no introductions gets one useful discovery action, not an empty administrative dashboard.
- Teacher: job detail → Apply → authentication continuation → missing profile/CV steps using existing fields → application review → committed receipt → application progress. Explain what is needed now and return to the intended job after completing it. Avoid sending users among several pages without preserving context.
- School claimant: For schools → authentication → identify/claim school → pending review status. Show the next step clearly without showing approved dashboards before permission exists.
- Approved school member: choose an authorised school if necessary → scoped task home → only available profile/admissions/hiring/billing tools. Users managing one school should not repeatedly select it.
- Staff: verified capability and required MFA → relevant review/finance workspace. No public onboarding choice grants staff authority.

Treat authentication checking, signed out, signed in, email unconfirmed, school claim pending, approved access, session expired and access denied as distinct UI states. The current header defaults to Sign in before the session request finishes; use a stable neutral pending state rather than flashing contradictory controls. Do not render a failed session fetch as proof of logout or reuse a previous user's private state. Preserve existing session validation and permission checks.

Separate the public site shell from authenticated task shells. Keep discovery navigation on public pages; workspaces need a compact app header, active sidebar/mobile drawer, clear school/task context, account menu and a deliberate Back to discovery action. Do not wrap every private screen in the entire public marketing header and footer. Use existing route layouts/groups without breaking URLs or duplicating backend logic.

Use plain product language. Replace repetitive permission/implementation explanations at the top of every screen with relevant status and next action. Keep necessary privacy and pending-authority explanations at the point they matter. Show recent records and counts only where existing authorised data supports them; do not invent activity.

Make forms feel like a continuous task: logical sections, sensible initial values, clear primary action, inline validation, retained non-secret drafts, visible pending state and real confirmation. Step-based presentation may reorganise existing inputs but must preserve current payloads, validation and consent. A saved draft, submitted application and school-confirmed outcome must remain visibly distinct.

Improve frontend routing, presentation state and consumption of existing session/account data only. Do not modify server auth rules, validators, API/RPC contracts or database permissions to force an idealised flow. If the current backend cannot support an essential step, report the precise gap and continue the independent UI repairs. No mock session, fake save or bypass is an acceptable workaround.

Do not confuse app quality with animation. The experience should retain context, give timely feedback, show coherent navigation and survive refresh/back/errors. Motion can reinforce those behaviours once they work.

## Navigation

Use these primary labels:

- Find a school — the existing school discovery route.
- Explore jobs — the existing vacancy route. Keep this exact label; remove the duplicate Teaching jobs navigation item.
- How Scour works — a real homepage section anchor, usable from other pages too.

Keep For schools as a secondary link. Keep Saved as a compact utility with its existing count, and Sign in or Account as the clear account action. The logo links home. Remove Ask Scour and Compare from primary navigation. Sentence search stays central in the hero; Compare stays on school cards and in the selection flow. Preserve their existing routes and behaviour.

Increase header breathing room, align the logo and links, and make the active state clear. Aim for a roughly 80–88px desktop header if the composition supports it. Keep the demonstration notice readable and unobtrusive. Mobile gets a proper accessible menu, not a compressed row of desktop labels.

## Hero

Give the hero a stronger, taller composition: roughly 600–700px on a wide desktop, adapting to content and viewport rather than using a fixed height everywhere. Keep the heading Find the right school for you and a short supporting sentence.

Make the search field the visual centre, with an obvious Search action. Keep location, budget and school-level presets grouped underneath with their existing state and submission behaviour. Use larger typography, deliberate vertical spacing and sufficient width. Keep the search reachable in the first viewport on typical desktop/laptop screens.

Refine the layered teal landscape and position Skoo deliberately near the lower edge. Do not stretch the mascot or let artwork cover controls. A responsive school-photo collage may add richness if it does not compete with search. On phones, content determines height; stack controls cleanly without huge blank spaces or clipping.

## School images and cards

Replace the repeated decorative gradient strips with substantial image areas, approximately 16:10 or 3:2. Use existing suitable local photos or properly licensed school/campus/classroom imagery stored under web/public/images. Choose varied, coherent images rather than repeating one photo everywhere. Do not leave the cards image-free.

Use next/image or the existing image conventions with explicit dimensions, useful crops and responsive sizes. Load below-fold photos lazily and avoid layout shifts. Use a polished fallback on image failure.

For fictional demo schools, generic photos are illustrative, not verified campus photos. State that clearly in the appropriate caption/context. Select images through a frontend-only mapping using existing school identifiers; do not add database fields or alter the school data contract.

Improve school cards with prominent names, clear location/type/level, applicable fee information and aligned actions. Preserve unknown/stale fees and currency/period labels. Save, Compare and View school must continue to work. Carry the imagery treatment into existing school detail pages where appropriate.

## A fuller homepage

Create a longer, purposeful page in this order:

1. Taller search hero.
2. Schools to explore: up to six existing school records in an attractive photo-led grid, with View all schools. Reuse available records; do not change fetching or fabricate new ones to fill the grid.
3. Browse by education level: nursery, primary, secondary, TVET and university with existing supported destinations.
4. How Scour works: describe your needs, explore and compare, then contact the school. Make the sequence visually clear with small purposeful illustrations.
5. What to consider: a more editorial image-and-text section covering costs, location and learning needs, linked to existing guidance. Avoid another identical row of cards.
6. Teaching opportunities: an attractive photographic section with an Explore jobs action. Avoid fabricated vacancy counts or salary promises.
7. For schools: a concise section explaining the existing profile and hiring tools, with a clear destination.
8. A short FAQ accordion answering free use, public/private coverage, uncertain fees and contacting schools accurately.
9. A polished footer with distinct school-choice, jobs, school-tools and help groups.

Use varied compositions, meaningful imagery and comfortable section spacing. Do not make the page longer through empty min-height containers, repeated search banners or filler copy. Aim for a complete product homepage, not an endless promotional page. Use only functionality and claims the app currently supports.

## Shared polish and interactions

Apply the refined typography, spacing, buttons, image treatment and navigation consistently to existing discovery, school detail, jobs, login and workspace pages. Keep workspace layouts efficient; do not turn admin screens into large marketing heroes.

Add subtle hover, focus, menu, accordion and result transitions where they explain an action. No compulsory fake search delays, floating decorations everywhere or animation libraries added without need. Respect reduced motion.

Use visible labels, readable contrast, keyboard-accessible menus/accordions and comfortable touch targets. Preserve existing loading, empty, error and disabled states. Every UI control introduced must work through existing behaviour; do not create placeholder links or fake success states. If a required destination is missing, use an existing suitable destination and report the limitation rather than implementing new backend scope.

## Working process and verification

First audit and repair the account/role journeys above. Then refine shared shells and frontend states. Only then complete homepage navigation, imagery and visual polish. Preserve business calculations, matching, permissions and API contracts. Use the current repository scripts and package versions.

Exercise signup/sign-in continuation from a job and a school introduction; a new account without records; email-unconfirmed handling; pending school claim; approved multi-school navigation; staff/MFA access; logout and session expiry. Test refresh, browser back, preserved context, validation failures and server errors. Use the existing isolated synthetic test environment; do not send real confirmation/recovery mail or change fixtures/schema to bypass permissions. Record observed failures and fix in-scope frontend causes.

Review screenshots at 360/390, 768 and 1440px. Check account first-use flow, signed-in navigation, private/public shell separation, hero balance, mobile menu, school photos/crops, page length, card alignment, section variety, footer and whole-page overflow. Test existing search/preset submission, navigation, school links, Save/Compare, job links and the new FAQ. Inspect console errors and keyboard/focus behaviour. Run lint, typecheck, build and relevant frontend regression checks; no database reset or backend test setup changes for this UI task.

Critique the screenshots and make one final refinement pass. Report the UI changes, checks actually run and any missing imagery/destination constraints. Update HANDOFF.md while preserving unfinished implementation notes. Do not claim the app is production-ready because its homepage looks better.
