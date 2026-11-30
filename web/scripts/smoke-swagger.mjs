import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { parse } from 'yaml';

const origin = 'http://127.0.0.1:3102';
const ops = (spec) => Object.entries(spec.paths)
  .flatMap(([route, methods]) => Object.keys(methods)
    .filter((method) => ['get', 'post', 'put', 'patch', 'delete'].includes(method))
    .map((method) => `${method} ${route}`));
const source = async (file) => readFile(new URL(`../public/openapi/${file}`, import.meta.url), 'utf8');
const expected = [
  ...ops(parse(await source('user.yaml'))),
  ...ops(JSON.parse(await source('admin.json'))),
  'get /auth/callback',
].sort();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL: origin });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(origin);
  await page.waitForURL(`${origin}/api-docs`);
  const spec = await page.request.get('/api-docs/openapi');
  assert.equal(spec.status(), 200);
  assert.deepEqual(ops(await spec.json()).sort(), expected);
  await page.locator('.opblock-summary-path').filter({ hasText: '/api/v1/admin/referrals/sweep' }).waitFor();
  await page.locator('.opblock-summary-path').filter({ hasText: '/api/health' }).click();
  await page.getByRole('button', { name: 'Try it out' }).click();
  const healthRequest = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/health');
  await page.getByRole('button', { name: 'Execute', exact: true }).click();
  const health = await healthRequest;
  assert.equal(health.status(), 200);
  assert.equal((await health.json()).catalogue, 'reachable');

  assert.equal((await page.request.get('/search')).status(), 404);
  await page.goto(`${origin}/auth/callback`);
  await page.waitForURL(`${origin}/api-docs?auth=invalid`);
  assert.match(await page.getByRole('status').innerText(), /could not be verified/);
  assert.deepEqual(errors, []);
  console.log(`Swagger rendered all ${expected.length} operations, executed the health check and handled an invalid email callback.`);
} finally {
  await browser.close();
}
