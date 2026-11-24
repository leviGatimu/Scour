# Scour Frontend Rebuild: Experience Plan, Completion Matrix and Report

SDLC Phase 4 Development | Version 1.0 | 14 October 2026

Executes `Scour_Claude_Frontend_Restart_Prompt.md` against `Docs/03-Design/Scour_Page_and_Journey_Map.md`. Supersedes `Scour_UI_Pages_Plan_and_Report.md` (13 October), whose "keep the shells" decision the founder has rejected.

## 1 Audit findings (before)

- 56 page route files plus `/auth/callback`. Every module page exists and is wired to its RPC or API (see matrix). The rebuild is a presentation and journey rebuild, not a feature build.
- Root layout renders the public marketing header and footer on every route, including school, staff and teacher workspaces.
- Primary nav: Ask Scour, Explore schools, Teaching jobs, Compare. The approved set is Find a school, Explore jobs, How Scour works.
- `AccountMenu` renders **Sign in** while the session is unresolved, then flips to **Account**. That is the flash the founder saw.
- `/account` is a four-section directory of every role. It has no next action and no memory of what the person came to do.
- Sign-up carries `next` into the confirmation email, but **resend confirmation** hard-codes `/account`. Intent is lost after a resend.
- No photography. The home page and cards use flat colour bands; the school profile has no imagery at all.
- The school profile shows two equal coral buttons (Contact through Scour, Contact the school), so the primary action is ambiguous.
- Tokens in `globals.css` already match MASTER.md. They are kept; a single token layer remains.
- Magic MCP (`@21st-dev/magic`) **failed to connect** on 14 October ("Not authenticated", API key missing or reset). Components are hand-built on the existing accessible primitives.

## 2 Shell decision

Two approaches were considered:

| | A: one sidebar shell for every private space | B: one shared app header, navigation adapted per space |
| --- | --- | --- |
| Family (2 destinations) | Near-empty sidebar | Compact tabs under the header |
| Teacher (3 destinations) | Sparse sidebar | Compact tabs |
| School (up to 8 destinations, scoped) | Fits | Sidebar plus school switcher |
| Staff (up to 10 queues) | Fits | Sidebar grouped by capability |
| Multi-role switching | Same | Same header and switcher everywhere |

**Chosen: B.** The header is identical in every private space (logo, space switcher, Explore schools, account menu), so a person moving between family, teacher and school work always knows where they are. Navigation density follows the number of tasks.

Implementation uses Next.js route groups, so no URL changes:

| Group | Shell | Routes |
| --- | --- | --- |
| `(public)` | Public header (Find a school, Explore jobs, How Scour works; For schools secondary; Saved and Account utilities) and full footer | `/`, `/schools`, `/schools/[slug]`, `/search`, `/compare`, `/shortlist`, `/guides`, `/visit`, `/jobs`, `/jobs/[id]`, `/for-schools`, `/coverage`, `/report`, `/privacy`, `/settings` |
| `(auth)` | Focused auth shell: logo, back link, single task card, small brand panel; no footer | `/sign-in`, `/login`, `/sign-up`, `/verify-email`, `/forgot-password`, `/reset-password`, `/auth/error` |
| `(app)` | App header plus space navigation; no marketing footer | Account: `/account`, `/security`. Family: `/referrals/**`, `/schools/[slug]/introduce`. Teacher: `/teacher/**`, `/jobs/[id]/apply`. School: `/workspace`, `/school/[id]/**`. Staff: `/admin/**`, `/review/**`, `/imports` |

The space switcher lists only spaces the server says the person has: Family and Teaching are always available to a signed-in person; each approved school membership; Staff only when `isStaff`. A switcher entry is navigation only; every page still calls `requireAccount` and its scoped RPC.

## 3 Journeys: before and after

**Sign-up and first use**

