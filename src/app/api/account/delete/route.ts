import { z } from 'zod';
import { badRequest, json, errorResponse, readJson } from '@/lib/api';
import { destroySession } from '@/lib/auth';
import { deleteAccount } from '@/server/account';
import { authedMutation } from '@/server/route';

export const dynamic = 'force-dynamic';

/** A typed confirmation slows down an accidental tap on an irreversible action. */
const confirmSchema = z.object({ confirm: z.literal('DELETE') });

/** POST /api/account/delete — permanently erase the account and all its data. */
export async function POST(request: Request): Promise<Response> {
  try {
    const { user } = await authedMutation(request);
    const body = await readJson(request);
    const parsed = confirmSchema.safeParse(body);
    if (!parsed.success) throw badRequest('Type DELETE to confirm.');

    await deleteAccount(user.id);
    await destroySession();
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
