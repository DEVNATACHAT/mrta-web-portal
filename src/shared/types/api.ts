export type Role = 'executive' | 'viewer' | 'analyst' | 'data_owner' | 'admin';

export type Classification = 'public' | 'internal' | 'confidential' | 'secret';

export type AccessLevel = 'owner' | 'granted' | 'open' | 'requestable' | 'pending' | 'none';

export interface Me {
  id: string;
  username: string;
  name: string;
  initials: string;
  email: string;
  department: string;
  departmentCode: string;
  roles: Role[];
  status: 'active' | 'disabled';
  permissions: {
    ai_enabled: boolean;
    can_review_requests: boolean;
    can_manage_admin: boolean;
    can_download: boolean;
  };
}

export interface DatasetColumn {
  name: string;
  type: 'Number' | 'String' | 'Date' | 'Decimal';
  description: string;
  pii: boolean;
  pk?: boolean;
}

export interface QualityDimensions {
  completeness: number;
  validity: number;
  consistency: number;
  timeliness: number;
  uniqueness: number;
}

export interface LineageNode {
  id: string;
  layer: 'ต้นทาง' | 'Bronze' | 'Silver' | 'Gold' | 'Dashboard';
  name: string;
  datasetId?: string;
  current?: boolean;
  restricted?: boolean;
}

export interface Dataset {
  id: string;
  dataset_no: number;
  title_th: string;
  description: string;
  category: string;
  owner: string;
  classification: Classification;
  format: 'Database' | 'Excel';
  refresh: 'daily' | 'monthly' | 'quarterly' | 'yearly' | 'on_change';
  updated_at: string;
  row_count: number;
  column_count: number;
  pii_columns: string[];
  pk?: string;
  tags: string[];
  quality_score: number;
  quality_dimensions: QualityDimensions;
  columns: DatasetColumn[];
  preview_rows: Record<string, string | number>[];
  lineage: LineageNode[];
  used_in_dashboard?: string;
  ai_eligible: boolean;
}

export interface MyDatasetAccess {
  level: AccessLevel;
  can_preview: boolean;
  can_download: boolean;
  pii_masked: boolean;
  grant_ref?: string;
  expires_at?: string;
}

export type CatalogCategory =
  | 'จำนวนผู้โดยสาร'
  | 'การเดินรถและคุณภาพบริการ'
  | 'รายได้และค่าโดยสาร'
  | 'ลูกค้าและโครงการตามแผน'
  | 'กฎหมายและการจัดซื้อจัดจ้าง'
  | 'โครงการ สถานี และอาคาร'
  | 'บุคลากรและโครงสร้างองค์กร';

export interface DashboardItem {
  id: string;
  title: string;
  category: CatalogCategory;
  owner: string;
  updated_at: string;
  classification: Classification;
  dataset_ids: string[];
  min_role?: Role[];
  last_opened?: string;
}

export interface GuestTokenResponse {
  token: string;
  superset_dashboard_uuid: string;
  superset_domain: string;
  expires_at: string;
  ttl_seconds: number;
}

export type AccessRequestStatus = 'pending' | 'approved' | 'rejected';

export interface AccessRequest {
  id: string;
  dataset_id: string;
  dataset_title: string;
  classification: Classification;
  requester_id: string;
  requester_name: string;
  requester_role: Role;
  requester_dept: string;
  owner_dept: string;
  access_level: 'preview' | 'download' | 'pii';
  requested_duration_days: number;
  purpose: string;
  status: AccessRequestStatus;
  created_at: string;
  reviewed_by?: string;
  reviewed_at?: string;
  review_comment?: string;
  expires_at?: string;
}

export interface AccessGrant {
  id: string;
  request_id: string;
  dataset_id: string;
  dataset_title: string;
  classification: Classification;
  user_id: string;
  user_name: string;
  access_level: 'preview' | 'download' | 'pii';
  status: 'active' | 'expired' | 'revoked';
  granted_at: string;
  expires_at: string;
}

export interface PortalNotification {
  id: string;
  title: string;
  body: string;
  time_label: string;
  created_at: string;
  unread: boolean;
  link: string;
  type: 'approval' | 'request' | 'dataset' | 'quality' | 'dashboard';
}

export interface AiSource {
  dataset_id: string;
  title: string;
  classification: Classification;
  snippet: string;
}

export interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  sources?: AiSource[];
  status?: 'completed' | 'streaming' | 'cancelled' | 'error';
  model?: string;
}

export interface AiSession {
  id: string;
  title: string;
  group: 'วันนี้' | '7 วันที่ผ่านมา' | 'ก่อนหน้านี้';
  updated_label: string;
  source_count: number;
  messages: AiMessage[];
}

export interface AiQuota {
  used: number;
  limit: number;
  resets_at: string;
}

export interface AdminUser {
  id: string;
  name: string;
  initials: string;
  email: string;
  department: string;
  roles: Role[];
  status: 'active' | 'disabled';
  last_login: string;
}

export interface RoleSummary {
  name: Role;
  description: string;
  max_classification: Classification;
  user_count: number;
}

export interface AuditLogEntry {
  id: string;
  occurred_at: string;
  actor: string;
  action: string;
  resource: string;
  resource_type: 'dataset' | 'ai' | 'access_request' | 'dashboard' | 'user' | 'settings';
  result: string;
  result_code: number;
  ip: string;
  request_id: string;
  details: Record<string, unknown>;
}

export interface SystemSettings {
  chatRetentionDays: number;
  aiQuotaPerUserPerDay: number;
  previewRowLimit: number;
  guestTokenTtlSeconds: number;
  maintenanceMode: boolean;
  updated_at: string;
  updated_by: string;
}

export interface Problem {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  request_id?: string;
  errors?: { field: string; code?: string; message: string }[];
}
