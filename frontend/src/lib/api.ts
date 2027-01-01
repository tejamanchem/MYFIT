import { useEffect } from 'react';

const ORIGIN = ((import.meta as any).env?.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const API_BASE = `${ORIGIN}/api`;

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('myfit_token') : null;
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  baseUrl: ORIGIN || window.location.origin,
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: any) => request<T>(path, { method: 'POST', body: JSON.stringify(body ?? {}) }),
  put: <T>(path: string, body?: any) => request<T>(path, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  patch: <T>(path: string, body?: any) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body ?? {}) }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export function useLiveEvents(onEvent: (evt: { type: string; payload: any }) => void) {
  useEffect(() => {
    let es: EventSource | null = null;
    try {
      es = new EventSource(`${API_BASE}/events`);
      es.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          if (data.type && data.type !== 'connected') onEvent(data);
        } catch {
          // ignore malformed frames
        }
      };
    } catch {
      // SSE unavailable
    }
    return () => es?.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
