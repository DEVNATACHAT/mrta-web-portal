import { cfg } from '../config';
import { apiClient, makeUUID, type RequestOptions, type SSEHandlers } from './client';
import type { Role } from '../types/api';

export interface PageResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface ApiDatasetSummary {
  id: string;
  title: string;
  description?: string;
  category?: string;
  classification: 'public' | 'internal' | 'confidential' | 'secret';
  owner: { department: string; name?: string; user_id?: string | null };
  tags?: string[];
  quality_score: number | null;
  last_refreshed_at: string | null;
  my_access?: 'owner' | 'granted' | 'open' | 'requestable' | 'pending' | 'none';
}

export interface ApiDatasetDetail extends ApiDatasetSummary {
  source_format?: string;
  table_fqn?: string;
  version?: string;
  row_count: number | null;
  columns: {
    name: string;
    data_type: string;
    description?: string;
    nullable?: boolean;
    is_primary_key?: boolean;
    pii: boolean;
  }[];
  my_access_detail?: {
    level: string;
    can_preview: boolean;
    can_download: boolean;
    grant_id?: string | null;
    expires_at?: string | null;
    pending_request_id?: string | null;
  };
  updated_at: string;
}

export interface ApiDatasetPreview {
  dataset_id: string;
  columns: { name: string; data_type: string; pii: boolean }[];
  rows: (string | number | null)[][];
  row_count: number;
  limit: number;
  truncated: boolean;
  masked_columns: string[];
}

export interface ApiAccessRequest {
  id: string;
  dataset_id: string;
  dataset_title?: string;
  classification?: 'public' | 'internal' | 'confidential' | 'secret';
  requester: { id: string; username?: string; display_name?: string; department?: string };
  access_level: 'preview' | 'download';
  purpose: string;
  requested_duration_days: number;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'expired';
  reviewer?: { id: string; username?: string; display_name?: string; department?: string } | null;
  review_comment?: string | null;
  grant_id?: string | null;
  created_at: string;
  reviewed_at?: string | null;
}

export interface ApiAccessGrant {
  id: string;
  dataset_id: string;
  dataset_title?: string;
  user: { id: string; username?: string; display_name?: string };
  access_level: 'preview' | 'download';
  status: 'active' | 'expired' | 'revoked';
  request_id?: string | null;
  granted_at: string;
  expires_at: string;
  revoked_at?: string | null;
}

export interface ApiNotification {
  id: string;
  type: string;
  title: string;
  body?: string;
  link?: string | null;
  read_at?: string | null;
  created_at: string;
}

export interface ApiAiSession {
  id: string;
  title: string;
  message_count: number;
  created_at: string;
  last_message_at?: string | null;
  expires_at: string;
}

export interface ApiAiQuota {
  daily_token_limit: number;
  used_tokens: number;
  remaining_tokens: number;
  resets_at: string;
}

export interface ApiAdminUser {
  id: string;
  username: string;
  display_name?: string;
  email?: string;
  department?: string | null;
  roles: Role[];
  status: 'active' | 'disabled';
  last_login_at?: string | null;
  synced_at?: string | null;
}

export interface ApiAuditLog {
  id: string;
  occurred_at: string;
  actor: { id?: string; username?: string };
  action: string;
  resource_type: string;
  resource_id?: string | null;
  result: 'success' | 'denied' | 'error';
  ip?: string;
  request_id?: string;
  details?: Record<string, unknown>;
}

export interface ApiSettings {
  chatRetentionDays: number;
  aiDailyTokenQuota: number;
  previewRowLimit: number;
  guestTokenTtlSeconds: number;
  maintenanceMode: boolean;
  updated_at?: string;
  updated_by?: string;
}

/**
 * Typed HTTP adapters for all 35 OpenAPI endpoints served by mrta-api-service (Go).
 */
