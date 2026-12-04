export type LogLevel = 'error' | 'warn' | 'info';

export type LogDetails = Record<string, string | number | boolean | null | undefined>;

export interface LogEntry {
  id: string;
  level: LogLevel;
  event: string;
  message: string;
  at: string;
  userId: string | null;
  requestId?: string;
  stack?: string;
  details?: Record<string, string | number | boolean | null>;
}

export interface SentEntry {
  level: LogLevel;
  event: string;
  message: string;
  at: string;
  requestId?: string;
  stack?: string;
  details?: Record<string, string | number | boolean | null>;
}

export const MAX_QUEUE = 100;
export const MAX_BATCH = 50;
const MAX_MESSAGE = 500;
const MAX_STACK = 4000;
const MAX_DETAIL_KEYS = 20;
const MAX_DETAIL_VALUE = 300;
const EVENT_PATTERN = /^[a-z][a-z0-9_.]{0,63}$/;
const KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{8,64}$/;
const SECRET_KEY = /pass|token|secret|auth|phone|cookie/i;

export function cleanDetails(details: LogDetails | undefined): LogEntry['details'] {
  if (!details) return undefined;
  const out: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(details).slice(0, MAX_DETAIL_KEYS)) {
    if (!KEY_PATTERN.test(key) || SECRET_KEY.test(key) || value === undefined) continue;
    if (typeof value === 'string') out[key] = value.slice(0, MAX_DETAIL_VALUE);
    else if (typeof value === 'number') out[key] = Number.isFinite(value) ? value : null;
    else out[key] = value;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function makeEntry(input: {
  id: string;
  level: LogLevel;
  event: string;
  message: string;
  at: Date;
  userId: string | null;
  requestId?: string | null;
  stack?: string | null;
  details?: LogDetails;
}): LogEntry {
  const event = EVENT_PATTERN.test(input.event) ? input.event : 'invalid_event';
  const entry: LogEntry = {
    id: input.id,
    level: input.level,
    event,
    message: (input.message || event).slice(0, MAX_MESSAGE),
    at: input.at.toISOString(),
    userId: input.userId,
  };
  if (input.requestId && REQUEST_ID_PATTERN.test(input.requestId)) {
    entry.requestId = input.requestId;
  }
  if (input.stack) entry.stack = input.stack.slice(0, MAX_STACK);
  const details = cleanDetails(input.details);
  if (details) entry.details = details;
  return entry;
}

export function pushEntry(queue: LogEntry[], entry: LogEntry): LogEntry[] {
  const next = [...queue, entry];
  if (next.length <= MAX_QUEUE) return next;
  const overflow = next.length - MAX_QUEUE;
  const droppable = next.filter((item) => item.level === 'info').slice(0, overflow);
  const dropIds = new Set(droppable.map((item) => item.id));
  const trimmed = next.filter((item) => !dropIds.has(item.id));
  return trimmed.slice(Math.max(0, trimmed.length - MAX_QUEUE));
}

export function batchFor(queue: LogEntry[], userId: string): LogEntry[] {
  return queue
    .filter((entry) => entry.userId === null || entry.userId === userId)
    .slice(0, MAX_BATCH);
}

export function toSent(entry: LogEntry): SentEntry {
  const { id: _id, userId: _userId, ...sent } = entry;
  return sent;
}

export function withoutIds(queue: LogEntry[], ids: Set<string>): LogEntry[] {
  return queue.filter((entry) => !ids.has(entry.id));
}

export function errorParts(error: unknown): { message: string; stack: string | null; name: string } {
  if (error instanceof Error) {
    return { message: error.message, stack: error.stack ?? null, name: error.name };
  }
  return { message: typeof error === 'string' ? error : 'Unknown error', stack: null, name: 'NonError' };
}

export function formatLogLine(entry: LogEntry, appVersion: string): string {
  return JSON.stringify({ ...toSent(entry), appVersion });
}
