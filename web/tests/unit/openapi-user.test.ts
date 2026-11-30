import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '../..');
const apiDir = path.join(root, 'src/app/api');
// Windows checkouts may convert the file to CRLF.
const spec = readFileSync(path.join(root, 'public/openapi/user.yaml'), 'utf8').replace(/\r\n/g, '\n');

/** Staff-only routes belong to the admin spec, not this one. */
const STAFF_ONLY = [
  /^\/api\/v1\/admin\//,
  /^\/api\/v1\/review\//,
  /^\/api\/v1\/agreements$/,
  /^\/api\/v1\/commission$/,
  /^\/api\/v1\/memberships\//,
];
const METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const;

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return routeFiles(full);
    return name === 'route.ts' ? [full] : [];
  });
}

/** `src/app/api/v1/jobs/[id]/route.ts` -> `/api/v1/jobs/{id}` */
function routePath(file: string): string {
  const rel = path.relative(path.join(root, 'src/app'), path.dirname(file)).split(path.sep).join('/');
  return '/' + rel.replace(/\[(\w+)\]/g, '{$1}');
}

function exportedMethods(file: string): string[] {
  const src = readFileSync(file, 'utf8');
  return METHODS.filter((m) =>
    new RegExp(`export (const|async function|function) ${m.toUpperCase()}(?![A-Za-z])`).test(src),
  );
}

/** Path keys sit at two-space indent under `paths:`, their operations at four. */
function documentedOperations(): Map<string, string[]> {
  const ops = new Map<string, string[]>();
  const body = spec.slice(spec.indexOf('\npaths:\n'), spec.indexOf('\ncomponents:\n'));
  let current: string | null = null;
  for (const line of body.split(/\r?\n/)) {
    const p = /^ {2}(\/\S+):\s*$/.exec(line);
    if (p) {
      current = p[1]!;
      ops.set(current, []);
      continue;
    }
    const m = /^ {4}(get|post|put|patch|delete):\s*$/.exec(line);
    if (m && current) ops.get(current)!.push(m[1]!);
  }
  return ops;
}

const routes = routeFiles(apiDir).map((f) => ({ path: routePath(f), methods: exportedMethods(f) }));
const userRoutes = routes.filter((r) => !STAFF_ONLY.some((re) => re.test(r.path)));
const documented = documentedOperations();

const adminSpec = JSON.parse(readFileSync(path.join(root, 'public/openapi/admin.json'), 'utf8')) as {
  paths: Record<string, Record<string, { requestBody?: unknown; responses: Record<string, unknown> }>>;
};

describe('staff OpenAPI spec', () => {
  it('matches every staff route and its exported methods', () => {
    const actual = Object.fromEntries(
      Object.entries(adminSpec.paths).map(([p, ops]) => [p, Object.keys(ops).sort()]),
    );
    const expected = Object.fromEntries(
      routes
        .filter((r) => STAFF_ONLY.some((re) => re.test(r.path)))
        .map((r) => [r.path, [...r.methods].sort()]),
    );
    expect(actual).toEqual(expected);
  });

  it('provides success and error contracts and documents write inputs', () => {
    for (const [p, operations] of Object.entries(adminSpec.paths)) {
      for (const [method, operation] of Object.entries(operations)) {
        expect(
          Object.keys(operation.responses).some((status) => status.startsWith('2')),
          p,
        ).toBe(true);
        expect(operation.responses['401'], p).toBeDefined();
        if (method === 'post') expect(operation.requestBody, p).toBeDefined();
      }
    }
  });
});

describe('user-side OpenAPI spec', () => {
  it('declares OpenAPI 3.1', () => {
    expect(spec).toMatch(/^openapi: 3\.1\.\d+/);
  });

  it.each(userRoutes)('documents every method of $path', ({ path: p, methods }) => {
    expect(documented.get(p) ?? [], `${p} is missing from public/openapi/user.yaml`).toEqual(
      expect.arrayContaining(methods),
    );
  });

  it('documents only operations that exist', () => {
    for (const [p, methods] of documented) {
      const route = routes.find((r) => r.path === p);
      expect(route, `${p} has no route.ts`).toBeDefined();
      for (const m of methods) expect(route!.methods, `${m.toUpperCase()} ${p} is not exported`).toContain(m);
    }
  });

  it('leaves staff-only routes to the admin spec', () => {
    for (const p of documented.keys())
      expect(
        STAFF_ONLY.some((re) => re.test(p)),
        p,
      ).toBe(false);
  });

  it('resolves every internal $ref', () => {
    const refs = [...spec.matchAll(/\$ref: '#\/components\/(\w+)\/(\w+)'/g)];
    expect(refs.length).toBeGreaterThan(0);
    const components = spec.slice(spec.indexOf('\ncomponents:\n'));
    for (const [, section, name] of refs) {
      const block = components.slice(components.indexOf(`\n  ${section}:\n`));
      expect(block, `#/components/${section}/${name}`).toMatch(new RegExp(`\\n {4}${name}:`));
    }
  });

  it('gives every operation an error response', () => {
    const body = spec.slice(spec.indexOf('\npaths:\n'), spec.indexOf('\ncomponents:\n'));
    const operations = body.split(/\n {4}(?=get:|post:|put:|patch:|delete:)/).slice(1);
    expect(operations.length).toBe([...documented.values()].flat().length);
    for (const op of operations) expect(op, op.slice(0, 60)).toMatch(/\n {8}'[45]\d\d':/);
  });
});