- Before: sign-up → `/account` directory of four role sections → user picks something.
- After: sign-up from a vacancy or school keeps `next` (already supported) **and** stores a local intent (`{path,label}`, no personal data) before submitting. After confirmation, including a resent link that lands on `/account`, the account home leads with "Continue: Apply for Mathematics teacher at …". Generic sign-up lands on `/account`, which offers one optional purpose choice: Find a school, Find a teaching job, Manage my school. The choice is remembered on this device as a navigation preference only.

**Family: school choice**

- Before: profile → two equal coral buttons → introduce form in the marketing shell → `/referrals` list.
- After: profile (photo header, sticky action card with **one** primary "Contact through Scour", with official contacts secondary) → introduce form in the family space, with the school context pinned → receipt with pass → `/referrals/[id]` detail with a progress timeline and the next actor named → confirm/dispute when requested.

**Teacher: application**

- Before: job detail → apply page → may bounce to profile with no route back.
- After: job detail → Apply → sign-in if needed (next kept) → apply page shows a readiness checklist computed from the actual required fields and documents; each missing item links to `/teacher/profile?next=/jobs/{id}/apply`, and the profile shows a "Return to your application" banner → receipt → applications → detail with snapshot and withdraw.

**School: setup and daily work**

- Before: For schools → sign in → `/account` → `/workspace` (claims) with no link to approved work.
- After: For schools → sign in (`next=/workspace`) → `/workspace` shows claim status as a stepper (submitted, under review, approved or returned, with reason). Approved one-school members going to `/account` see "Open {school}" as the next step; multi-school members choose in the switcher. `/school/[id]` is a task home listing actual counts from `school_referral_queue`, `school_vacancies` and `school_billing`, limited to the member's permissions.

**Staff: review**

- Before: `/admin` link cards; review and imports in the public shell.
- After: sign in → if aal1, the staff home shows a single "Verify with your authenticator" step before any queue → queues grouped by capability (Catalogue review, Referral review, Finance, Vacancy moderation, Access) with live counts → record detail with evidence beside the decision panel.

## 4 Visual specification

- **Type.** Nunito 900 for display and section headings, 800 for card titles. Manrope 400 to 700 body, 15 px base and 14 px in workspaces. Scale: public display clamp(36, 5vw, 60); page h1 clamp(28, 3.4vw, 40); workspace h1 24 to 28; section h2 20 to 26; overline 12 px caps teal.
- **Spacing.** 4/8 rhythm. Public sections 64 to 96 px vertical; workspace 24 px. Container 1240 px public, fluid with a 1440 px max in workspaces.
- **Surfaces.** Cream `#fff6e3` for heroes and auth; surface `#fffcf4` page; field `#fffef9` cards with a 1 px line; teal-deep footer and staff sidebar accents. Radius 16 cards, 12 controls, 24 feature blocks. Shadows are soft and used only for raised overlays (menus, dialogs, sticky action cards).
- **Imagery.** Ten vetted Unsplash photos (`web/public/images/stock`, credits in `CREDITS.md`) mapped by education level with a stable per-school variant (hash of the slug). Always labelled "Illustrative photo" on profiles; cards carry a small "Illustrative" tag. Ratio 3:2 on cards, 21:9 profile banner. Lazy loaded with explicit dimensions and a teal gradient fallback.
- **Components.** Button (primary coral, teal, secondary, quiet, danger), Field family, Dialog/Confirm, Drawer (mobile nav), Tabs (links with `aria-current`), Notice, StatusPill, Skeleton, RecordList (row links with meta and status), ScrollTable, Timeline, Stepper, Pagination, Upload (existing documents component), EmptyState with optional Skoo.
- **Motion.** 150 to 200 ms ease-out on menu, drawer and dialog open, and on status notice entry. No page-load animation, no fake delays. All motion disabled under `prefers-reduced-motion` (existing global rule).
- **Skoo.** Home search, account welcome and helpful empty states (no introductions, no applications, no results). Absent from finance, review decision panels and status outcomes.

