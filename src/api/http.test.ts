import { describe, expect, it, vi } from 'vitest';
import { ApiError, createHttpClient, isRetryableError } from './http';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('createHttpClient', () => {
  it('attaches the bearer token and parses JSON', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse(200, { ok: true }));
    const client = createHttpClient({
      baseUrl: 'http://api',
      fetchFn,
      getAccessToken: () => 'token-1',
      refreshTokens: vi.fn(),
      onSessionExpired: vi.fn(),
    });

    const result = await client.request<{ ok: boolean }>('GET', '/contacts');
    expect(result).toEqual({ ok: true });
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe('http://api/contacts');
    expect(init.headers.Authorization).toBe('Bearer token-1');
  });

  it('refreshes once on 401 and retries with the new token', async () => {
    let token = 'stale';
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(401, { message: 'Unauthorized' }))
      .mockResolvedValueOnce(jsonResponse(200, { fine: 1 }));
    const refreshTokens = vi.fn().mockImplementation(() => {
      token = 'fresh';
      return Promise.resolve(true);
    });

    const client = createHttpClient({
      baseUrl: 'http://api',
      fetchFn,
      getAccessToken: () => token,
      refreshTokens,
      onSessionExpired: vi.fn(),
    });

    const result = await client.request('GET', '/wagons');
    expect(result).toEqual({ fine: 1 });
    expect(refreshTokens).toHaveBeenCalledTimes(1);
    expect(fetchFn.mock.calls[1]![1].headers.Authorization).toBe('Bearer fresh');
  });

  it('expires the session when refresh fails', async () => {
    const onSessionExpired = vi.fn();
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse(401, {}));
    const client = createHttpClient({
      baseUrl: 'http://api',
      fetchFn,
      getAccessToken: () => 'x',
      refreshTokens: vi.fn().mockResolvedValue(false),
      onSessionExpired,
    });

    await expect(client.request('GET', '/contacts')).rejects.toThrow(ApiError);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('keeps the session when refresh fails for network reasons', async () => {
    const onSessionExpired = vi.fn();
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse(401, {}));
    const client = createHttpClient({
      baseUrl: 'http://api',
      fetchFn,
      getAccessToken: () => 'x',
      refreshTokens: vi.fn().mockRejectedValue(new TypeError('Network request failed')),
      onSessionExpired,
    });

    await expect(client.request('GET', '/contacts')).rejects.toThrow('Network request failed');
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('does not try to refresh for /auth endpoints', async () => {
    const refreshTokens = vi.fn();
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse(401, { message: 'bad login' }));
    const client = createHttpClient({
      baseUrl: 'http://api',
      fetchFn,
      getAccessToken: () => null,
      refreshTokens,
      onSessionExpired: vi.fn(),
    });

    await expect(client.request('POST', '/auth/login', {})).rejects.toThrow('bad login');
    expect(refreshTokens).not.toHaveBeenCalled();
  });

  it('shares a single refresh across concurrent 401s', async () => {
    let token = 'stale';
    let resolveRefresh: (v: boolean) => void = () => undefined;
    const refreshTokens = vi.fn().mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          resolveRefresh = (v) => {
            token = 'fresh';
            resolve(v);
          };
        }),
    );
    const fetchFn = vi.fn().mockImplementation((_url: string, init: RequestInit) => {
      const auth = (init.headers as Record<string, string>).Authorization;
      return Promise.resolve(
        auth === 'Bearer fresh' ? jsonResponse(200, { ok: 1 }) : jsonResponse(401, {}),
      );
    });

    const client = createHttpClient({
      baseUrl: 'http://api',
      fetchFn,
      getAccessToken: () => token,
      refreshTokens,
      onSessionExpired: vi.fn(),
    });

    const requests = Promise.all([
      client.request('GET', '/a'),
      client.request('GET', '/b'),
    ]);
    await new Promise((r) => setTimeout(r, 10));
    resolveRefresh(true);
    await requests;

    expect(refreshTokens).toHaveBeenCalledTimes(1);
  });

  it('maps error payload messages, including arrays', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(jsonResponse(400, { message: ['a required', 'b invalid'] }));
    const client = createHttpClient({
      baseUrl: 'http://api',
      fetchFn,
      getAccessToken: () => null,
      refreshTokens: vi.fn(),
      onSessionExpired: vi.fn(),
    });

    await expect(client.request('POST', '/auth/signup', {})).rejects.toThrow(
      'a required\nb invalid',
    );
  });
});

