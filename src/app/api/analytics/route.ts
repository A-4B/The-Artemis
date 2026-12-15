import { z } from 'zod';
import { json, errorResponse, readJson } from '@/lib/api';
import { env } from '@/lib/env';
import { ensureSettings } from '@/server/settings';
import { authedMutation } from '@/server/route';

export const dynamic = 'force-dynamic';

/**
 * First-party, opt-in analytics counter (spec §3).
 *
 * There is no third-party script and no cookie: the client posts an event name
 * from a small allow-list, and it is only logged when BOTH the deployment has
 * enabled analytics and the user has opted in. Nothing identifying is stored.
 */
const EVENTS = [
  'app_open',
  'log_day_saved',
  'meal_added',
  'diet_score_viewed',
  'insights_viewed',
  'export_downloaded',
] as const;

const eventSchema = z.object({ event: z.enum(EVENTS) });

export async function POST(request: Request): Promise<Response> {
  try {
    const { user } = await authedMutation(request);
    const { event } = eventSchema.parse(await readJson(request));

    const settings = await ensureSettings(user.id);
    if (!env.analyticsAllowedByBuild) return json({ recorded: false, reason: 'disabled-in-build' });
    if (!settings.analyticsOptIn) return json({ recorded: false, reason: 'not-opted-in' });

    // Privacy-friendly by design: an aggregate counter line, no user id, no IP.
    console.info(`[analytics] ${event}`);
    return json({ recorded: true });
  } catch (error) {
    return errorResponse(error);
  }
}
