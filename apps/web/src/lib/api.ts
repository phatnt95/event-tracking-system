import { TokenResponse } from '@baby-tracker/shared-types';

// NEXT_PUBLIC_* values are embedded in the browser bundle during `next build`.
// Set this to the public Railway API URL when deploying (for example,
// https://api-production-xxxx.up.railway.app/api).
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

let refreshPromise: Promise<TokenResponse | null> | null = null;

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function clearAuthAndRedirect(): void {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
    window.location.href = '/login';
  }
}

function buildApiError(status: number, errorData: unknown): ApiError {
  const errorPayload =
    typeof errorData === 'object' && errorData !== null && 'error' in errorData
      ? errorData.error
      : undefined;
  const err: Record<string, unknown> =
    typeof errorPayload === 'object' && errorPayload !== null
      ? (errorPayload as Record<string, unknown>)
      : {};
  return new ApiError(
    typeof err.statusCode === 'number' ? err.statusCode : status,
    typeof err.message === 'string' ? err.message : 'An error occurred',
    typeof err.code === 'string' ? err.code : undefined,
  );
}

function getNonJsonErrorMessage(status: number): string {
  if (status === 503 || status === 504) {
    return 'Service is temporarily unavailable. Please try again shortly.';
  }
  if (status >= 500) {
    return 'Server error occurred. Please try again later.';
  }
  if (status === 404) {
    return 'Requested resource was not found.';
  }
  if (status === 401 || status === 403) {
    return 'You are not authorized to perform this action.';
  }
  return 'An unexpected error occurred. Please try again.';
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let errorData: unknown;
  try {
    errorData = await response.json();
  } catch {
    return new ApiError(response.status, getNonJsonErrorMessage(response.status));
  }
  return buildApiError(response.status, errorData);
}

async function performFetch(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(
      0,
      'Unable to connect to the server. Please check your connection and try again.',
      'NETWORK_ERROR',
    );
  }
}

async function refreshAccessToken(): Promise<TokenResponse | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) {
    return null;
  }

  refreshPromise = (async () => {
    try {
      const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!refreshRes.ok) {
        return null;
      }

      const refreshData = await refreshRes.json();
      const newTokens: TokenResponse = refreshData.data;
      localStorage.setItem('accessToken', newTokens.accessToken);
      localStorage.setItem('refreshToken', newTokens.refreshToken);
      return newTokens;
    } catch (e) {
      console.error('Auto-refresh token failed', e);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

  const headers = new Headers(options.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await performFetch(url, { ...options, headers });

  if (!response.ok) {
    // Check if token is unauthorized and attempt single-flight RTR refresh
    if (response.status === 401 && typeof window !== 'undefined') {
      if (endpoint !== '/auth/refresh') {
        const newTokens = await refreshAccessToken();
        if (newTokens) {
          headers.set('Authorization', `Bearer ${newTokens.accessToken}`);
          const retryRes = await performFetch(url, { ...options, headers });
          if (retryRes.ok) {
            const retryData = await retryRes.json();
            return retryData.data;
          }
          if (retryRes.status === 401 || (endpoint === '/auth/me' && retryRes.status === 403)) {
            clearAuthAndRedirect();
          }
          throw await parseErrorResponse(retryRes);
        }
      }

      clearAuthAndRedirect();
    } else if (
      typeof window !== 'undefined' &&
      endpoint === '/auth/me' &&
      response.status === 403
    ) {
      clearAuthAndRedirect();
    }

    throw await parseErrorResponse(response);
  }

  const resJson = await response.json();
  return resJson.data;
}
