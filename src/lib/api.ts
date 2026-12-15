import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

/**
 * Uniform JSON error handling for every route handler.
 *
 * Handlers `throw` an `ApiError` (or let Zod throw) and wrap their body in
 * `handleApiError`, so the client always receives `{ error, details? }`.
 */
export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export const unauthorized = (message = 'Please sign in to continue.') => new ApiError(401, message);
export const forbidden = (message = 'That action is not allowed.') => new ApiError(403, message);
export const notFound = (message = 'Not found.') => new ApiError(404, message);
export const badRequest = (message: string, details?: unknown) => new ApiError(400, message, details);
export const tooManyRequests = (message = 'Too many attempts. Please wait a moment and try again.') =>
  new ApiError(429, message);

export function json(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message, details: error.details }, { status: error.status });
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: 'Some of the details look off.', details: error.flatten() },
      { status: 400 },
    );
  }
  console.error('[api] unhandled error:', error);
  return NextResponse.json({ error: 'Something went wrong on our end.' }, { status: 500 });
}

/** Read + JSON-parse a request body, failing cleanly on malformed JSON. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw badRequest('We could not read that request.');
  }
}
