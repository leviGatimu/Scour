import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  // A lockfile exists higher up in the user profile; pin the workspace root to this app.
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  outputFileTracingIncludes: {
    '/api-docs/assets/*': [
      'node_modules/swagger-ui-dist/swagger-ui.css',
      'node_modules/swagger-ui-dist/swagger-ui-bundle.js',
    ],
    '/api-docs/openapi': ['./public/openapi/user.yaml', './public/openapi/admin.json'],
  },
  async redirects() {
    return [{ source: '/', destination: '/api-docs', permanent: false }];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