## 5 Low-fidelity compositions

```
HOME (1440)                                   HOME (390)
[logo] Find a school  Explore jobs  How…  [For schools] [♡ Saved] [Account]
┌──────────────────────── cream hero 640px ─────────────────────┐   hero stacks:
│ H1 Find the right school for you.        ┌─photo collage──┐   │   H1, search,
│ sentence search [______________][Search] │ 2 photos + Skoo│   │   presets 1-col,
│ [Location][Budget][Level][Use these]     └────────────────┘   │   photo strip
│ ✓ free ✓ public & private ✓ no account     teal landscape ~~~ │
└────────────────────────────────────────────────────────────────┘
Schools to explore: 3 photo cards (3:2)  →  Levels: 5 photo tiles
How Scour works: 3 numbered steps (anchor #how-it-works)
Guidance: cost / location / learning (links to guides)
Teaching jobs: latest 3 vacancies, Explore jobs   |   For schools band (photo)
FAQ (details/summary ×5)  →  footer

SCHOOL PROFILE (1440)                          (390: banner, title, sticky bottom action bar)
breadcrumb / [21:9 illustrative banner + "Illustrative photo"]
Name · pills · area/level/mode                   [Save][Compare]
tabs: Overview | Offerings & requirements | Fees | Location & contact | Careers  (anchor sections)
┌ main column ───────────────────────┐ ┌ sticky action card ───────┐
│ section content                    │ │ cost headline              │
│                                    │ │ [Contact through Scour] ■  │
│                                    │ │ official contacts (quiet)  │
└────────────────────────────────────┘ └────────────────────────────┘

SIGN-UP / FIRST USE                           ACCOUNT HOME (A06)
┌ cream ─────────────────────────────┐        app header [space ▾]
│ ← Back   [card: Create your account]│        Welcome + one "Next step" card
│ context chip: "To apply for X"      │        (continue intent | open school | purpose choice)
└─────────────────────────────────────┘        Your spaces (only ones held) · Security summary

FAMILY HOME (/referrals)                      TEACHER APPLY (/jobs/[id]/apply)
tabs: Introductions | Saved schools           job summary strip
list rows: school · learner · status · next   readiness checklist ▸ fix links (return here)
empty: Skoo + "Find a school"                 CV select · answers · consent · [Send application]

SCHOOL HOME (/school/[id])                    STAFF REVIEW (/admin/referral-reviews/[id])
sidebar: Home Admissions Jobs Billing Profile  sidebar queues with counts
task cards with live counts                   ┌ evidence + statements ─┐┌ decision panel ┐
recent records list                           └────────────────────────┘└────────────────┘
```

## 6 Critique against the founder's complaints

| Complaint | Where the plan answers it | Remaining risk |
| --- | --- | --- |
| Generic account directory | A06 leads with one next step; spaces appear only if held; switcher in header | People with all roles still see several spaces, but as a switcher, not a directory |
| Confusing after-signup destination | `next` kept, plus a local intent fallback for resent links; purpose choice only without intent | Intent fallback is per device. A link opened on another device lands on the account home with the purpose choice. Documented |
| Disconnected pages | Three shells; the private header is identical across spaces; context strips on task pages; back-to-discovery always visible | None known |
| Poor imagery | Photo cards, profile banner, level tiles, home collage, all labelled illustrative | Ten photos repeat across about 60 fictional records; variants rotate by slug |
| Weak hierarchy | One primary action per screen; display type scale; sticky action card; workspace task headings | Verified by screenshot review |

## 7 Page completion matrix

States key: E empty/first use, P populated, V validation, F dependency failure, X forbidden or not found, S stale version, T expired session (redirect to sign-in with return path). Loading: private spaces deliberately have **no** streaming skeleton (see 8.4); navigation keeps the previous page until data arrives.