describe('isRetryableError', () => {
  it('keeps network failures and server-side errors pending', () => {
    expect(isRetryableError(new TypeError('Network request failed'))).toBe(true);
    expect(isRetryableError(new SyntaxError('Unexpected token <'))).toBe(true);
    expect(isRetryableError(new ApiError(500, 'Internal server error'))).toBe(true);
    expect(isRetryableError(new ApiError(502, 'Bad gateway'))).toBe(true);
    expect(isRetryableError(new ApiError(401, 'Session expired'))).toBe(true);
    expect(isRetryableError(new ApiError(429, 'Too many requests'))).toBe(true);
  });

  it('treats a request the server rejected as final', () => {
    expect(isRetryableError(new ApiError(400, 'amount must be positive'))).toBe(false);
    expect(isRetryableError(new ApiError(404, 'Wagon not found'))).toBe(false);
    expect(isRetryableError(new ApiError(409, 'Conflict'))).toBe(false);
  });
});

describe('request tracing', () => {
  it('sends a request id and client headers, and reports failures with it', async () => {
    const onFailure = vi.fn();
    const fetchFn = vi
      .fn()
      .mockResolvedValue(jsonResponse(400, { message: ['property bogus should not exist'] }));
    const client = createHttpClient({
      baseUrl: 'http://api',
      fetchFn,
      getAccessToken: () => 't',
      refreshTokens: vi.fn(),
      onSessionExpired: vi.fn(),
      newRequestId: () => 'req-00000001',
      clientHeaders: () => ({ 'X-App-Version': '1.0.0' }),
      onFailure,
    });

    const error = (await client
      .request('POST', '/wagons?x=1', { bogus: 1 })
      .catch((e: unknown) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.requestId).toBe('req-00000001');

    const [, init] = fetchFn.mock.calls[0]!;
    expect(init.headers['X-Request-Id']).toBe('req-00000001');
    expect(init.headers['X-App-Version']).toBe('1.0.0');
    expect(onFailure).toHaveBeenCalledWith({
      method: 'POST',
      path: '/wagons',
      status: 400,
      requestId: 'req-00000001',
      message: 'property bogus should not exist',
    });
  });

  it('reports network failures and rethrows the original error', async () => {
    const onFailure = vi.fn();
    const networkError = new TypeError('Network request failed');
    const client = createHttpClient({
      baseUrl: 'http://api',
      fetchFn: vi.fn().mockRejectedValue(networkError),
      getAccessToken: () => null,
      refreshTokens: vi.fn(),
      onSessionExpired: vi.fn(),
      newRequestId: () => 'req-00000002',
      onFailure,
    });

    await expect(client.request('GET', '/contacts')).rejects.toBe(networkError);
    expect(onFailure).toHaveBeenCalledWith(
      expect.objectContaining({ status: 0, path: '/contacts', requestId: 'req-00000002' }),
    );
  });

  it('keeps working when the failure reporter throws', async () => {
    const client = createHttpClient({
      baseUrl: 'http://api',
      fetchFn: vi.fn().mockResolvedValue(jsonResponse(500, { message: 'x' })),
      getAccessToken: () => null,
      refreshTokens: vi.fn(),
      onSessionExpired: vi.fn(),
      onFailure: () => {
        throw new Error('reporter broke');
      },
    });
    const error = (await client.request('GET', '/cash').catch((e: unknown) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(500);
  });
});
