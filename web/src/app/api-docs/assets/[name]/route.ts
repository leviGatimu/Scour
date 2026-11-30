import { readFile } from 'node:fs/promises';
import path from 'node:path';

const assets = {
  'swagger-ui.css': 'text/css; charset=utf-8',
  'swagger-ui-bundle.js': 'text/javascript; charset=utf-8',
} as const;

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!Object.hasOwn(assets, name)) return new Response(null, { status: 404 });

  const bytes = await readFile(path.join(process.cwd(), 'node_modules', 'swagger-ui-dist', name));
  return new Response(bytes, {
    headers: { 'Content-Type': assets[name as keyof typeof assets], 'Cache-Control': 'no-cache' },
  });
}