Evidence key: **E2E** = Playwright spec that drives the page (run 4, 71 passed); **AUD** = `layout-audit.spec.ts` at 360/768/1440 with overflow, page-error and axe checks (0 findings), screenshots in `outputs/UI-Pages/screenshots`; **SHOT** = rebuild screenshots in `outputs/UI-Pages/rebuild-2026-10-14/after`; **INSP** = code inspection only.

| ID | Route | Shell | Primary action | States | Evidence | Gaps / blockers |
| --- | --- | --- | --- | --- | --- | --- |
| P01 | `/` | public | Sentence search, presets | P, F | E2E guest-journey T-FR01, security-and-ux; AUD; SHOT | Featured schools and jobs hide when unavailable |
| P02 | `/schools` | public | Filter, open school | E, P, F | E2E T-FR05 (all 63 options, 24 per page); AUD | |
| P03 | `/search` | public | Describe needs, refine | E, P, V, F, S | E2E guest-journey (clarification, partial, no coverage, failure, stale response); AUD | |
| P04 | `/schools/[slug]` | public | Contact through Scour | P, X, F (careers) | E2E T-FR06, T-FR09, stale fees, axe; AUD; SHOT | Photos illustrative |
| P05 | `/compare` | public | Compare up to three | E, P, F | E2E T-FR01, T-FR07; AUD | Reached via the new comparison tray |
| P06 | `/shortlist` | public | Open or compare | E, P | E2E T-FR08 | Tab-scoped by contract |
| P07 | `/guides` | public | Start search | P | E2E tablet a11y | Content is general guidance |
| P08 | `/visit` | public | Print checklist | P | E2E tablet a11y | |
| P09 | `/jobs` | public | Filter, open vacancy | E, P, F | E2E recruitment; AUD | |
| P10 | `/jobs/[id]` | public | Apply | P, X, closed | E2E recruitment; AUD | |
| P11 | `/for-schools` | public | Claim your school | P | AUD | |
| P12 | `/coverage` | public | Browse a covered level/area | P, F | E2E phone overflow; AUD | |
| A01 | `/sign-in`, `/login` | auth | Sign in, resume | V, T, already signed in | E2E auth (off-site next ignored, alias, safe errors); AUD | |
| A02 | `/sign-up` | auth | Create account | V, confirmation required, closed | E2E helpers (every journey signs up here); AUD; SHOT | |
| A03 | `/verify-email` | auth | Resend link | V, sent | INSP | Resent links return to `/account` (auth route); intent shown there from device storage |
| A04 | `/forgot-password` | auth | Request link | V, sent | E2E auth; AUD | |
| A05 | `/reset-password` | auth | Save password | V, invalid link | E2E auth (Mailpit link, invalid state) | |
| A06 | `/account` | app/account | Next step | E (purpose choice), P, intent, F | E2E auth, navigation; AUD; SHOT | |
| A07 | `/security` | app/account | Set up / verify MFA | V, verified | E2E helpers.verifyMfa (every staff journey) | `/security?next=` not preserved through sign-in (allowlist) |
| A08 | `/settings` | public | Clear browser data | P, cleared | E2E T-FR08 | Also clears device intent/purpose |
| F01 | `/schools/[slug]/introduce` | app/family | Send introduction | V, unconfirmed email, no intake, receipt | E2E referrals; AUD | |
| F02 | `/referrals` | app/family | Open introduction | E, P, F | E2E referrals; AUD | |
| F03 | `/referrals/[id]` | app/family | Answer, pass, correct, cancel | P, X (404 for other families), S | E2E referrals | |
| F04 | `/referrals/[id]/confirm` | app/family | Confirm or dispute | P, nothing pending | E2E referrals | |
| T01 | `/teacher` | app/teacher | Next profile step | E, P | AUD | |
| T02 | `/teacher/profile` | app/teacher | Save profile, CV | E, V, return-to-application | E2E recruitment (unsafe upload); AUD | |
| T03 | `/jobs/[id]/apply` | app/teacher | Send application | no profile, already applied, closed, V | E2E recruitment; AUD | |
| T04 | `/teacher/applications` | app/teacher | Open application | E, P | E2E recruitment | |
| T05 | `/teacher/applications/[id]` | app/teacher | Withdraw, confirm hire | P, X, S, vacancy changed | E2E recruitment | |
| S01 | `/workspace?tab=claims` | app/school | Submit claim | E, pending, returned, V | E2E operator-journey; AUD; SHOT | |
| S02 | `/school/[id]` | app/school | Open task | P, F per card, X | E2E navigation; AUD; SHOT | |
| S03/S04 | `/workspace?tab=changes` | app/school | Save draft, submit | needs assignment, V, S | E2E operator-journey | Profile and fees share one proposal form (existing contract) |
| S05 | `/workspace?tab=history` | app/school | Continue draft | E, P | INSP; SHOT | |
| S06 | `/school/[id]/referrals` | app/school | Acknowledge, pass lookup | E, P, X | E2E referrals; AUD | |
| S07 | `/school/[id]/referrals/[rid]` | app/school | Record progress, report outcome | P, X, S | E2E referrals | |
| S08 | `/school/[id]/billing` | app/school | Open invoice | E, P, F, X | AUD | |
| S09 | `/school/[id]/billing/[invoiceId]` | app/school | Dispute | P, X | E2E commission | |
| S10 | `/school/[id]/jobs` | app/school | New vacancy | E, P, X | AUD | |
| S11 | `/school/[id]/jobs/new` | app/school | Submit for moderation | V, X | E2E recruitment; AUD | |
| S12 | `/school/[id]/jobs/[jobId]` | app/school | Edit, close | P, closed, X | E2E recruitment | |
| S13 | `/school/[id]/jobs/[jobId]/applications` | app/school | Open applicant | E, P, X | INSP | |
| S14 | `/school/[id]/applications/[appId]` | app/school | Transition, note, open CV | P, X, S | E2E recruitment | |
| D01 | `/admin` | app/staff | Open queue | MFA required, P, F per card, X | E2E navigation; AUD; SHOT | |
| D02 | `/review` | app/staff | Decide claim/proposal | E, P, MFA | E2E operator-journey | |
| D03 | `/review/evidence` | app/staff | Record evidence | V | E2E operator-journey | |
| D04 | `/review/corrections` | app/staff | Triage | P (XSS-safe) | E2E operator-journey | |
| D05 | `/imports` | app/school (members and reviewers) | Stage, submit | E, P | INSP | Moved to school-access space: the RPC serves members and reviewers |
| D06 | `/admin/referral-reviews` | app/staff | Open case | E, P, MFA | INSP; SHOT | |
| D07 | `/admin/referral-reviews/[id]` | app/staff | Decide | P, X | E2E referrals (review step) | |
| D08 | `/admin/agreements` | app/staff | Draft, activate | P, MFA | AUD | |
| D09 | `/admin/commission?tab=` | app/staff | Approve, invoice, receipts | E, P, F, MFA | E2E commission; AUD; SHOT | |
| D10 | `/admin/commission/invoices/[id]` | app/staff | Allocate, resolve dispute | P, X | E2E commission | |
| D11 | `/admin/vacancy-reviews` | app/staff | Publish/return | E, P, MFA | E2E recruitment; AUD | |
| D12 | `/admin/access` | app/staff | Permissions, revoke | P, MFA | SHOT | No e2e journey |
| H01 | `/report` | public | Submit correction | V, receipt, no school chosen | E2E tablet a11y; operator-journey (API) | |
| H02 | `/privacy` | public | Read | P | INSP | Draft wording, not a legal notice |

