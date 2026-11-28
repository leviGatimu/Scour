# API documentation

Swagger UI is served at `/api-docs` (locally http://127.0.0.1:3102/api-docs). It reads the OpenAPI 3.1 files in
`public/openapi/` and lists each one in the spec selector at the top of the page.

| File         | Covers                                                                                                          | Owner           |
| ------------ | --------------------------------------------------------------------------------------------------------------- | --------------- |
| `user.yaml`  | Guests, families, teachers and school members                                                                   | User-side docs  |
| `admin.yaml` | Scour staff: `admin/*`, `review/*`, `agreements`, `commission`, `memberships/*`, reviewer-only referral actions | Admin-side docs |

`admin.yaml` appears in the selector as soon as the file exists; no code change is needed.

## Conventions for both files

- Write OpenAPI `3.1.0`. Each path appears in exactly one file.
- Request schemas mirror the zod schema the handler uses (`src/domain/*.ts` or the route file): same field names,
  required fields, limits and `additionalProperties: false` (the schemas are `.strict()`).
- Every operation lists its success response and every error the handler can return. Errors always use the shared
  shape `{ error: { code, message, fieldErrors, retryable, requestId } }`.
- Signed-in operations declare `security: [{ session: [] }]`.
- Endpoints with an `action` field document each action as a `oneOf` entry with `discriminator: { propertyName: action }`.
- Reuse shared definitions from `user.yaml` instead of copying them, for example
  `$ref: './user.yaml#/components/schemas/ErrorResponse'` or `$ref: './user.yaml#/components/responses/RateLimited'`.
- Run `npx prettier --write public/openapi` and `npm test` before committing.
  `tests/unit/openapi-user.test.ts` checks that every user-side handler is documented and that no staff route is in
  `user.yaml`.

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
