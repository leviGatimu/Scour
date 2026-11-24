# HANDOFF

## Current Task
Execute Docs/04-Development/Scour_Claude_Development_Prompt.md v2.0: develop FR17–FR32 (referrals, commission administration, teacher recruitment) on top of the existing web/ app, plus hosted Supabase report, acceptance evidence and readiness docs. Root is C:\Users\user\Downloads\scour.

## Status
In progress, paused at a usage limit. The database layer for all three modules is done and verified locally. The API routes, UI pages, browser tests and documentation updates have not started.

## Progress
- [x] Phase 0 audit and plan: Docs/04-Development/Scour_Development_Plan.md v0.2, §0 (decisions D10–D18, milestones M12–M16, contradictions).
- [x] Branch codex/full-development (uncommitted; main already pushed to GitHub on founder request).
- [x] Local Supabase restarted with Storage; data preserved (Docker volume supabase_db_scour).
- [x] Config: publishable key preferred, optional server-only SUPABASE_SECRET_KEY, SCOUR_NOTIFICATION_DELIVERY=disabled, SCOUR_DOCUMENT_SCANNER (none|synthetic-test, test scanner refused in production). .env.example updated; web/.env.local has local keys; hosted public config in ignored web/.env.hosted.local.
- [x] Migrations 20261013090000_scoped_permissions, 091000_referrals, 092000_commission, 093000_recruitment (applied locally); seed/synthetic-modules.sql (2 fictional agreements, 4 vacancies) added to config.toml sql_paths and loaded locally.
- [x] Verified: typecheck, 128 unit, 93 DB tests (tests/db/referrals|commission|recruitment.test.ts + module-helpers.ts), fresh rehearsal of all 13 migrations + both seeds (scripts/rehearse-migrations.mjs) passed. database.types.ts regenerated.
- [ ] API routes under src/app/api/v1 for the three modules.
- [ ] UI pages: jobs, school introduce form, /referrals, /teacher/*, /school/[id]/*, /admin/*, account hub, nav, Careers on school profile.
- [ ] Playwright journeys per module; lint/build/e2e regression run.
- [ ] Hosted Supabase report; acceptance evidence (Docs/05-Testing); README/ARCHITECTURE/OPERATIONS/readiness updates; phase indexes.

## Working Notes
Design: all private module tables have RLS on with no direct grants; every read/write goes through security-definer RPCs that check live scope (school_memberships.permissions ⊆ profile/admissions/hiring/billing; scour_private.staff_roles referral_reviewer/finance/vacancy_moderator with aal2; staff who belong to the school are refused). Key RPCs: create_referral, acknowledge_referral, record_referral_progress, report_enrolment, submit_family_statement, record_assisted_statement, review_attribution/review_enrolment, sweep_referral_deadlines, lookup_referral_pass, referral_detail/family_referrals/school_referral_queue/referral_review_queue, save_agreement_draft/activate_agreement_version/agreement_admin_list, referral_options (public); approve_commission, adjust/void_commission, issue_commission_invoice, record/verify_payment_receipt, allocate_receipt, credit_invoice, dispute_invoice/resolve_invoice_dispute, school_billing, commission_ledger; save_teacher_profile, add/remove_teacher_qualification, register_private_document, record_document_scan (service_role only), remove_private_document, teacher_workspace, submit_application, withdraw_application, confirm_hire, teacher_applications_list/detail, save_vacancy_draft, moderate_vacancy_version, close_vacancy, transition_application, add_application_note, school_vacancies, vacancy_applications, school_application_detail, authorize_document_access (returns null on denial so the audit persists), public_vacancies/public_vacancy, vacancy_moderation_queue, my_account, set_membership_permissions. consume_request_budget now accepts referral/application/upload/pass_lookup.
Consent versions: referral-sharing-2026-10-13, application-sharing-2026-10-13. Intake = offering_periods row. Private bucket private-documents (2 MiB, pdf/docx); upload by owner under the session into the registered pending path; server signs 60 s links with the secret key only after authorize_document_access succeeds.
Next step: add src/server/api/action.ts (route helper: same-origin, requireActor, budget, zod, RPC error mapping — RAISE messages are curated, but hide raw constraint-violation messages). Then the routes, then the UI (follow existing operator component style; Magic MCP timed out). Server pages can read via sessionDb RPCs; client components mutate via /api/v1.
Test caveat: concurrency tests commit synthetic rows on icyizere-academy and clean up by ending agreements/revoking memberships. Earlier residue was cleaned. Never let committed fixtures touch amahoro/umucyo (rolled-back test schools) or horizon/ikirezi (seeded demo agreements).
Hosted: Auth reachable (email only, confirmations on); no Scour tables; no DB password or management token, so migrations are blocked. No fixtures or test users there. The leaked server secret still needs rotation by the founder.
Git: the docs changes after the main push came from the founder's session (preserve them). Nothing is committed on this branch.

## Recently Completed
- 13 October 2026: Database layer for referrals, commission and recruitment with 93 passing DB tests and a fresh-migration rehearsal.
- 13 October 2026: Pushed the full workspace to GitHub main (new root .gitignore; secret scan clean).
- 13 October 2026: Corrected the Claude development prompt and handoff to use Downloads/scour as the authoritative project root.
- 13 October 2026: Prepared full Claude development prompt v2.0 with fifteen phases and safe Scour Supabase configuration.
- 13 October 2026: Updated referral/recruitment documents and developer prompt; six Word/source pairs and 30 pages verified.
