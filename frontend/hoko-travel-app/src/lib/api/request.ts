const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(
    /\/$/,
    '',
  ) || '/api/v1';

const TOKEN_STORAGE_KEY = 'hoko_travel_token';
const BUSINESS_STORAGE_KEY = 'hoko_travel_business_id';

type UnauthorizedListener = (message: string) => void;
let unauthorizedListener: UnauthorizedListener | null = null;

export function onUnauthorized(listener: UnauthorizedListener | null): void {
  unauthorizedListener = listener;
}

export type ApiCallOptions = { signal?: AbortSignal }

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredBusinessId(): string | null {
  return localStorage.getItem(BUSINESS_STORAGE_KEY);
}

export function setStoredSession(
  token: string | null,
  businessId: string | null,
): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
  if (businessId) {
    localStorage.setItem(BUSINESS_STORAGE_KEY, businessId);
  } else {
    localStorage.removeItem(BUSINESS_STORAGE_KEY);
  }
}

export async function request<T>(
  path: string,
  options: RequestInit & { skipUnauthorizedNotify?: boolean } = {},
): Promise<T> {
  const token = getStoredToken();
  const businessId = getStoredBusinessId();

  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (businessId) {
    headers.set('x-business-id', businessId);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch (err) {
    if (options.signal?.aborted) {
      throw err;
    }
    throw new ApiError(
      0,
      'Network error: unable to reach the Hoko Travel API server.',
      { cause: err },
    );
  }

  const payload = (await res.json().catch(() => null)) as
    | { success: true; data: T }
    | { success: false; message?: string | string[]; error?: string }
    | null;

  if (!res.ok || !payload || !('success' in payload) || !payload.success) {
    const rawMessage =
      payload && 'message' in payload ? payload.message : undefined;
    const message = Array.isArray(rawMessage)
      ? rawMessage.join(', ')
      : rawMessage || `Request failed with status ${res.status}`;

    if (res.status === 401 && !options.skipUnauthorizedNotify && token) {
      unauthorizedListener?.(message);
    }

    throw new ApiError(res.status, message);
  }

  return payload.data;
}
