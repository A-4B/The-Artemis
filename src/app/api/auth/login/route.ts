import { unauthorized, json, errorResponse, readJson } from '@/lib/api';
import { createSession, RATE_LIMITS, setSessionCookies, verifyPassword } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { loginSchema } from '@/lib/validation';
import { limited } from '@/server/route';

export const dynamic = 'force-dynamic';

/** POST /api/auth/login */
export async function POST(request: Request): Promise<Response> {
  try {
    limited('login', request, RATE_LIMITS.auth);
    const input = loginSchema.parse(await readJson(request));

    const user = await prisma.user.findUnique({ where: { email: input.email } });
    // Same generic message whether the email is unknown or the password is wrong,
    // so the endpoint cannot be used to discover which accounts exist.
    if (!user?.passwordHash) throw unauthorized('Email or password is incorrect.');
    const ok = await verifyPassword(user.passwordHash, input.password);
    if (!ok) throw unauthorized('Email or password is incorrect.');

    const session = await createSession(user.id, request.headers.get('user-agent'));
    await setSessionCookies(session);

    return json({
      user: {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        onboardingComplete: user.onboardingComplete,
      },
      csrfToken: session.csrfToken,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
