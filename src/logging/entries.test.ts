import { describe, expect, it } from 'vitest';
import {
  MAX_BATCH,
  MAX_QUEUE,
  batchFor,
  cleanDetails,
  errorParts,
  formatLogLine,
  makeEntry,
  pushEntry,
  toSent,
  withoutIds,
  type LogEntry,
  type LogLevel,
} from './entries';

let counter = 0;
function entry(level: LogLevel = 'warn', userId: string | null = 'u1'): LogEntry {
  counter += 1;
  return makeEntry({
    id: `id-${counter}`,
    level,
    event: 'test_event',
    message: 'm',
    at: new Date('2026-12-04T10:00:00Z'),
    userId,
  });
}

describe('makeEntry', () => {
  it('builds a clean entry', () => {
    const built = makeEntry({
      id: 'a',
      level: 'error',
      event: 'draft_rejected',
      message: 'x'.repeat(600),
      at: new Date('2026-12-04T10:00:00Z'),
      userId: 'u1',
      requestId: 'req-12345678',
      stack: 's'.repeat(5000),
      details: { status: 400, kind: 'wagon' },
    });
    expect(built.message).toHaveLength(500);
    expect(built.stack).toHaveLength(4000);
    expect(built.requestId).toBe('req-12345678');
    expect(built.details).toEqual({ status: 400, kind: 'wagon' });
    expect(built.at).toBe('2026-12-04T10:00:00.000Z');
  });

  it('rejects malformed events and request ids', () => {
    const built = makeEntry({
      id: 'a',
      level: 'warn',
      event: 'Bad Event',
      message: '',
      at: new Date(),
      userId: null,
      requestId: 'bad id',
    });
    expect(built.event).toBe('invalid_event');
    expect(built.message).toBe('invalid_event');
    expect(built.requestId).toBeUndefined();
  });
});

describe('cleanDetails', () => {
  it('drops secrets, odd keys and undefined values', () => {
    expect(
      cleanDetails({
        password: 'x',
        refreshToken: 'x',
        phone: '+994',
        'bad key': 1,
        missing: undefined,
        ok: 'yes',
        n: Number.POSITIVE_INFINITY,
      }),
    ).toEqual({ ok: 'yes', n: null });
  });

  it('returns undefined when nothing survives', () => {
    expect(cleanDetails({ token: 'x' })).toBeUndefined();
  });
});

describe('queue', () => {
  it('caps the queue, dropping info entries before warnings and errors', () => {
    let queue: LogEntry[] = [entry('info')];
    for (let i = 0; i < MAX_QUEUE; i += 1) queue = pushEntry(queue, entry('error'));
    expect(queue).toHaveLength(MAX_QUEUE);
    expect(queue.every((item) => item.level === 'error')).toBe(true);

    queue = pushEntry(queue, entry('error'));
    expect(queue).toHaveLength(MAX_QUEUE);
  });

  it('only sends entries of the signed-in user or from before sign-in', () => {
    const queue = [entry('warn', 'u1'), entry('warn', 'u2'), entry('warn', null)];
    expect(batchFor(queue, 'u1').map((item) => item.userId)).toEqual(['u1', null]);
  });

  it('limits a batch and removes sent entries', () => {
    let queue: LogEntry[] = [];
    for (let i = 0; i < MAX_BATCH + 5; i += 1) queue = pushEntry(queue, entry());
    const batch = batchFor(queue, 'u1');
    expect(batch).toHaveLength(MAX_BATCH);
    expect(withoutIds(queue, new Set(batch.map((item) => item.id)))).toHaveLength(5);
  });

  it('strips local fields before sending', () => {
    const sent = toSent(entry());
    expect(sent).not.toHaveProperty('id');
    expect(sent).not.toHaveProperty('userId');
  });
});

describe('errorParts', () => {
  it('reads errors and non-errors', () => {
    const parts = errorParts(new TypeError('boom'));
    expect(parts.message).toBe('boom');
    expect(parts.name).toBe('TypeError');
    expect(errorParts('plain').message).toBe('plain');
    expect(errorParts(42).message).toBe('Unknown error');
  });
});

describe('formatLogLine', () => {
  it('writes one JSON line without local ids, with the app version', () => {
    const line = formatLogLine(entry('warn', 'u1'), '1.2.3');
    expect(line).not.toContain('\n');
    const parsed = JSON.parse(line) as Record<string, unknown>;
    expect(parsed).toMatchObject({ level: 'warn', event: 'test_event', appVersion: '1.2.3' });
    expect(parsed).not.toHaveProperty('id');
    expect(parsed).not.toHaveProperty('userId');
  });
});
