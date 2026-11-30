# Scour · Find the right school

Scour helps families and learners in Rwanda find a school that fits their needs. The API takes requirements such as location, level, programme, day or boarding, and budget. It returns suitable options, explains the matches, and shows which school facts still need confirmation before a visit.

This checkout runs the Next.js API and Swagger documentation. Supabase provides PostgreSQL, Auth and Storage. The local demo uses fictional school records.

## Run from the project root

If local Supabase is already running and `web/.env.local` is configured:

```powershell
npm run dev
```

Open [http://127.0.0.1:3102](http://127.0.0.1:3102). The root opens [Swagger](http://127.0.0.1:3102/api-docs) with all public, account, school, teacher and staff endpoints searchable on one page.

### First-time setup

1. Install Node.js 24 and start Docker Desktop.
2. From this directory, run `npm run setup` and `npm run db:start`.
3. Copy `web/.env.example` to `web/.env.local`. In `web`, run `npx supabase status` and use the local URL and publishable key. Use the local secret only for optional server-side Storage/scanner operations that require it. Keep the synthetic environment and loopback app origin in the example.
4. Run `npm run dev` from the root.

## Find what you need

| Path or command | Purpose |
| --- | --- |
| `web/src/app/api/` | HTTP route handlers |
| `web/src/domain/` and `web/src/server/` | Matching rules, validation, data access and authorization |
| `web/supabase/` | Database migrations and synthetic seed records |
| `web/public/openapi/` | User and staff OpenAPI sources |
| `Docs/03-Design/Backend-Architecture/` | ERD, backend architecture, risks and monitoring (SPEPL401 slides 7 and 8) |
| `npm test` and `npm run test:db` | Unit and database checks |
| `npm run test:api` | HTTP checks against a running local synthetic API |
| `npm run test:docs` | Browser check for Swagger, with Playwright Chromium installed in `web` |
| `npm run build` and `npm start` | Optimized local build and server |

