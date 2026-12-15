import { json, errorResponse } from '@/lib/api';
import { getInsights } from '@/server/insights';
import { authedRead } from '@/server/route';

export const dynamic = 'force-dynamic';

/** GET /api/insights — gentle alerts + regularity summary (spec §2D). */
export async function GET(request: Request): Promise<Response> {
  try {
    const { user } = await authedRead(request);
    const insights = await getInsights(user.id);
    return json({ insights });
  } catch (error) {
    return errorResponse(error);
  }
}
