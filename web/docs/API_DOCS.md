# API documentation

Swagger UI is served at `/api-docs` (locally http://127.0.0.1:3102/api-docs). It reads the OpenAPI 3.1 files in
`public/openapi/` and combines them into a single searchable operation list.

| File | Covers |
| --- | --- |
| `user.yaml` | Guests, families, teachers and school members |
| `admin.json` | Staff endpoints under `admin/*`, `review/*`, `agreements`, `commission` and `memberships/*` |

The Swagger JavaScript and CSS are served by Scour, so the browser does not need a CDN.
Use the same browser session for sign-in and any staff MFA checks.
Run `npm run docs:generate` to regenerate the staff spec after editing the generator or imported Zod schemas. Update `user.yaml` when its handler contracts change.
Run `npm test` to check that both specs match the implemented HTTP methods and routes.

Run `npm run dev` from the project root and open http://127.0.0.1:3102. The root redirects to Swagger.
To run the entire operation inventory against local synthetic Scour, run `python scripts/smoke-openapi.py` from `web`.
The smoke check uses guest success, expected validation, and unauthenticated responses. Run signed-in workflows with suitable fixtures to test successful writes.

## Live testing walkthrough

Requests are sent from the Swagger page itself, so they carry the browser's session cookie and pass the same-origin
check. Start Docker Desktop and the local database (`npm run db:start`), then the app (`npm run dev`).

### 1. Public endpoints (no account)

| Endpoint                     | Try it with                          | Expect                                                     |
| ---------------------------- | ------------------------------------ | ---------------------------------------------------------- |
| `GET /api/health`            | nothing                              | `200 {status: "ok"}`                                       |
| `GET /api/v1/areas`          | nothing                              | `200`, list of areas; copy an `id` such as `kigali/gasabo` |
| `POST /api/v1/search`        | the example body (fresh `requestId`) | `200`, `status: "results"`; copy an `offeringId`           |
| `GET /api/v1/offerings/{id}` | that `offeringId`                    | `200` with an `ETag` header                                |
| `POST /api/v1/compare`       | `offeringIds` with one or two ids    | `200`, comparison columns                                  |
| `GET /api/v1/jobs`           | `level=secondary`                    | `200`, list of vacancies                                   |

### 2. Signed-in endpoints

1. `POST /api/v1/auth` with `{ "action": "sign_in", "email": "...", "password": "..." }` using a synthetic account.
2. `GET /api/v1/session` now returns `signedIn: true`.
3. Family: `POST /api/v1/learners` with `{ "id": null, "givenName": "Aline", "level": "secondary" }` returns
   `201` and the learner id, then `GET /api/v1/referrals` returns the family's introductions.
4. Teacher: `PUT /api/v1/teacher/profile` with `expectedVersion: null` creates the profile and returns `version: 1`.

### 3. Error and validation cases

| Case                    | Request                                           | Expect                                                        |
| ----------------------- | ------------------------------------------------- | ------------------------------------------------------------- |
| Validation failure      | `POST /api/v1/learners` with `"givenName": ""`    | `422 validation_failed`, `fieldErrors[0].field = "givenName"` |
| Unknown field rejected  | `POST /api/v1/compare` with an extra `"foo": 1`   | `422 validation_failed`                                       |
| Not signed in           | sign out, then `GET /api/v1/referrals`            | `401 sign_in_required`                                        |
| Not found               | `GET /api/v1/offerings/{id}` with a random UUID   | `404 not_found`                                               |
| Wrong password          | `POST /api/v1/auth` `sign_in` with a bad password | `401 sign_in_failed`                                          |
| Assistant not connected | `POST /api/v1/assistant` with valid text          | `503 assistant_not_connected`                                 |
