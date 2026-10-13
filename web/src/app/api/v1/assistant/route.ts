import { enforceBudget } from '@/server/api/budget';
import { z } from 'zod';
import { HttpError, handleError, newRequestId, readJson } from '@/server/api/http';
const schema = z
  .object({
    text: z.string().trim().min(3).max(1200),
    needsVersion: z.number().int().min(1),
    turns: z.number().int().min(0).max(8).default(0),
  })
  .strict();
export async function POST(request: Request) {
  const id = newRequestId();
  try {
    await enforceBudget('public');
    await readJson(request, schema);
    throw new HttpError(
      503,
      'assistant_not_connected',
      'Live AI is not connected. Use the guided needs form or the clearly labelled basic request reader.',
      [],
      false,
    );
  } catch (e) {
    return handleError(e, id, 'assistant');
  }
}
