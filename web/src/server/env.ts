import 'server-only';
import { z } from 'zod';

const schema = z
  .object({
    SCOUR_ENVIRONMENT: z.enum(['synthetic', 'production']),
    SCOUR_APP_ORIGIN: z.url().optional(),
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    // The publishable key is preferred; the legacy anon key remains accepted for existing local stacks.
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20).optional(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20).optional(),
    // Server-only. Needed only for private-document signing and scan recording; never sent to browsers.
    SUPABASE_SECRET_KEY: z.string().min(20).optional(),
    SCOUR_ASSISTANT_PROVIDER: z.enum(['none']).default('none'),
    // Real outbound notifications stay disabled until a provider and outbound testing are approved.
    SCOUR_NOTIFICATION_DELIVERY: z.enum(['disabled']).default('disabled'),
    // Real document scanning is not configured; the test adapter is accepted only in synthetic environments.
    SCOUR_DOCUMENT_SCANNER: z.enum(['none', 'synthetic-test']).default('none'),
  })
  .superRefine((v, c) => {
    if (!v.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && !v.NEXT_PUBLIC_SUPABASE_ANON_KEY)
      c.addIssue({
        code: 'custom',
        path: ['NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'],
        message: 'Set the Supabase publishable key (or the legacy anon key).',
      });
    if (v.SCOUR_ENVIRONMENT === 'production' && v.SCOUR_DOCUMENT_SCANNER === 'synthetic-test')
      c.addIssue({
        code: 'custom',
        path: ['SCOUR_DOCUMENT_SCANNER'],
        message: 'The synthetic test scanner cannot mark production documents safe.',
      });
    if (
      v.SCOUR_ENVIRONMENT === 'production' &&
      (!v.SCOUR_APP_ORIGIN || !v.SCOUR_APP_ORIGIN.startsWith('https://'))
    )
      c.addIssue({
        code: 'custom',
        path: ['SCOUR_APP_ORIGIN'],
        message: 'Production requires its explicit HTTPS origin.',
      });
    if (v.SCOUR_APP_ORIGIN) {
      const u = new URL(v.SCOUR_APP_ORIGIN);
      if (u.pathname !== '/' || u.search || u.hash || u.username || u.password)
        c.addIssue({
          code: 'custom',
          path: ['SCOUR_APP_ORIGIN'],
          message: 'Use an origin without a path, query or credentials.',
        });
    }
  });

export type ServerEnv = z.infer<typeof schema>;

/** The browser-safe Supabase key: publishable when configured, legacy anon otherwise. */
export function supabasePublicKey(env: ServerEnv = serverEnv()): string {
  return (env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!;
}

let cached: ServerEnv | null = null;

/** Validated server configuration. Fails with a readable list of missing/invalid keys, never their values. */
export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(
      `Scour configuration is invalid (${problems}). Copy .env.example to .env.local and fill it in.`,
    );
  }
  cached = parsed.data;
  return cached;
}
