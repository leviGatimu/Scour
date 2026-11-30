import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'yaml';

type Tag = { name: string; description?: string };
type Operation = { tags?: string[]; [key: string]: unknown };
type Spec = {
  openapi: string;
  info: { title: string; version: string; description: string };
  tags?: Tag[];
  paths: Record<string, Record<string, Operation>>;
  components: Record<string, Record<string, unknown>>;
};

const staffTags = [
  {
    name: 'Staff · Catalogue and access',
    description: 'Claims, corrections, evidence and school membership.',
  },
  {
    name: 'Staff · Referrals and finance',
    description: 'Referral deadlines, partner agreements, commission and invoices.',
  },
  { name: 'Staff · Recruitment', description: 'Independent moderation of school vacancies.' },
];

function staffTag(route: string) {
  if (route.startsWith('/api/v1/admin/vacancies')) return staffTags[2]!.name;
  if (route.startsWith('/api/v1/review/') || route.startsWith('/api/v1/memberships/'))
    return staffTags[0]!.name;
  return staffTags[1]!.name;
}

export async function GET() {
  const dir = path.join(process.cwd(), 'public', 'openapi');
  const [userSource, staffSource] = await Promise.all([
    readFile(path.join(dir, 'user.yaml'), 'utf8'),
    readFile(path.join(dir, 'admin.json'), 'utf8'),
  ]);
  const user = parse(userSource) as Spec;
  const staff = JSON.parse(staffSource) as Spec;
  const paths = { ...user.paths };

  for (const [route, methods] of Object.entries(staff.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      const operations = (paths[route] ??= {});
      if (operations[method]) throw new Error(`Duplicate OpenAPI operation: ${method} ${route}`);
      operations[method] = { ...operation, tags: [staffTag(route)] };
    }
  }

  paths['/auth/callback'] = {
    get: {
      tags: ['Account'],
      operationId: 'completeEmailAuthentication',
      summary: 'Complete an emailed Supabase authentication link',
      description:
        'Open the original link in the browser that requested it. Scour consumes the one-time value, sets the session cookie on success, and returns you to Swagger.',
      parameters: [
        { name: 'code', in: 'query', schema: { type: 'string' }, description: 'One-time PKCE code.' },
        {
          name: 'token_hash',
          in: 'query',
          schema: { type: 'string' },
          description: 'One-time verification token hash. Used with type.',
        },
        {
          name: 'type',
          in: 'query',
          schema: {
            type: 'string',
            enum: ['signup', 'recovery', 'email', 'email_change', 'invite', 'magiclink'],
          },
        },
        {
          name: 'next',
          in: 'query',
          schema: { type: 'string' },
          description: 'A reset-password link returns recovery instructions in Swagger.',
        },
      ],
      responses: {
        '307': {
          description: 'Redirect to Swagger with a confirmation, recovery, expired or invalid message.',
          headers: { Location: { schema: { type: 'string' } } },
        },
      },
    },
  };
  const components = { ...user.components };
  for (const [section, definitions] of Object.entries(staff.components)) {
    const existing = components[section] ?? {};
    if (Object.keys(definitions).some((name) => Object.hasOwn(existing, name))) {
      throw new Error(`Duplicate OpenAPI component in ${section}`);
    }
    components[section] = { ...existing, ...definitions };
  }

  return Response.json(
    {
      ...user,
      info: {
        ...user.info,
        title: 'Scour API',
        description: [
          'Scour helps families in Rwanda find the right school for their needs.',
          '**Start here:** Open School discovery → POST /api/v1/search and run the example.',
          '**Signed-in endpoints:** Run Account → POST /api/v1/auth with action `sign_in`. The browser sends the session cookie automatically. Staff operations require the correct scope and may require two-factor authentication.',
          'Requests that change data must originate from this Scour instance. The local database contains fictional demonstration records.',
        ].join('\n\n'),
      },
      servers: [{ url: '/', description: 'This Scour instance' }],
      tags: [...(user.tags ?? []), ...staffTags],
      paths,
      components,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
