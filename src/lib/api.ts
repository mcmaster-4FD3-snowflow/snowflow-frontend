import { supabase } from './supabase';

const apiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error('Missing EXPO_PUBLIC_API_URL. Add it to .env.local, then restart the dev server.');
}

const baseUrl = apiUrl.replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const pendingGets = new Map<string, Promise<unknown>>();

/** Calls the SnowFlow backend with the signed-in user's Supabase access token. */
export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  if (signal) {
    return requestGet<T>(path, signal);

  }

  const pending = pendingGets.get(path);

  if (pending) {
    return pending as Promise<T>;

  }

  const request = requestGet<T>(path);
  pendingGets.set(path, request);

  try {
    return await request;

  } finally {
    if (pendingGets.get(path) === request) {
      pendingGets.delete(path);

    }
  }
}

async function requestGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  // getSession() refreshes an expired access token before returning it.
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    throw new ApiError(401, 'Not signed in.');
  }

  const response = await fetch(`${baseUrl}${path}`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const body: unknown = await response.json();
      if (body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string') {
        detail = body.detail;
      }
    } catch {
      // Non-JSON error body; keep the status text.
    }
    throw new ApiError(response.status, detail);
  }

  return (await response.json()) as T;
}
