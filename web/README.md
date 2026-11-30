# Scour API

Scour’s Next.js backend helps families find the right school by checking their needs against reviewed school facts in Supabase PostgreSQL.

Run `npm run dev` from the [project root](../README.md), then open [Swagger](http://127.0.0.1:3102/api-docs). The root URL also opens Swagger. Follow the root README for local Supabase setup and verification commands.

## Backend layout

- `src/app/api/` receives HTTP requests and returns JSON. `src/app/auth/callback/` consumes emailed Supabase links and returns the browser to Swagger.
- `src/domain/` defines contracts and school-matching rules. `src/server/` handles data access, authorization and backend services.
- `supabase/migrations/` defines the database schema and access rules. `supabase/seed/` holds fictional demonstration records.
- `public/openapi/` keeps the user and staff specs. Swagger combines them into a single searchable document.

Run `npm run docs:generate` in this directory after changing staff request schemas. The [API walkthrough](docs/API_DOCS.md) describes how to sign in and run representative requests using Swagger. Run `npm run db:migrate:local` to apply pending migrations to an existing synthetic database. The reset command wipes the local database.
