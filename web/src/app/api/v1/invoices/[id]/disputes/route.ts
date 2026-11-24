import { z } from 'zod';
import { actionRoute, checkRpc } from '@/server/api/action';
import { HttpError } from '@/server/api/http';

const schema = z
  .object({ reason: z.string().trim().min(10, 'Explain the dispute in at least 10 characters.').max(2000) })
  .strict();

/** A school's billing member disputes one of its invoices. Finance resolves it; history is kept. */
export const POST = actionRoute<typeof schema, { id: string }>({
  route: 'invoice_dispute',
  schema,
  status: 201,
  run: async ({ db, body, params }) => {
    const invoice = z.uuid().safeParse(params.id);
    if (!invoice.success) throw new HttpError(404, 'not_found', 'Invoice unavailable.');
    const { data, error } = await db.rpc('dispute_invoice', {
      p_invoice: invoice.data,
      p_reason: body.reason,
    });
    checkRpc(error);
    return { disputeId: data };
  },
});
