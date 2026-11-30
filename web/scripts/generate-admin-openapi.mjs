import { writeFileSync } from 'node:fs';
import { z } from 'zod';
import { agreementActionSchema, commissionActionSchema } from '../src/domain/commission.ts';
import { claimDecisionSchema, decisionSchema, membershipSchema } from '../src/domain/operator.ts';
import { moderationSchema } from '../src/domain/recruitment.ts';
import { PERMISSIONS } from '../src/domain/account.ts';

const uuid = z.uuid();
const reason = z.string().min(10).max(2000);
const date = z.iso.date();
const count = z.int().min(0);
const body = (fields) => z.strictObject(fields);
const idResult = body({ id: uuid, requestId: uuid });
const wrapped = (result) => body({ result, requestId: uuid });
const json = (schema) => {
  const { $schema: _schema, ...converted } = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' });
  return { content: { 'application/json': { schema: converted } } };
};
const errors = {
  400: 'Malformed JSON.',
  401: 'Sign in to Scour first.',
  403: 'Origin, role, school scope or two-factor authentication requirement failed.',
  408: 'Reading the request body timed out.',
  409: 'Duplicate or conflicting record state.',
  413: 'JSON body exceeds 16 KiB.',
  415: 'Send application/json.',
  422: 'A request field or database business rule failed validation.',
  429: 'Request budget exhausted.',
  500: 'Unexpected application error.',
  503: 'A dependency is temporarily unavailable.',
};
const paths = {};
function add(path, method, summary, description, response, request, status = 200) {
  const codes = request ? Object.keys(errors) : [401, 403, 429, 500, 503];
  const operation = {
    summary,
    description,
    responses: { [status]: { description: 'Success.', ...json(response) } },
  };
  if (request) operation.requestBody = { required: true, ...json(request) };
  for (const code of codes) {
    operation.responses[code] = {
      description: errors[code],
      content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
    };
  }
  (paths['/api/v1/' + path] ??= {})[method] = operation;
}
const post = (path, summary, description, response, request, status) =>
  add(path, 'post', summary, description, response, request, status);

post(
  'admin/referrals/sweep',
  'Process overdue referrals',
  'MFA and referral reviewer role required.',
  wrapped(body({ acknowledgmentOverdue: count, attributionExpired: count })),
  body({}),
);
post(
  'admin/vacancies',
  'Decide a vacancy version',
  'Independent vacancy moderator with MFA.',
  wrapped(body({ decided: z.enum(['approve', 'return', 'reject']) })),
  moderationSchema,
);
post(
  'agreements',
  'Manage an agreement version',
  'Finance staff with MFA. Activation requires an independent reviewer.',
  wrapped(body({ versionId: uuid })),
  agreementActionSchema,
);
post(
  'commission',
  'Record a finance action',
  'Finance staff with MFA. Monetary values are whole RWF strings. Operations with an idempotency key reuse the same record on retry.',
  wrapped(body({ id: uuid.nullable() })),
  commissionActionSchema,
);
post(
  'review/claims',
  'Decide a school claim',
  'Independent assigned reviewer with MFA.',
  idResult,
  claimDecisionSchema,
);
post(
  'review/proposals',
  'Decide a school fact proposal',
  'Independent assigned reviewer with MFA.',
  idResult,
  decisionSchema,
);
post(
  'review/corrections',
  'Update a correction status',
  'Assigned reviewer with MFA.',
  idResult,
  body({ id: uuid, status: z.enum(['reviewing', 'closed']), reason }),
);
add(
  'review/corrections',
  'get',
  'Read the correction queue',
  'Returns up to 100 newest rows visible to the signed-in user under row-level security.',
  body({
    reports: z.array(
      body({
        id: uuid,
        institution_id: uuid,
        offering_id: uuid,
        fact_reference: z.string(),
        description: z.string(),
        source_note: z.string().nullable(),
        status: z.enum(['new', 'reviewing', 'closed']),
        decision_reason: z.string().nullable(),
        decided_by: uuid.nullable(),
        created_at: z.string().datetime({ offset: true }),
        updated_at: z.string().datetime({ offset: true }),
      }),
    ),
  }),
);
post(
  'review/evidence',
  'Record reviewed evidence',
  'Assigned reviewer with MFA. Evidence rights follow the catalogue environment.',
  idResult,
  body({
    institutionId: uuid,
    title: z.string().min(2).max(300),
    summary: reason,
    observed: date,
    effectiveFrom: date.nullable(),
    effectiveTo: date.nullable(),
    reviewDue: date,
    sourceReference: z.string().min(5).max(500),
    permissionNote: reason,
  }),
  201,
);
post(
  'memberships/permissions',
  'Set a school member’s permissions',
  'Independent assigned reviewer with MFA.',
  wrapped(body({ permissions: z.array(z.enum(PERMISSIONS)) })),
  body({
    userId: uuid,
    institutionId: uuid,
    permissions: z.array(z.enum(PERMISSIONS)).min(1).max(4),
    reason,
  }),
);
post(
  'memberships/revoke',
  'Revoke a school membership',
  'Independent assigned reviewer with MFA.',
  body({ status: z.literal('revoked'), requestId: uuid }),
  membershipSchema,
);

const spec = {
  openapi: '3.1.0',
  info: {
    title: 'Scour API — staff side',
    version: '0.1.0',
    description:
      'Sign in with the user-side auth operation in this browser and verify MFA. Swagger sends the same-origin Supabase session cookie automatically. PostgreSQL checks the role and record scope on each request. Use synthetic fixtures when rehearsing writes.',
  },
  servers: [{ url: '/' }],
  paths,
  components: {
    schemas: {
      ApiError: json(
        body({
          error: body({
            code: z.string(),
            message: z.string(),
            fieldErrors: z.array(body({ field: z.string(), message: z.string() })),
            retryable: z.boolean(),
            requestId: uuid,
          }),
        }),
      ).content['application/json'].schema,
    },
  },
};
writeFileSync(new URL('../public/openapi/admin.json', import.meta.url), JSON.stringify(spec, null, 2) + '\n');