export const mrtaApi = {
  health: () => apiClient.get<{ status: string; version?: string; checks?: Record<string, string> }>('/health'),

  me: (opts?: RequestOptions) => apiClient.get<Record<string, unknown>>('/v1/me', opts),

  datasets: {
    list: (query?: { q?: string; category?: string; classification?: string; owner?: string; page?: number; page_size?: number }, opts?: RequestOptions) =>
      apiClient.get<PageResponse<ApiDatasetSummary>>('/v1/datasets', { ...opts, query }),
    get: (datasetId: string, opts?: RequestOptions) =>
      apiClient.get<ApiDatasetDetail>(`/v1/datasets/${encodeURIComponent(datasetId)}`, opts),
    lineage: (datasetId: string, depth = 2, opts?: RequestOptions) =>
      apiClient.get<Record<string, unknown>>(`/v1/datasets/${encodeURIComponent(datasetId)}/lineage`, { ...opts, query: { depth } }),
    preview: (datasetId: string, limit = 100, opts?: RequestOptions) =>
      apiClient.get<ApiDatasetPreview>(`/v1/datasets/${encodeURIComponent(datasetId)}/preview`, { ...opts, query: { limit } }),
    downloadUrl: (datasetId: string, format: 'csv' | 'xlsx' = 'csv') =>
      `${cfg.apiBaseUrl}/v1/datasets/${encodeURIComponent(datasetId)}/download?format=${format}`,
  },

  dashboards: {
    list: (q?: string, opts?: RequestOptions) =>
      apiClient.get<PageResponse<Record<string, unknown>>>('/v1/dashboards', { ...opts, query: { q } }),
    get: (dashboardId: string, opts?: RequestOptions) =>
      apiClient.get<Record<string, unknown>>(`/v1/dashboards/${encodeURIComponent(dashboardId)}`, opts),
    createGuestToken: (dashboardId: string, opts?: RequestOptions) =>
      apiClient.post<{ token: string; expires_at: string; superset_dashboard_uuid: string; superset_domain?: string }>(
        `/v1/dashboards/${encodeURIComponent(dashboardId)}/guest-token`,
        opts
      ),
  },

  access: {
    createRequest: (
      body: { dataset_id: string; access_level: 'preview' | 'download'; purpose: string; requested_duration_days: number },
      opts?: RequestOptions
    ) => apiClient.post<ApiAccessRequest>('/v1/access-requests', { ...opts, body, idempotencyKey: opts?.idempotencyKey ?? makeUUID() }),
    listRequests: (scope: 'mine' | 'to-review' = 'mine', status?: string, opts?: RequestOptions) =>
      apiClient.get<PageResponse<ApiAccessRequest>>('/v1/access-requests', { ...opts, query: { scope, status, page_size: 100 } }),
    getRequest: (id: string, opts?: RequestOptions) =>
      apiClient.get<ApiAccessRequest>(`/v1/access-requests/${encodeURIComponent(id)}`, opts),
    approve: (id: string, body?: { comment?: string; expires_at?: string; access_level?: 'preview' | 'download' }, opts?: RequestOptions) =>
      apiClient.post<{ request: ApiAccessRequest; grant: ApiAccessGrant }>(`/v1/access-requests/${encodeURIComponent(id)}/approve`, {
        ...opts,
        body: body ?? {},
        idempotencyKey: opts?.idempotencyKey ?? makeUUID(),
      }),
    reject: (id: string, comment: string, opts?: RequestOptions) =>
      apiClient.post<ApiAccessRequest>(`/v1/access-requests/${encodeURIComponent(id)}/reject`, { ...opts, body: { comment } }),
    listGrants: (status?: 'active' | 'expired' | 'revoked', opts?: RequestOptions) =>
      apiClient.get<PageResponse<ApiAccessGrant>>('/v1/access-grants', { ...opts, query: { status, page_size: 100 } }),
    revokeGrant: (id: string, opts?: RequestOptions) =>
      apiClient.delete<void>(`/v1/access-grants/${encodeURIComponent(id)}`, opts),
  },

  notifications: {
    list: (unread?: boolean, opts?: RequestOptions) =>
      apiClient.get<PageResponse<ApiNotification> & { unread_count: number }>('/v1/notifications', { ...opts, query: { unread, page_size: 50 } }),
    markRead: (id: string, opts?: RequestOptions) =>
      apiClient.post<void>(`/v1/notifications/${encodeURIComponent(id)}/read`, opts),
    markAllRead: (opts?: RequestOptions) =>
      apiClient.post<{ updated: number }>('/v1/notifications/read-all', opts),
  },

  ai: {
    createSession: (title?: string, opts?: RequestOptions) =>
      apiClient.post<ApiAiSession>('/v1/ai/sessions', { ...opts, body: title ? { title } : {}, idempotencyKey: opts?.idempotencyKey ?? makeUUID() }),
    listSessions: (opts?: RequestOptions) =>
      apiClient.get<PageResponse<ApiAiSession>>('/v1/ai/sessions', { ...opts, query: { page_size: 50 } }),
    getSession: (sessionId: string, opts?: RequestOptions) =>
      apiClient.get<ApiAiSession>(`/v1/ai/sessions/${encodeURIComponent(sessionId)}`, opts),
    deleteSession: (sessionId: string, opts?: RequestOptions) =>
      apiClient.delete<void>(`/v1/ai/sessions/${encodeURIComponent(sessionId)}`, opts),
    listMessages: (sessionId: string, opts?: RequestOptions) =>
      apiClient.get<PageResponse<Record<string, unknown>>>(`/v1/ai/sessions/${encodeURIComponent(sessionId)}/messages`, {
        ...opts,
        query: { page_size: 100 },
      }),
    sendMessageStream: (sessionId: string, body: { content: string; dataset_ids?: string[] }, handlers: SSEHandlers, opts?: RequestOptions) =>
      apiClient.streamSSE(`/v1/ai/sessions/${encodeURIComponent(sessionId)}/messages`, body, handlers, opts),
    getQuota: (opts?: RequestOptions) => apiClient.get<ApiAiQuota>('/v1/ai/quota', opts),
  },

  admin: {
    listUsers: (query?: { q?: string; role?: string; department?: string; status?: string }, opts?: RequestOptions) =>
      apiClient.get<PageResponse<ApiAdminUser>>('/v1/admin/users', { ...opts, query: { ...query, page_size: 100 } }),
    getUser: (userId: string, opts?: RequestOptions) =>
      apiClient.get<Record<string, unknown>>(`/v1/admin/users/${encodeURIComponent(userId)}`, opts),
    setUserRoles: (userId: string, roles: Role[], reason?: string, opts?: RequestOptions) =>
      apiClient.put<ApiAdminUser>(`/v1/admin/users/${encodeURIComponent(userId)}/roles`, { ...opts, body: { roles, reason } }),
    syncUsers: (opts?: RequestOptions) =>
      apiClient.post<{ created: number; updated: number; disabled: number; unchanged: number }>('/v1/admin/users/sync', {
        ...opts,
        idempotencyKey: opts?.idempotencyKey ?? makeUUID(),
      }),
    listRoles: (opts?: RequestOptions) =>
      apiClient.get<{ items: { name: Role; label?: string; max_classification?: string; user_count?: number }[] }>('/v1/admin/roles', opts),
    listAuditLogs: (query?: { actor?: string; action?: string; resource_type?: string; from?: string; to?: string }, opts?: RequestOptions) =>
      apiClient.get<PageResponse<ApiAuditLog>>('/v1/admin/audit-logs', { ...opts, query: { ...query, page_size: 100 } }),
    exportAuditCsv: (opts?: RequestOptions) =>
      apiClient.get<string>('/v1/admin/audit-logs', { ...opts, accept: 'text/csv' }),
    getSettings: (opts?: RequestOptions) => apiClient.get<ApiSettings>('/v1/admin/settings', opts),
    updateSettings: (body: Omit<ApiSettings, 'updated_at' | 'updated_by'>, opts?: RequestOptions) =>
      apiClient.put<ApiSettings>('/v1/admin/settings', { ...opts, body }),
  },

  voice: {
    summary: (query?: { period?: string; line?: string; topic?: string }, opts?: RequestOptions) =>
      apiClient.get<{
        period: string;
        line: string;
        topic: string;
        totalPosts: number;
        positivePct: number;
        neutralPct: number;
        negativePct: number;
        positiveCount: number;
        neutralCount: number;
        negativeCount: number;
      }>('/v1/voice/summary', { ...opts, query }),
    topics: (query?: { period?: string; line?: string; topic?: string }, opts?: RequestOptions) =>
      apiClient.get<{ items: Record<string, unknown>[]; total: number; period: string; line: string; topic: string }>(
        '/v1/voice/topics',
        { ...opts, query }
      ),
    patchTopic: (
      topicId: string,
      body: { categoryGroup?: string; confidence?: string; confidenceNote?: string; note?: string },
      opts?: RequestOptions
    ) => apiClient.patch<Record<string, unknown>>(`/v1/voice/topics/${encodeURIComponent(topicId)}`, { ...opts, body }),
  },
};

export const apiMode = cfg.apiMode;
