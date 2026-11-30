# Backend architecture, ERD, risks and monitoring (SPEPL401)

Lane owners: Malvyn and Kheilla. Built from the code on `main` (Next.js API + PostgreSQL on Supabase). The lecturer approved Next.js in place of Express.js.

| File | What it is |
| --- | --- |
| `Scour_Slides_7_8_Risks_and_Architecture.pptx` | Slide 7 Risks and Monitoring and slide 8 System Architecture, with speaker notes. Give these two to the team leader. |
| `Scour_Backend_Architecture_and_Risks.docx` | The full write-up: ERD, structure, status codes, environments, risk register, likely questions. |
| `Scour_ERD_and_Architecture.drawio` | Editable diagrams. Tabs: ERD, API structure, environments. Open at app.diagrams.net. |
| `images/` | PNG copies of the three diagrams. |

## Key facts to remember

- 54 tables (46 public + 8 private) from 15 migrations in `web/supabase/migrations/`. The ERD shows the 14 core tables.
- 41 route files, 48 handlers in `web/src/app/api/v1/`. Swagger at `/api-docs`.
- One error shape from `handleError()` in `web/src/server/api/http.ts`: `{ code, message, fieldErrors, retryable, requestId }`.
- Validation with Zod. Bad input returns `422 validation_failed`.
- Development: `npm run dev`, local Supabase, fictional schools. Production: `npm run build` + `npm start`, hosted Supabase, `SCOUR_ENVIRONMENT=production`, https only.

## Presenting

- Slide 7: risks table, then changes, then how progress is tracked.
- Slide 8: the 5 layers top to bottom, then the database numbers, then dev vs production.

## Defence answers

- How it fits the project: the ERD documents the data the API stores, the architecture diagram shows the layers the Swagger docs describe, and the risk register is how the team tracked what could go wrong.
- API gateway: there is no separate gateway product. `proxy.ts` plays that role for every `/api/v1` request, and the guards in `server/api` add the same-origin check, sign-in check, rate limiting (429) and validation (422).
- Jira: SCRUM-6, "Full backend architecture study".
