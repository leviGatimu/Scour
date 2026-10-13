import 'server-only';
import { z } from 'zod';

const schema = z
  .object({
    SCOUR_ENVIRONMENT: z.enum(['synthetic', 'production']),
    SCOUR_APP_ORIGIN: z.url().optional(),
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
    SCOUR_ASSISTANT_PROVIDER: z.enum(['none']).default('none'),
  })
  .superRefine((v, c) => {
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
