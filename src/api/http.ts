import { getTranslations } from '../i18n';


export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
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

export function createHttpClient(deps: HttpClientDeps): HttpClient {
  const fetchFn = deps.fetchFn ?? fetch;
  let refreshInFlight: Promise<boolean> | null = null;

  async function doFetch(method: string, path: string, body?: unknown): Promise<Response> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = deps.getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    return fetchFn(`${deps.baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    let response = await doFetch(method, path, body);

    if (response.status === 401 && !path.startsWith('/auth/')) {
      refreshInFlight ??= deps.refreshTokens().finally(() => {
        refreshInFlight = null;
      });
      const refreshed = await refreshInFlight;
      if (!refreshed) {
        deps.onSessionExpired();
        throw new ApiError(401, getTranslations().errors.sessionExpired);
      }
      response = await doFetch(method, path, body);
    }

    if (response.status === 204) return undefined as T;

    const text = await response.text();
    const payload: unknown = text ? JSON.parse(text) : undefined;

    if (!response.ok) {
      throw new ApiError(
        response.status,
        extractMessage(payload) ?? getTranslations().errors.requestFailed(response.status),
      );
    }
    return payload as T;
  }

  return { request };
}
