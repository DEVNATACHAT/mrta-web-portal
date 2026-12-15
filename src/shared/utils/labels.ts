import type { Classification, Role } from '../types/api';

export const ROLE_LABEL_TH: Record<Role, string> = {
  executive: 'ผู้บริหาร',
  admin: 'ผู้ดูแลระบบ',
  data_owner: 'เจ้าของข้อมูล',
  analyst: 'นักวิเคราะห์',
  viewer: 'ผู้ใช้งานทั่วไป',
};

export const CLASSIFICATION_LABEL_TH: Record<Classification, string> = {
  public: 'สาธารณะ',
  internal: 'ภายในองค์กร',
  confidential: 'ชั้นความลับ',
  secret: 'ลับมาก',
};

export const FORMAT_LABEL_TH: Record<string, string> = {
  Database: 'ฐานข้อมูล',
  Excel: 'ตารางข้อมูล (Excel)',
};

export const COLUMN_TYPE_TH: Record<string, string> = {
  Number: 'ตัวเลข',
  String: 'ข้อความ',
  Date: 'วันที่',
  Decimal: 'ทศนิยม',
};

export const AUDIT_ACTION_TH: Record<string, string> = {
  'ai.message': 'ถามผู้ช่วย AI',
  'dataset.preview': 'ดูตัวอย่างชุดข้อมูล',
  'dataset.download': 'ดาวน์โหลดชุดข้อมูล',
  'access_request.create': 'ยื่นคำขอสิทธิ์',
  'access_request.approve': 'อนุมัติคำขอสิทธิ์',
  'access_request.reject': 'ปฏิเสธคำขอสิทธิ์',
  'access_grant.revoke': 'เพิกถอนสิทธิ์',
  'dashboard.guest_token': 'เปิดดูแดชบอร์ด',
  'user.role_change': 'ปรับเปลี่ยนบทบาทผู้ใช้',
  'admin.keycloak_sync': 'ซิงก์รายชื่อผู้ใช้',
  'settings.update': 'ปรับปรุงการตั้งค่าระบบ',
  'voice_analytics.reclassify': 'แก้ไขหมวดหมู่เสียงผู้ใช้บริการ',
};

export function roleLabel(role: Role): string {
  return ROLE_LABEL_TH[role] ?? role;
}

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_TH[action] ?? action;
}
