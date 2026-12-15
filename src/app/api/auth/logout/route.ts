import { json, errorResponse } from '@/lib/api';
import { assertCsrf, destroySession, getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** POST /api/auth/logout — drop the session row and clear both cookies. */
export async function POST(): Promise<Response> {
  try {
    const context = await getSession();
    if (context) await assertCsrf(context.session);
    await destroySession();
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
