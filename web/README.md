# Scour

School choice for Rwanda: guest discovery, explicit needs, evidence-aware costs and comparison; managed operator accounts and independently reviewed publication.

This is an English **synthetic local development application**, not a public release or an admissions service. The historical prototype remains unchanged in the linked project documents. Work in this writable application directory; the original OneDrive application was preserved.

## Run on Windows

Requires Node.js 24, npm, Docker Desktop for a fresh local Supabase stack, and installed Playwright Chromium for browser verification. Dependencies are pinned in package-lock.json. Never copy production credentials here.

```powershell
cd C:\Users\user\Downloads\scour\web
npm ci
npm run db:start
npm run db:reset
Copy-Item .env.example .env.local
npx supabase status
```

Set the local public/anon key from Supabase status in .env.local, keeping SCOUR_ENVIRONMENT=synthetic and SCOUR_APP_ORIGIN=http://127.0.0.1:3102. A service-role key is not needed by the application. Do not share the full status output. db:reset is destructive to the local development database; use it only for a disposable stack, never to update an existing database containing work to preserve.

```powershell
npm run dev
```

Open http://127.0.0.1:3102. For a production-mode local preview, run npm run build then npm start. Build uses vendored licensed fonts and needs no font CDN.

When the existing synthetic local stack is already running, preserve its records and apply only pending migrations with npm run db:migrate:local. This session used that path because Docker control was denied while the existing local database/Auth services were reachable. The script refuses non-loopback and non-synthetic environments.

## Verify

```powershell
npm run typecheck
npm run lint
npm test
npm run test:db
npm run build
npx playwright install chromium
npm run test:e2e
node scripts/rehearse-migrations.mjs
```

Browser tests use the built app and real local Supabase. Database tests exercise actual anon/authenticated roles and roll back their changes. The operator browser fixture creates fictional accounts, proves MFA and publication, restores the original programme through a compensating publication, and revokes fixture authority; immutable synthetic audit/publication history is retained. Operator traces/screenshots are disabled to protect credentials. Run against synthetic localhost only.

The rehearsal applies application migrations and fixtures in a new temporary PostgreSQL database using the actual cluster Auth helper definitions and a minimal Auth FK target. It removes only its own randomly named test database. It is **not** a full Supabase reset or backup recovery drill.

## Operator demonstration

Create a fictional account through /sign-in. A claim grants no authority. A separately assigned reviewer must enroll/verify an authenticator at /security, independently confirm the claim, then approve it at /review. Source evidence can be recorded at /review/evidence. Assigned authors draft and submit changes at /workspace; reviewers approve/return/reject them. Imports stage CSV changes to existing offerings and submit proposals, never directly publish.

Reviewer assignments are provisioned by a trusted database administrator, not browser metadata or a self-service endpoint. See docs/OPERATIONS.md for the controlled local provisioning command and release requirements. Never use real identity/learner documents or production accounts in this demonstration.

## API documentation

With the dev server running, open http://127.0.0.1:3102/api-docs for Swagger UI. The OpenAPI 3.1 sources live in public/openapi: user.yaml (guests, families, teachers and school members) and admin.yaml (Scour staff), chosen with the selector at the top of the page. Update the matching file whenever a route handler or its zod schema changes; `npm test` fails if a user-side route is undocumented. See docs/API_DOCS.md for the conventions and the live-testing walkthrough.

## Change the application

- src/app: pages and versioned route handlers.
- src/components: accessible Scour UI and operator journeys.
- src/domain: validated needs, exact money, deterministic matching and assistant boundary.
- src/server: server-only data access, managed sessions, request controls and logs.
- supabase/migrations: ordered integrity/permission/publication contracts.
- supabase/seed: synthetic-only seed; 62 institutions, 63 publicly visible offerings (one withdrawn institution's offering remains physically stored).
- tests: unit, actual database and browser tests.
- docs: architecture, verification, operations and release-readiness records.

No live AI provider, external analytics, SMTP delivery, government integration or public deployment is configured. The basic request reader is explicitly labelled keyword rules. Read docs/READINESS.md before a pilot or release. No commits or pushes were made.
