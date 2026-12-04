import { getTranslations } from '../i18n';


export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly requestId: string | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface RequestFailure {
  method: string;
  path: string;
  status: number;
  requestId: string;
  message: string;
}

const RETRYABLE_STATUSES = new Set([401, 408, 429]);

export function isRetryableError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true;
  return error.status >= 500 || RETRYABLE_STATUSES.has(error.status);
}

export interface HttpClientDeps {
  baseUrl: string;
  fetchFn?: typeof fetch;
  getAccessToken: () => string | null;
  refreshTokens: () => Promise<boolean>;
  onSessionExpired: () => void;
  newRequestId?: () => string;
  clientHeaders?: () => Record<string, string>;
  onFailure?: (failure: RequestFailure) => void;
}

export interface HttpClient {
  request<T>(method: string, path: string, body?: unknown): Promise<T>;
}

function extractMessage(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const message = (payload as { message?: unknown }).message;
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) return message.filter((m) => typeof m === 'string').join('\n');
  return null;
}

function pathOnly(path: string): string {
  return path.split('?')[0] ?? path;
}

export function createHttpClient(deps: HttpClientDeps): HttpClient {
  const fetchFn = deps.fetchFn ?? fetch;
  let refreshInFlight: Promise<boolean> | null = null;

  function report(failure: RequestFailure): void {
    try {
      deps.onFailure?.(failure);
    } catch {
      return;
    }
  }

  async function doFetch(
    method: string,
    path: string,
    requestId: string,
    body?: unknown,
  ): Promise<Response> {
    const headers: Record<string, string> = {
      ...deps.clientHeaders?.(),
      'Content-Type': 'application/json',
    };
    if (requestId) headers['X-Request-Id'] = requestId;
    const token = deps.getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    try {
      return await fetchFn(`${deps.baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (error) {
      report({
        method,
        path: pathOnly(path),
        status: 0,
        requestId,
        message: error instanceof Error ? error.message : 'Network request failed',
      });
      throw error;
    }
  }

  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    let requestId = deps.newRequestId?.() ?? '';
    let response = await doFetch(method, path, requestId, body);

    if (response.status === 401 && !path.startsWith('/auth/')) {
      refreshInFlight ??= deps.refreshTokens().finally(() => {
        refreshInFlight = null;
      });
      const refreshed = await refreshInFlight;
      if (!refreshed) {
        deps.onSessionExpired();
        throw new ApiError(401, getTranslations().errors.sessionExpired);
      }
      requestId = deps.newRequestId?.() ?? '';
      response = await doFetch(method, path, requestId, body);
    }

    if (response.status === 204) return undefined as T;

    const text = await response.text();
    let payload: unknown;
    try {
      payload = text ? JSON.parse(text) : undefined;
    } catch (error) {
      report({
        method,
        path: pathOnly(path),
        status: response.status,
        requestId,
        message: 'Response was not JSON',
      });
      throw error;
    }

    if (!response.ok) {
      const serverMessage = extractMessage(payload);
      report({
        method,
        path: pathOnly(path),
        status: response.status,
        requestId,
        message: serverMessage ?? `HTTP ${response.status}`,
      });
      throw new ApiError(
        response.status,
        serverMessage ?? getTranslations().errors.requestFailed(response.status),
        requestId || null,
      );
    }
    return payload as T;
  }

  return { request };
}
