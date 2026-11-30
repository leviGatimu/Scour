const AUTH_MESSAGES: Record<string, string> = {
  confirmed: 'Email link verified. Your session is ready.',
  recovery: 'Recovery link verified. Open Account → POST /api/v1/auth and use the update_password action.',
  expired: 'This email link expired. Request a new link under Account.',
  invalid:
    'This email link could not be verified. Open the original link in the browser that requested it, or request a new link.',
};

export function GET(request: Request) {
  const status = new URL(request.url).searchParams.get('auth') ?? '';
  const message = Object.hasOwn(AUTH_MESSAGES, status) ? AUTH_MESSAGES[status] : undefined;

  return new Response(
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Scour API documentation</title>
  <link rel="stylesheet" href="/api-docs/assets/swagger-ui.css" />
  <style>
    body { margin: 0; background: #f9fbfa; }
    .auth-message { margin: 1rem auto; max-width: 70rem; padding: .75rem 1rem; background: #e1f1e9; color: #102f31; font: 1rem system-ui; }
  </style>
</head>
<body>
  ${message ? `<p class="auth-message" role="status">${message}</p>` : ''}
  <main id="swagger-ui"></main>
  <script src="/api-docs/assets/swagger-ui-bundle.js"></script>
  <script>
    window.ui = SwaggerUIBundle({
      url: '/api-docs/openapi',
      dom_id: '#swagger-ui',
      deepLinking: true,
      displayRequestDuration: true,
      docExpansion: 'list',
      defaultModelsExpandDepth: -1,
      filter: true,
      validatorUrl: null,
      layout: 'BaseLayout',
    });
  </script>
</body>
</html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  );
}
