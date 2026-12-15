import { cfg } from '../config';
import { ProblemError } from './problem';
import type { Problem, Role } from '../types/api';

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  idempotencyKey?: string;
  signal?: AbortSignal;
  accept?: string;
  token?: string;
  demoRole?: Role | 'hr_owner';
}

export interface SSEHandlers {
  onMeta?: (data: { message_id: string; model: string }) => void;
  onStatus?: (data: { text: string }) => void;
  onSources?: (data: { dataset_id: string; title: string; classification: string; snippet?: string; doc_id: string }[]) => void;
  onToken?: (data: { text: string }) => void;
  onDone?: (data: { usage: { prompt_tokens: number; completion_tokens: number }; latency_ms: number }) => void;
  onError?: (data: { problem: Problem }) => void;
}

let activeDemoRole: Role | 'hr_owner' = 'admin';

export function setActiveDemoRole(role: Role | 'hr_owner'): void {
  activeDemoRole = role;
}

function buildQuery(query?: RequestOptions['query']): string {
  if (!query) return '';
  const params = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== '') params.set(k, String(v));
  });
  const s = params.toString();
  return s ? `?${s}` : '';
}

export function makeRequestId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `req-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `req-${Math.random().toString(16).slice(2, 10)}`;
}

export function makeUUID(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function toBackendDemoRole(role: Role | 'hr_owner'): string {
  // Backend demo adapter recognizes admin / data_owner / analyst / viewer / hr_owner
  return role === 'executive' ? 'analyst' : role;
}

function buildHeaders(requestId: string, opts: RequestOptions): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Request-Id': requestId,
    'Accept-Language': 'th',
    Accept: opts.accept ?? 'application/json',
  };
  if (opts.token) {
    headers.Authorization = `Bearer ${opts.token}`;
  } else {
    headers['X-Demo-Role'] = toBackendDemoRole(opts.demoRole ?? activeDemoRole);
  }
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;
  return headers;
}

async function parseErrorResponse(res: Response, requestId: string): Promise<ProblemError> {
  const contentType = res.headers.get('content-type') ?? '';
  let problem: Problem = {
    type: 'about:blank',
    title: `เกิดข้อผิดพลาด (${res.status})`,
    status: res.status,
    request_id: requestId,
  };
  if (contentType.includes('application/problem+json') || contentType.includes('application/json')) {
    try {
      problem = { ...problem, ...(await res.json()) };
    } catch {
      // fallback to synthesized problem
    }
  }
  const retryHeader = res.headers.get('retry-after');
  return new ProblemError(problem, requestId, retryHeader ? Number(retryHeader) : undefined);
}

async function request<T>(method: string, path: string, opts: RequestOptions = {}): Promise<T> {
  const requestId = makeRequestId();
  const headers = buildHeaders(requestId, opts);

  const res = await fetch(`${cfg.apiBaseUrl}${path}${buildQuery(opts.query)}`, {
    method,
    headers,
    signal: opts.signal,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  if (!res.ok) {
    throw await parseErrorResponse(res, requestId);
  }

  if (res.status === 204) return undefined as T;
  if (opts.accept === 'text/csv') return (await res.text()) as T;
  return (await res.json()) as T;
}

/**
 * Streams OpenAPI SSE events (`meta`, `sources`, `token`, `done`, `error`) via fetch + ReadableStream.
 * Supports cancellation via AbortController.signal.
 */
async function streamSSE(path: string, body: unknown, handlers: SSEHandlers, opts: RequestOptions = {}): Promise<void> {
  const requestId = makeRequestId();
  const headers = buildHeaders(requestId, { ...opts, body, accept: 'text/event-stream' });

  const res = await fetch(`${cfg.apiBaseUrl}${path}${buildQuery(opts.query)}`, {
    method: 'POST',
    headers,
    signal: opts.signal,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res, requestId);
  }
  if (!res.body) return;

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const dispatchBlock = (block: string) => {
    const lines = block.split('\n');
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      if (!line || line.startsWith(':')) continue; // ignore keepalive `: ping`
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length === 0) return;
    try {
      const parsed = JSON.parse(dataLines.join('\n'));
      switch (eventName) {
        case 'meta':
          handlers.onMeta?.(parsed);
          break;
        case 'status':
          handlers.onStatus?.(parsed);
          break;
        case 'sources':
          handlers.onSources?.(parsed);
          break;
        case 'token':
          handlers.onToken?.(parsed);
          break;
        case 'done':
          handlers.onDone?.(parsed);
          break;
        case 'error':
          handlers.onError?.(parsed);
          break;
      }
    } catch {
      // ignore malformed SSE chunk
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx = buffer.indexOf('\n\n');
    while (idx !== -1) {
      const block = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      dispatchBlock(block);
      idx = buffer.indexOf('\n\n');
    }
  }
  if (buffer.trim()) {
    dispatchBlock(buffer);
  }
}

export const apiClient = {
  get: <T>(path: string, opts?: RequestOptions) => request<T>('GET', path, opts),
  post: <T>(path: string, opts?: RequestOptions) => request<T>('POST', path, opts),
  put: <T>(path: string, opts?: RequestOptions) => request<T>('PUT', path, opts),
  patch: <T>(path: string, opts?: RequestOptions) => request<T>('PATCH', path, opts),
  delete: <T>(path: string, opts?: RequestOptions) => request<T>('DELETE', path, opts),
  streamSSE,
};
