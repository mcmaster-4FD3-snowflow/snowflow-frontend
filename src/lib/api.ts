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
    return authenticatedRequest<T>(path, { method: 'GET', signal });
  }

  const pending = pendingGets.get(path);

  if (pending) {
    return pending as Promise<T>;
  }

  const request = authenticatedRequest<T>(path, { method: 'GET' });
  pendingGets.set(path, request);

  try {
    return await request;
  } finally {
    if (pendingGets.get(path) === request) {
      pendingGets.delete(path);
    }
  }
}

export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return authenticatedRequest<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  return authenticatedRequest<T>(path, {
    method: 'PATCH',
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
}

export function apiPatchFormData<T>(path: string, body: FormData): Promise<T> {
  return authenticatedRequest<T>(path, { method: 'PATCH', body });
}

export function apiDelete<T>(path: string): Promise<T> {
  return authenticatedRequest<T>(path, { method: 'DELETE' });
}

async function authenticatedRequest<T>(path: string, init: RequestInit): Promise<T> {
  // getSession() refreshes an expired access token before returning it.
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    throw new ApiError(401, 'Not signed in.');
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...init.headers,
      Authorization: `Bearer ${token}`,
    },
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

  return (await parseSuccessBody<T>(response)) as T;
}

async function parseSuccessBody<T>(response: Response): Promise<T> {
  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    return undefined as T;
  }

  const text = await response.text();
  if (text === '') {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}
