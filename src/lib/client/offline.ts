'use client';

import { ApiClientError, api } from './api';

/**
 * Offline daily-log queue (spec §1: "installable, works offline for logging").
 *
 * Only the *daily log* is queued, and only when the request fails because there
 * is no connection. A daily log is an upsert keyed by date, so replaying it is
 * safe: the newest write for a day simply wins. Meal and period entries are not
 * queued, because replaying those could double up a record — better to tell the
 * user honestly that they need a connection than to guess.
 *
 * Nothing sensitive leaves the device here: entries sit in `localStorage` until
 * they are sent, exactly where the user typed them.
 */

const QUEUE_KEY = 'cs-offline-logs-v1';

export interface QueuedDailyLog {
  date: string;
  body: Record<string, unknown>;
  queuedAt: string;
}

export interface FlushResult {
  synced: number;
  /** Entries the server refused outright (a validation error, say). */
  rejected: number;
  remaining: number;
}

const EMPTY: QueuedDailyLog[] = [];
const listeners = new Set<() => void>();

/** Cached so `getSnapshot` returns a stable reference between changes. */
let snapshot: QueuedDailyLog[] = EMPTY;
let loaded = false;

function isQueuedLog(value: unknown): value is QueuedDailyLog {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<QueuedDailyLog>;
  return (
    typeof candidate.date === 'string' &&
    typeof candidate.queuedAt === 'string' &&
    typeof candidate.body === 'object' &&
    candidate.body !== null
  );
}

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(items: QueuedDailyLog[]): void {
  snapshot = items;
  try {
    if (items.length === 0) window.localStorage.removeItem(QUEUE_KEY);
    else window.localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  } catch {
    // Private browsing can refuse storage. The queue then simply stops growing;
    // the form still reports the save as unsent rather than pretending it worked.
  }
  emit();
}

/** Read the queue, loading it from storage on first call. */
export function getQueue(): QueuedDailyLog[] {
  if (!loaded && typeof window !== 'undefined') {
    loaded = true;
    try {
      const raw = window.localStorage.getItem(QUEUE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      snapshot = Array.isArray(parsed) ? parsed.filter(isQueuedLog) : EMPTY;
    } catch {
      snapshot = EMPTY;
    }
  }
  return snapshot;
}

export function getServerQueue(): QueuedDailyLog[] {
  return EMPTY;
}

export function subscribeQueue(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Replace any earlier entry for the same day — the newest version wins. */
export function enqueueDailyLog(date: string, body: Record<string, unknown>): void {
  const rest = getQueue().filter((item) => item.date !== date);
  persist([...rest, { date, body, queuedAt: new Date().toISOString() }]);
}

/**
 * A `fetch` that cannot reach the network rejects with a `TypeError`; the API
 * client passes that through untouched. Anything else (a 4xx, say) means the
 * server answered, so we must not queue it.
 */
export function isNetworkFailure(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  return error instanceof TypeError;
}

/** Send everything waiting in the queue. Safe to call on every reconnect. */
export async function flushQueue(): Promise<FlushResult> {
  const items = getQueue();
  if (items.length === 0) return { synced: 0, rejected: 0, remaining: 0 };

  const remaining: QueuedDailyLog[] = [];
  let synced = 0;
  let rejected = 0;

  for (const item of items) {
    try {
      await api.post('/api/logs', item.body);
      synced += 1;
    } catch (error) {
      // A refused payload would fail forever, so it is dropped and reported
      // rather than retried in an endless loop.
      if (error instanceof ApiClientError && error.status >= 400 && error.status < 500) {
        rejected += 1;
      } else {
        remaining.push(item);
      }
    }
  }

  persist(remaining);
  return { synced, rejected, remaining: remaining.length };
}