System states: `/auth/error` (E2E auth), 404 and private not-found (E2E navigation, referrals), error boundary (INSP), forbidden (E2E navigation), MFA required (E2E navigation), unsafe upload (E2E recruitment), stale version (E2E recruitment, referrals), closed vacancy (INSP + AUD).

## 8 Report

### 8.1 Outcome

The frontend is rebuilt on three shells and one component system. All 56 page files were moved into route groups without URL changes, and every one was recomposed. Backend contracts, RPCs, API routes, migrations, environment files and database data were not changed.

### 8.2 Commands run and results (14 October 2026, local synthetic stack)

| Command (in `web/`) | Result |
| --- | --- |
| `npx eslint src tests` | Pass, 0 problems |
| `npx tsc --noEmit` (and `npm run typecheck`) | Pass |
| `npm test` (Vitest unit) | 142 passed |
| `npm run build` | Pass, all routes |
| `npx playwright test` (desktop + phone) | Run 4: **71 passed, 0 failed, 13 skipped** (desktop-only fixture suites on phone, and the opt-in audit) |
| `SCOUR_LAYOUT_AUDIT=1 npx playwright test layout-audit --project=desktop` | 1 passed, **0 findings** across 26 pages × 360/768/1440 |

Runs 1 to 3 failed on deliberate copy and navigation changes and on four real defects, all fixed (8.4). `npm run test:db` was not run: no database code changed.

