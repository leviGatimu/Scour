import { existsSync } from 'node:fs';
import path from 'node:path';

const SWAGGER_UI = 'https://unpkg.com/swagger-ui-dist@5.17.14';

/** Each team area owns one spec file in public/openapi. A spec appears in the selector once its file exists. */
const SPECS = [
  { file: 'user.yaml', name: 'User side (guests, families, teachers, schools)' },
  { file: 'admin.yaml', name: 'Admin side (Scour staff)' },
];

function page(urls: { url: string; name: string }[]) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Scour API docs</title>
    <link rel="stylesheet" href="${SWAGGER_UI}/swagger-ui.css" />
    <style>body { margin: 0; background: #fff; }</style>
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="${SWAGGER_UI}/swagger-ui-bundle.js" crossorigin></script>
    <script src="${SWAGGER_UI}/swagger-ui-standalone-preset.js" crossorigin></script>
    <script>
      window.ui = SwaggerUIBundle({
        urls: ${JSON.stringify(urls)},
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
        layout: 'StandaloneLayout',
      });
    </script>
  </body>
</html>`;
}

/** GET /api-docs — Swagger UI for the specs in public/openapi. Same origin, so "Try it out" uses the browser's session. */
export function GET() {
  const dir = path.join(process.cwd(), 'public', 'openapi');
  const urls = SPECS.filter((s) => existsSync(path.join(dir, s.file))).map((s) => ({
    url: `/openapi/${s.file}`,
    name: s.name,
  }));
  return new Response(page(urls), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
