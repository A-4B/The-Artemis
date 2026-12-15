import { json, errorResponse, readJson } from '@/lib/api';
import { appLockSchema } from '@/lib/validation';
import { setAppLock, verifyAppLock } from '@/server/settings';
import { authedMutation } from '@/server/route';

export const dynamic = 'force-dynamic';

/** POST /api/settings/app-lock — enable the PIN lock. */
export async function POST(request: Request): Promise<Response> {
  try {
    const { user } = await authedMutation(request);
    const { pin } = appLockSchema.parse(await readJson(request));
    await setAppLock(user.id, pin);
    return json({ appLockEnabled: true });
  } catch (error) {
    return errorResponse(error);
  }
}

/** PUT /api/settings/app-lock — check a PIN without changing anything. */
export async function PUT(request: Request): Promise<Response> {
  try {
    const { user } = await authedMutation(request);
    const { pin } = appLockSchema.parse(await readJson(request));
    const valid = await verifyAppLock(user.id, pin);
    return json({ valid });
  } catch (error) {
    return errorResponse(error);
  }
}

/** DELETE /api/settings/app-lock — turn the lock off. */
export async function DELETE(request: Request): Promise<Response> {
  try {
    const { user } = await authedMutation(request);
    await setAppLock(user.id, null);
    return json({ appLockEnabled: false });
  } catch (error) {
    return errorResponse(error);
  }
}
