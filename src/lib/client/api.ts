'use client';

import { CSRF_COOKIE } from '@/lib/auth/cookies';

/**
 * Tiny client-side fetch wrapper.
 *
 * Every mutating call echoes the JS-readable `cs_csrf` cookie back in the
 * `x-csrf-token` header, which is what the server's double-submit check expects.
 */

export class ApiClientError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details;
  }
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  if (method !== 'GET' && method !== 'HEAD') {
    const token = readCookie(CSRF_COOKIE);
    if (token) headers.set('x-csrf-token', token);
  }

  const response = await fetch(path, { ...init, method, headers, credentials: 'include' });

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const detail = (payload ?? {}) as { error?: string; details?: unknown };
    throw new ApiClientError(detail.error ?? 'Something went wrong.', response.status, detail.details);
  }
  return payload as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

/** Fire-and-forget opt-in analytics ping; never blocks or breaks the UI. */
export function trackEvent(eventName: string): void {
  if (typeof navigator === 'undefined' || !navigator.onLine) return;
  void api.post('/api/analytics', { event: eventName }).catch(() => undefined);
}