### 8.3 Tests changed (deliberate design changes, not weakened assertions)

- Contact button renamed "School's own contact details" (two actions were both called "Contact").
- Settings clear button and status text.
- `/account` shows "Your account" with an account menu button and, for a new account, the purpose choice instead of the old directory.
- Comparison is opened from the new comparison tray (Compare left primary navigation per the map).
- Catalogue pagination is 24 per page; the test now walks every page and asserts all 63 options appear exactly once.
- Commission ledger tasks are `?tab=` views; the test navigates to the receipts tab.

### 8.4 Defects found and fixed during verification

1. **404 became 200.** `loading.tsx` streaming committed a 200 status before `notFound()`, so a stranger's introduction page returned 200 (still not-found content). All private loading boundaries were removed.
2. **Hash tabs reverted by `router.refresh()`.** Next restores its own canonical URL after a server action, discarding hash changes made outside the router. The ledger now uses router-owned `?tab=` views.
3. **Page-wide overflow from screen-reader text.** `sr-only` spans in tables escaped their scroll container. Every horizontal scroll container is now `relative`, and single-column grids default to `minmax(0, 1fr)`.
4. **Header overflow at 360 and 768 px.** The desktop navigation now starts at 1024 px, and the wordmark hides below 400 px.
5. Axe `definition-list` violation on the profile, and the phone cost bar missing its "Cost and contact" landmark.

### 8.5 Known limitations and external blockers

- **Magic MCP** (`@21st-dev/magic`) failed to connect (API key missing or reset); components are hand-built on the existing primitives.
- **Resend confirmation** returns to `/account` (auth route, not changed). Task continuity relies on the device-local intent; on another device the person sees the purpose choice.
- **`/security?next=`** is not carried through sign-in because the safe return-path allowlist is unchanged.
- **Photography**: ten Unsplash photos, illustrative and labelled, repeat across records. Real school photography needs a data field and rights process (out of scope).
- **No e2e journey** for D05 imports, D06 queue list, D12 access, S05 history or S13 applicant list; they have screenshot or inspection evidence only.
- **Hosted environment**: unchanged and not exercised; the leaked server secret still needs rotation by the founder (pre-existing).
- Accessibility evidence is automated axe plus keyboard checks in existing specs; this is not a full WCAG conformance audit.

### 8.6 How to run

```
# Docker Desktop running; local Supabase containers start with it (synthetic data, never reset)
cd web
npm run dev                 # http://127.0.0.1:3102
# browser tests need the dev server stopped:
npm run build && npx playwright test
SCOUR_LAYOUT_AUDIT=1 npx playwright test layout-audit --project=desktop
```

