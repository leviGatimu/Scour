# Scour UI and Pages: Plan, Route Inventory and Report

SDLC Phase 4 Development | Version 0.1 | 13 October 2026

Working document for `Scour_Claude_UI_and_Pages_Prompt.md`. Status values: **Implemented** (works; polish only), **Partial**, **Missing**, **Blocked** (external dependency). The Evidence column is filled in as checks actually run.

## Approach

Two options were compared:

- **Replace the page shells wholesale.** This would discard working, tested guest and operator journeys, and the Playwright selectors that cover them.
- **Keep the shells; add shared primitives and role-specific shells.** Public pages keep their layouts. New workspaces use one capability-based shell for school pages (`/school/[id]`) and one for staff (`/admin`).

The second option is chosen. The tokens in `globals.css` already match MASTER.md, so there is no competing token system.

Backend boundary: server pages read through the session-scoped Supabase client and the scoped RPCs. Client components send mutations through `/api/v1` handlers built on one action helper. That helper enforces same-origin, a verified user, the request budget, Zod validation and safe error mapping. RLS and security-definer checks remain the authority; hidden navigation is only for clarity.

Magic MCP: the connection timed out (13 Oct, two sessions). Components are hand-built on the existing primitives.

## Route inventory

| Route family | User / capability | Main action | Backend contract | Status at audit |
| --- | --- | --- | --- | --- |
| `/` | Guest | Sentence/preset search entry | interpret, search APIs | Implemented; add Jobs entry, account-aware nav |
| `/search` | Guest | Editable needs, results, cancel | /api/v1/search, interpret | Implemented |
| `/schools` | Guest | Browse/filter catalogue | catalogue_page | Implemented |
| `/schools/[slug]` | Guest | Profile, costs, contacts, compare | catalogue_offerings | Partial: add "Contact through Scour" and Careers |
| `/schools/[slug]/introduce` | Verified family | Consented introduction | referral_options, save_family_learner, create_referral | Missing |
| `/compare`, `/shortlist`, `/visit`, `/guides`, `/coverage`, `/for-schools`, `/report`, `/privacy`, `/settings` | Guest | Supporting tasks | existing | Implemented; copy and banner accuracy |
| `/sign-in` | Anyone | Sign in, return to intended task | /api/v1/auth | Partial: operator-only, fixed next |
| `/sign-up`, `/forgot-password`, `/reset-password`, `/auth/callback`, `/auth/error` | Anyone | Account lifecycle | Supabase Auth via /api/v1/auth | Missing |
| `/account` | Signed in | Role destinations | my_account | Missing |
| `/security` | Signed in (staff need it) | MFA step-up | Supabase MFA | Implemented; generalise return path |
| `/referrals`, `/referrals/[id]`, `/referrals/[id]/confirm` | Family | Track, correct, cancel, confirm | family_referrals, referral_detail, family actions | Missing |
| `/jobs`, `/jobs/[id]` | Guest | Discover vacancies | public_vacancies, public_vacancy | Missing |
| `/jobs/[id]/apply` | Teacher | Snapshot application | teacher_workspace, submit_application | Missing |
| `/teacher`, `/teacher/profile`, `/teacher/applications[/id]` | Teacher | Profile, CVs, applications | teacher RPCs, private documents | Missing |
| `/workspace` | Signed in | Claims and fact proposals | existing operator RPCs | Implemented; link to school shell |
| `/school/[id]` (+ `/referrals`, `/referrals/[rid]`, `/billing`, `/jobs`, `/jobs/new`, `/jobs/[jobId]`, `/jobs/[jobId]/applications`, `/applications/[appId]`) | Members by permission | Scoped school tasks | school_* RPCs | Missing |
| `/review`, `/review/evidence`, `/review/corrections`, `/imports` | Catalogue reviewer / member | Existing reviewed publication | existing | Implemented; integrate into staff shell |
| `/admin` (+ `/referral-reviews`, `/agreements`, `/commission`, `/vacancy-reviews`, `/access`) | Staff by role, aal2 | Reviews, terms, ledger, moderation | staff RPCs | Missing |

## Execution sequence

1. Shared foundation: primitives (fields, password field, select, dialog, timeline, status pill, table, empty state), action helper, safe return-path resolver, account-aware header, school and staff shells.
2. Authentication journey and `/account`.
3. Module APIs (referrals, commission, recruitment, permissions).
4. Family referral pages and school admissions pages.
5. Commission: staff terms/ledger and school billing.
6. Recruitment: public jobs, teacher, school hiring, moderation.
7. Staff shell integration (existing review/imports), access page.
8. Verification: unit, DB, build, Playwright journeys per module, role navigation test, screenshots at 360/768/1440 under `outputs/UI-Pages/`, axe checks, handoff/report.

## Verification strategy

Every Playwright journey runs against the built app and the local synthetic Supabase stack with fictional `@example.invalid` accounts. Staff roles and memberships are provisioned through a loopback-only helper, as the existing operator test does. Persistence is checked by reloading pages and revisiting detail pages. Hosted Supabase stays out of scope for writes (see HANDOFF).

## Report

To be completed at the end of the task: what works, the commands run, results, blocked items.
