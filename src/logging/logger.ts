import { File, Paths } from 'expo-file-system';
import { AppState } from 'react-native';
import { resolveApiUrl } from '../api/config';
import type { RequestFailure } from '../api/http';
import { useAuthStore } from '../auth/store';
import { useNetworkStore } from '../offline/network';
import { appVersion, platformLabel } from '../utils/appInfo';
import { newClientId } from '../utils/id';
import {
  batchFor,
  errorParts,
  makeEntry,
  pushEntry,
  toSent,
  withoutIds,
  type LogDetails,
  type LogEntry,
  type LogLevel,
} from './entries';
import { saveLocalLog } from './localLogs';

const LOG_FILE = 'app-logs.json';
const FLUSH_DELAY_MS = 4000;
const RETRY_DELAY_MS = 60_000;

let queue: LogEntry[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;
let started = false;

export function clientHeaders(): Record<string, string> {
  return { 'X-App-Version': appVersion, 'X-Platform': platformLabel };
}

export function newRequestId(): string {
  return newClientId();
}

function logFile(): File {
  return new File(Paths.document, LOG_FILE);
}

function persist(): void {
  try {
    const file = logFile();
    if (!file.exists) file.create();
    file.writeSync(JSON.stringify(queue));
  } catch {
    return;
  }
}

async function hydrate(): Promise<void> {
  try {
    const file = logFile();
    if (!file.exists) return;
    const saved = JSON.parse(await file.text()) as unknown;
    if (!Array.isArray(saved)) return;
    let merged: LogEntry[] = [];
    for (const entry of [...(saved as LogEntry[]), ...queue]) merged = pushEntry(merged, entry);
    queue = merged;
    persist();
  } catch {
    persist();
  }
}

function scheduleFlush(delay: number): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushLogs();
  }, delay);
}

function write(
  level: LogLevel,
  event: string,
  message: string,
  extra?: { details?: LogDetails; requestId?: string | null; error?: unknown },
): void {
  try {
    const parts = extra?.error === undefined ? null : errorParts(extra.error);
    const user = useAuthStore.getState().user;
    const entry = makeEntry({
      id: newClientId(),
      level,
      event,
      message: message || parts?.message || event,
      at: new Date(),
      userId: user?.id ?? null,
      requestId: extra?.requestId,
      stack: parts?.stack,
      details: parts ? { errorName: parts.name, ...extra?.details } : extra?.details,
    });
    if (__DEV__) console.log(`[${level}] ${entry.event}: ${entry.message}`, entry.details ?? '');
    saveLocalLog(entry, user?.username ?? null, appVersion);
    queue = pushEntry(queue, entry);
    persist();
    scheduleFlush(FLUSH_DELAY_MS);
  } catch {
    return;
  }
}

export const log = {
  error: (event: string, message: string, extra?: Parameters<typeof write>[3]) =>
    write('error', event, message, extra),
  warn: (event: string, message: string, extra?: Parameters<typeof write>[3]) =>
    write('warn', event, message, extra),
  info: (event: string, message: string, extra?: Parameters<typeof write>[3]) =>
    write('info', event, message, extra),
};

export async function flushLogs(): Promise<void> {
  if (flushing || queue.length === 0) return;
  const { accessToken, user } = useAuthStore.getState();
  if (!accessToken || !user || !useNetworkStore.getState().online) return;
  const batch = batchFor(queue, user.id);
  if (batch.length === 0) return;

  flushing = true;
  try {
    const response = await fetch(`${resolveApiUrl()}/client-logs`, {
      method: 'POST',
      headers: {
        ...clientHeaders(),
        'Content-Type': 'application/json',
        'X-Request-Id': newRequestId(),
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ entries: batch.map(toSent) }),
    });
    if (response.ok || response.status === 400 || response.status === 413) {
      queue = withoutIds(queue, new Set(batch.map((entry) => entry.id)));
      persist();
      if (batchFor(queue, user.id).length > 0) scheduleFlush(FLUSH_DELAY_MS);
    } else {
      scheduleFlush(RETRY_DELAY_MS);
    }
  } catch {
    scheduleFlush(RETRY_DELAY_MS);
  } finally {
    flushing = false;
  }
}

export function reportApiFailure(failure: RequestFailure): void {
  if (failure.status === 401) return;
  const details = { method: failure.method, path: failure.path, status: failure.status };
  if (failure.status === 0) {
    if (!useNetworkStore.getState().online) return;
    log.warn('api_unreachable', failure.message, { details, requestId: failure.requestId });
    return;
  }
  const level: LogLevel = failure.status >= 500 ? 'error' : failure.status === 404 ? 'info' : 'warn';
  write(level, failure.status >= 500 ? 'api_failed' : 'api_rejected', failure.message, {
    details,
    requestId: failure.requestId,
  });
}

interface ErrorUtilsShape {
  getGlobalHandler: () => (error: unknown, isFatal?: boolean) => void;
  setGlobalHandler: (handler: (error: unknown, isFatal?: boolean) => void) => void;
}

function installGlobalHandler(): void {
  const errorUtils = (globalThis as { ErrorUtils?: ErrorUtilsShape }).ErrorUtils;
  if (!errorUtils) return;
  const previous = errorUtils.getGlobalHandler();
  errorUtils.setGlobalHandler((error, isFatal) => {
    log.error(isFatal ? 'js_crash' : 'js_error', '', {
      error,
      details: { fatal: Boolean(isFatal) },
    });
    previous(error, isFatal);
  });
}

export function startLogging(): void {
  if (started) return;
  started = true;
  installGlobalHandler();
  void hydrate().then(() => scheduleFlush(FLUSH_DELAY_MS));
  AppState.addEventListener('change', (state) => {
    if (state === 'active' || state === 'background') void flushLogs();
  });
  useAuthStore.subscribe((state, previous) => {
    if (state.accessToken && state.accessToken !== previous.accessToken) {
      scheduleFlush(FLUSH_DELAY_MS);
    }
  });
  useNetworkStore.subscribe((state, previous) => {
    if (state.online && !previous.online) scheduleFlush(FLUSH_DELAY_MS);
  });
}
