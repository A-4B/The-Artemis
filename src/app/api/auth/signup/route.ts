import { Prisma } from '@prisma/client';
import { json, badRequest, errorResponse, readJson } from '@/lib/api';
import { createSession, hashPassword, RATE_LIMITS, setSessionCookies } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { registerSchema } from '@/lib/validation';
import { ensureSettings } from '@/server/settings';
import { limited } from '@/server/route';

export const dynamic = 'force-dynamic';

/** POST /api/auth/signup — create an account with email + password. */
export async function POST(request: Request): Promise<Response> {
  try {
    limited('signup', request, RATE_LIMITS.auth);
    const input = registerSchema.parse(await readJson(request));
    const passwordHash = await hashPassword(input.password);

    let userId: string;
    try {
      const user = await prisma.user.create({
        data: {
          email: input.email,
          nickname: input.nickname,
          age: input.age,
          passwordHash,
        },
      });
      userId = user.id;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw badRequest('An account with that email already exists.');
      }
      throw error;
    }

    await ensureSettings(userId);

    const session = await createSession(userId, request.headers.get('user-agent'));
    await setSessionCookies(session);

    return json(
      {
        user: { id: userId, email: input.email, nickname: input.nickname, onboardingComplete: false },
        csrfToken: session.csrfToken,
      },
      201,
    );
  } catch (error) {
    return errorResponse(error);
  }
}
