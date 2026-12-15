import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getSettingsDto, type SettingsDto } from './settings';

/**
 * Page-level session helpers. Server components call these instead of reaching
 * for `getSession` directly, so the "redirect to /login" rule lives in one place.
 */

export interface PageContext {
  userId: string;
  email: string;
  settings: SettingsDto;
}

export async function requirePageSession(): Promise<PageContext> {
  const session = await getSession();
  if (!session) redirect('/login');
  const settings = await getSettingsDto(session.user.id);
  return { userId: session.user.id, email: session.user.email, settings };
}

/** Also enforces that onboarding has been completed. */
export async function requireOnboardedSession(): Promise<PageContext> {
  const context = await requirePageSession();
  if (!context.settings.onboardingComplete) redirect('/onboarding');
  return context;
}

export async function optionalPageSession(): Promise<PageContext | null> {
  const session = await getSession();
  if (!session) return null;
  const settings = await getSettingsDto(session.user.id);
  return { userId: session.user.id, email: session.user.email, settings };
}
