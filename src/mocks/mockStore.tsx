import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import type {
  AccessGrant,
  AccessRequest,
  AdminUser,
  AiMessage,
  AiQuota,
  AiSession,
  AiSource,
  AuditLogEntry,
  Dataset,
  Me,
  MyDatasetAccess,
  PortalNotification,
  Role,
  RoleSummary,
  SystemSettings,
} from '../shared/types/api';
import { INITIAL_DATASETS } from './catalogData';
import { makeRequestId } from '../shared/api/client';
import { cfg } from '../shared/config';
import { mrtaApi } from '../shared/api/registry';
import { useAuth } from '../auth/AuthContext';

export const DEMO_PERSONAS: Record<Role, Me> = {
  executive: {
    id: 'u-executive',
    username: 'wichai.p',
    name: 'วิชัย ประเสริฐศักดิ์',
    initials: 'วป',
    email: 'wichai.p@mrta.go.th',
    department: 'สำนักงานผู้ว่าการ',
    departmentCode: 'ผวก.',
    roles: ['executive'],
    status: 'active',
    permissions: {
      ai_enabled: true,
      can_review_requests: false,
      can_manage_admin: false,
      can_download: true,
    },
  },
  admin: {
    id: 'u-admin',
    username: 'siriporn.s',
    name: 'ศิริพร แสงทอง',
    initials: 'ศส',
    email: 'siriporn.s@mrta.go.th',
    department: 'ฝ่ายเทคโนโลยีสารสนเทศ',
    departmentCode: 'ฝทส.',
    roles: ['admin', 'data_owner', 'analyst'],
    status: 'active',
    permissions: {
      ai_enabled: true,
      can_review_requests: true,
      can_manage_admin: true,
      can_download: true,
    },
  },
  data_owner: {
    id: 'u-owner',
    username: 'prasert.i',
    name: 'ประเสริฐ อินทร์แก้ว',
    initials: 'ปอ',
    email: 'prasert.i@mrta.go.th',
    department: 'ฝ่ายปฏิบัติการ',
    departmentCode: 'ฝปก.',
    roles: ['data_owner', 'analyst'],
    status: 'active',
    permissions: {
      ai_enabled: true,
      can_review_requests: true,
      can_manage_admin: false,
      can_download: true,
    },
  },
  analyst: {
    id: 'u-analyst',
    username: 'natee.s',
    name: 'นที สมใจ',
    initials: 'นส',
    email: 'natee.s@mrta.go.th',
    department: 'ฝ่ายเทคโนโลยีสารสนเทศ',
    departmentCode: 'ฝทส.',
    roles: ['analyst'],
    status: 'active',
    permissions: {
      ai_enabled: true,
      can_review_requests: false,
      can_manage_admin: false,
      can_download: true,
    },
  },
  viewer: {
    id: 'u-viewer',
    username: 'thanakorn.w',
    name: 'ธนกร วงศ์ใหญ่',
    initials: 'ธว',
    email: 'thanakorn.w@mrta.go.th',
    department: 'ฝ่ายรายได้',
    departmentCode: 'ฝรด.',
    roles: ['viewer'],
    status: 'active',
    permissions: {
      ai_enabled: false,
      can_review_requests: false,
      can_manage_admin: false,
      can_download: false,
    },
  },
};

const INITIAL_REQUESTS: AccessRequest[] = [
  {
    id: 'AR-2569-0158',
    dataset_id: 'ridership.purple_line_station_yearly',
    dataset_title: 'ข้อมูลจำนวนผู้โดยสารโครงการรถไฟฟ้าสายสีม่วง แยกรายสถานี',
    classification: 'confidential',
    requester_id: 'u-supawadee',
    requester_name: 'สุภาวดี กิตติวงศ์',
    requester_role: 'analyst',
    requester_dept: 'ฝพร.',
    owner_dept: 'ฝปก.',
    access_level: 'preview',
    requested_duration_days: 90,
    purpose: 'ใช้วิเคราะห์ความหนาแน่นผู้โดยสารรายสถานี เพื่อวางแผนพื้นที่เช่าเชิงพาณิชย์ ปีงบประมาณ 2570',
    status: 'pending',
    created_at: '14 ธ.ค. 2569 14:20 น.',
  },
  {
    id: 'AR-2569-0157',
    dataset_id: 'ridership.blue_line_station_yearly',
    dataset_title: 'ข้อมูลจำนวนผู้โดยสารโครงการรถไฟฟ้าสายสีน้ำเงิน แยกรายสถานี',
    classification: 'confidential',
    requester_id: 'u-viewer',
    requester_name: 'ธนกร วงศ์ใหญ่',
    requester_role: 'viewer',
    requester_dept: 'ฝรด.',
    owner_dept: 'ฝปก.',
    access_level: 'preview',
    requested_duration_days: 90,
    purpose: 'ประกอบการประมาณการรายได้ค่าโดยสารและปริมาณผู้โดยสารสถานีหลัก',
    status: 'pending',
    created_at: '14 ธ.ค. 2569 11:05 น.',
  },
  {
    id: 'AR-2569-0153',
    dataset_id: 'operations.blue_line_punctuality',
    dataset_title: 'ข้อมูลความตรงต่อเวลาในการให้บริการของรถไฟฟ้าสายสีชมพู',
    classification: 'internal',
    requester_id: 'u-pimchanok',
    requester_name: 'พิมพ์ชนก รัตนพงศ์',
    requester_role: 'analyst',
    requester_dept: 'ฝนย.',
    owner_dept: 'ฝปก.',
    access_level: 'download',
    requested_duration_days: 60,
    purpose: 'สรุป KPI คุณภาพการให้บริการรายไตรมาสส่งคณะกรรมการบริหาร',
    status: 'pending',
    created_at: '13 ธ.ค. 2569 16:40 น.',
  },
  {
    id: 'AR-2569-0149',
    dataset_id: 'ridership.yellow_line_daily',
    dataset_title: 'ข้อมูลจำนวนเที่ยวเดินรถไฟฟ้าสายสีเหลือง',
    classification: 'internal',
    requester_id: 'u-anucha',
    requester_name: 'อนุชา พูลสวัสดิ์',
    requester_role: 'analyst',
    requester_dept: 'ฝพค.',
    owner_dept: 'ฝปก.',
    access_level: 'download',
    requested_duration_days: 30,
    purpose: 'พัฒนาแบบจำลองคาดการณ์ความถี่ขบวนรถช่วงเร่งด่วน',
    status: 'pending',
    created_at: '12 ธ.ค. 2569 10:15 น.',
  },
  {
    id: 'AR-2569-0144',
    dataset_id: 'ridership.blue_line_station_yearly',
    dataset_title: 'ข้อมูลจำนวนผู้โดยสารโครงการรถไฟฟ้าสายสีน้ำเงิน แยกรายสถานี',
    classification: 'confidential',
    requester_id: 'u-kitti',
    requester_name: 'กิตติ สุขเกษม',
    requester_role: 'analyst',
    requester_dept: 'ฝจบ.',
    owner_dept: 'ฝปก.',
    access_level: 'preview',
    requested_duration_days: 90,
    purpose: 'ประเมินขนาดสัญญาบำรุงรักษาระบบจัดเก็บค่าโดยสารอัตโนมัติ',
    status: 'pending',
    created_at: '11 ธ.ค. 2569 09:30 น.',
  },
  {
    id: 'AR-2569-0141',
    dataset_id: 'hr.employees',
    dataset_title: 'ข้อมูลบุคลากร แยกตามสังกัด',
    classification: 'confidential',
    requester_id: 'u-analyst',
    requester_name: 'นที สมใจ',
    requester_role: 'analyst',
    requester_dept: 'ฝทส.',
    owner_dept: 'ฝทบ.',
    access_level: 'preview',
    requested_duration_days: 90,
    purpose: 'จัดทำรายงานโครงสร้างกำลังคนด้านไอที (ไม่ต้องการข้อมูล PII)',
    status: 'approved',
    created_at: '10 ธ.ค. 2569 13:15 น.',
    reviewed_by: 'มาลี ทองดี',
    reviewed_at: '10 ธ.ค. 2569 16:00 น.',
    review_comment: 'อนุมัติแบบปกปิดคอลัมน์ PII ตามนโยบาย PDPA',
    expires_at: '14 มี.ค. 2570',
  },
  {
    id: 'AR-2569-0136',
    dataset_id: 'ridership.purple_line_station_yearly',
    dataset_title: 'ข้อมูลจำนวนผู้โดยสารโครงการรถไฟฟ้าสายสีม่วง แยกรายสถานี',
    classification: 'confidential',
    requester_id: 'u-analyst',
    requester_name: 'นที สมใจ',
    requester_role: 'analyst',
    requester_dept: 'ฝทส.',
    owner_dept: 'ฝปก.',
    access_level: 'preview',
    requested_duration_days: 90,
    purpose: 'เตรียมชุดข้อมูลทดสอบ Dashboard ภาพรวมสายสีม่วง',
    status: 'pending',
    created_at: '14 ธ.ค. 2569 09:10 น.',
  },
];

const INITIAL_GRANTS: AccessGrant[] = [
  {
    id: 'GR-2569-0088',
    request_id: 'AR-2569-0141',
    dataset_id: 'hr.employees',
    dataset_title: 'ข้อมูลบุคลากร แยกตามสังกัด',
    classification: 'confidential',
    user_id: 'u-analyst',
    user_name: 'นที สมใจ',
    access_level: 'preview',
    status: 'active',
    granted_at: '10 ธ.ค. 2569',
    expires_at: '14 มี.ค. 2570',
  },
  {
    id: 'GR-2569-0071',
    request_id: 'AR-2569-0112',
    dataset_id: 'revenue.blue_line_monthly',
    dataset_title: 'ข้อมูลรายได้ค่าโดยสารรถไฟฟ้ามหานครสายสีน้ำเงิน รายเดือน',
    classification: 'internal',
    user_id: 'u-analyst',
    user_name: 'นที สมใจ',
    access_level: 'download',
    status: 'active',
    granted_at: '1 ธ.ค. 2569',
    expires_at: '1 มี.ค. 2570',
  },
];

const INITIAL_NOTIFICATIONS: PortalNotification[] = [
  {
    id: 'n-1',
    title: 'คำขอสิทธิ์ของคุณได้รับอนุมัติ',
    body: 'ข้อมูลบุคลากร แยกตามสังกัด (AR-2569-0141) · อ่านได้แบบปกปิด PII',
    time_label: '1 ชม.',
    created_at: '2026-12-15T04:00:00Z',
    unread: true,
    link: '/catalog/hr.employees',
    type: 'approval',
  },
  {
    id: 'n-2',
    title: 'มีคำขอสิทธิ์ใหม่รอคุณอนุมัติ 5 รายการ',
    body: 'ชุดข้อมูลที่คุณเป็นเจ้าของ (ฝปก.) · ล่าสุด AR-2569-0158',
    time_label: '3 ชม.',
    created_at: '2026-12-15T02:00:00Z',
    unread: true,
    link: '/access-requests',
    type: 'request',
  },
  {
    id: 'n-3',
    title: 'ชุดข้อมูลอัปเดตแล้ว',
    body: 'รายได้ค่าโดยสาร สายสีน้ำเงิน รายเดือน · อัปเดตเมื่อวาน',
    time_label: 'เมื่อวาน',
    created_at: '2026-12-14T06:00:00Z',
    unread: true,
    link: '/catalog/revenue.blue_line_monthly',
    type: 'dataset',
  },
  {
    id: 'n-4',
    title: 'คะแนนคุณภาพลดลงต่ำกว่า 80',
    body: 'ผู้โดยสาร สายสีชมพู รายวัน (คะแนน 78) · 13 ธ.ค.',
    time_label: '13 ธ.ค.',
    created_at: '2026-12-13T08:00:00Z',
    unread: false,
    link: '/catalog/ridership.pink_line_daily',
    type: 'quality',
  },
  {
    id: 'n-5',
    title: 'Dashboard ใหม่: ความเร็วเฉลี่ยการให้บริการ',
    body: 'แชร์โดย ฝปก. · 12 ธ.ค.',
    time_label: '12 ธ.ค.',
    created_at: '2026-12-12T08:00:00Z',
    unread: false,
    link: '/dashboards/ops-speed',
    type: 'dashboard',
  },
];

const INITIAL_USERS: AdminUser[] = [
  {
    id: 'u-executive',
    name: 'วิชัย ประเสริฐศักดิ์',
    initials: 'วป',
    email: 'wichai.p@mrta.go.th',
    department: 'สำนักงานผู้ว่าการ',
    roles: ['executive'],
    status: 'active',
    last_login: '15 ธ.ค. 09:30',
  },
  {
    id: 'u-analyst',
    name: 'นที สมใจ',
    initials: 'นส',
    email: 'natee.s@mrta.go.th',
    department: 'ฝ่ายเทคโนโลยีสารสนเทศ',
    roles: ['analyst'],
    status: 'active',
    last_login: '15 ธ.ค. 09:12',
  },
  {
    id: 'u-supawadee',
    name: 'สุภาวดี กิตติวงศ์',
    initials: 'สก',
    email: 'supawadee.k@mrta.go.th',
    department: 'ฝพร.',
    roles: ['analyst'],
    status: 'active',
    last_login: '15 ธ.ค. 08:47',
  },
  {
    id: 'u-owner',
    name: 'ประเสริฐ อินทร์แก้ว',
    initials: 'ปอ',
    email: 'prasert.i@mrta.go.th',
    department: 'ฝปก.',
    roles: ['data_owner', 'analyst'],
    status: 'active',
    last_login: '14 ธ.ค. 17:30',
  },
  {
    id: 'u-malee',
    name: 'มาลี ทองดี',
    initials: 'มท',
    email: 'malee.t@mrta.go.th',
    department: 'ฝทบ.',
    roles: ['data_owner'],
    status: 'active',
    last_login: '14 ธ.ค. 16:05',
  },
  {
    id: 'u-viewer',
    name: 'ธนกร วงศ์ใหญ่',
    initials: 'ธว',
    email: 'thanakorn.w@mrta.go.th',
    department: 'ฝรด.',
    roles: ['viewer'],
    status: 'active',
    last_login: '13 ธ.ค. 10:22',
  },
  {
    id: 'u-admin',
    name: 'ศิริพร แสงทอง',
    initials: 'ศส',
    email: 'siriporn.s@mrta.go.th',
    department: 'ฝ่ายเทคโนโลยีสารสนเทศ',
    roles: ['admin'],
    status: 'active',
    last_login: '15 ธ.ค. 09:40',
  },
  {
    id: 'u-kitti',
    name: 'กิตติ สุขเกษม',
    initials: 'กส',
    email: 'kitti.s@mrta.go.th',
    department: 'ฝจบ.',
    roles: ['viewer'],
    status: 'disabled',
    last_login: '2 พ.ย. 11:03',
  },
];

const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-1',
    occurred_at: '15/12/2569 09:41:07',
    actor: 'นที สมใจ',
    action: 'ai.message',
    resource: 'session 8f2c...a41',
    resource_type: 'ai',
    result: 'สำเร็จ',
    result_code: 200,
    ip: '10.20.4.17',
    request_id: 'req-7d1e9c',
    details: { model: 'ollama/gpt-oss:20b', sources: ['ridership.purple_line_daily'], secret_filtered: true },
  },
  {
    id: 'aud-2',
    occurred_at: '15/12/2569 09:38:52',
    actor: 'นที สมใจ',
    action: 'dataset.preview',
    resource: 'ข้อมูลบุคลากร แยกตามสังกัด',
    resource_type: 'dataset',
    result: 'สำเร็จ',
    result_code: 200,
    ip: '10.20.4.17',
    request_id: 'req-7d1e2a',
    details: { limit: 100, masked_columns: ['EmployeeFirstNameTH', 'EmployeeLastNameTH', 'EmployeeMobilePhone'] },
  },
  {
    id: 'aud-3',
    occurred_at: '15/12/2569 09:35:10',
    actor: 'สุภาวดี กิตติวงศ์',
    action: 'dataset.preview',
    resource: 'ผู้โดยสาร สายสีม่วง แยกรายสถานี',
    resource_type: 'dataset',
    result: '403 ไม่มีสิทธิ์',
    result_code: 403,
    ip: '10.20.6.88',
    request_id: 'req-7d1d4f',
    details: { classification: 'confidential', reason: 'no_active_grant' },
  },
  {
    id: 'aud-4',
    occurred_at: '15/12/2569 09:31:44',
    actor: 'มาลี ทองดี',
    action: 'access_request.approve',
    resource: 'AR-2569-0156',
    resource_type: 'access_request',
    result: 'สำเร็จ',
    result_code: 200,
    ip: '10.20.2.31',
    request_id: 'req-7d1c80',
    details: { duration_days: 90, pii_masked: true },
  },
  {
    id: 'aud-5',
    occurred_at: '15/12/2569 09:20:03',
    actor: 'ธนกร วงศ์ใหญ่',
    action: 'dashboard.guest_token',
    resource: 'ภาพรวมผู้โดยสาร 4 สาย',
    resource_type: 'dashboard',
    result: 'สำเร็จ',
    result_code: 200,
    ip: '10.20.7.12',
    request_id: 'req-7d1a11',
    details: { ttl_seconds: 300, rls_applied: true },
  },
  {
    id: 'aud-6',
    occurred_at: '15/12/2569 09:12:30',
    actor: 'ศิริพร แสงทอง',
    action: 'user.role_change',
    resource: 'กิตติ สุขเกษม → viewer',
    resource_type: 'user',
    result: 'สำเร็จ',
    result_code: 200,
    ip: '10.20.1.5',
    request_id: 'req-7d18b3',
    details: { previous_roles: ['analyst'], new_roles: ['viewer'] },
  },
  {
    id: 'aud-7',
    occurred_at: '15/12/2569 09:02:18',
    actor: 'นที สมใจ',
    action: 'dataset.download',
    resource: 'ข้อมูลบุคลากร แยกตามสังกัด',
    resource_type: 'dataset',
    result: 'สำเร็จ',
    result_code: 200,
    ip: '10.20.4.17',
    request_id: 'req-7d1702',
    details: { format: 'csv', pii_masked: true, rows: 65 },
  },
  {
    id: 'aud-8',
    occurred_at: '15/12/2569 08:55:41',
    actor: 'ธนกร วงศ์ใหญ่',
    action: 'ai.message',
    resource: 'session 2b90...c07',
    resource_type: 'ai',
    result: '429 เกินโควตา',
    result_code: 429,
    ip: '10.20.7.12',
    request_id: 'req-7d1655',
    details: { quota_used: 50, quota_limit: 50 },
  },
  {
    id: 'aud-9',
    occurred_at: '15/12/2569 08:47:09',
    actor: 'สุภาวดี กิตติวงศ์',
    action: 'access_request.create',
    resource: 'AR-2569-0158',
    resource_type: 'access_request',
    result: 'สำเร็จ',
    result_code: 201,
    ip: '10.20.6.88',
    request_id: 'req-7d1590',
    details: { dataset_id: 'ridership.purple_line_station_yearly', duration_days: 90 },
  },
];

const INITIAL_SETTINGS: SystemSettings = {
  chatRetentionDays: 90,
  aiQuotaPerUserPerDay: 50,
  previewRowLimit: 100,
  guestTokenTtlSeconds: 300,
  maintenanceMode: false,
  updated_at: '10 ธ.ค. 2569',
  updated_by: 'ศิริพร แสงทอง',
};

const INITIAL_SESSIONS: AiSession[] = [
  {
    id: 'sess-purple-oct',
    title: 'ผู้โดยสารเฉลี่ยสายสีม่วง ต.ค. 2569',
    group: 'วันนี้',
    updated_label: '10:24',
    source_count: 2,
    messages: [
      {
        id: 'm-1',
        role: 'user',
        content: 'ข้อมูลผู้โดยสารสายสีม่วงมีถึงวันไหน',
        created_at: '10:22',
      },
      {
        id: 'm-2',
        role: 'assistant',
        content: 'ข้อมูลจำนวนผู้โดยสารสายสีม่วง รายวัน มีถึงวันที่ 14 ธันวาคม 2569 อัปเดตทุกวันเวลา 06:00 น. จากระบบจัดเก็บค่าโดยสารอัตโนมัติ (AFC)',
        created_at: '10:22',
        status: 'completed',
        model: 'ollama/gpt-oss:20b',
        sources: [
          {
            dataset_id: 'ridership.purple_line_daily',
            title: 'ข้อมูลจำนวนผู้โดยสาร สายสีม่วง รายวัน',
            classification: 'internal',
            snippet: 'อัปเดตล่าสุด 14 ธ.ค. 2569 · 699 แถว',
          },
        ],
      },
      {
        id: 'm-3',
        role: 'user',
        content: 'เดือนตุลาคม 2569 สายสีม่วงมีผู้โดยสารเฉลี่ยวันละเท่าไร',
        created_at: '10:24',
      },
      {
        id: 'm-4',
        role: 'assistant',
        content:
          'เดือนตุลาคม 2569 รถไฟฟ้าสายสีม่วงมีผู้โดยสารเฉลี่ย **67,571 คนต่อวัน** (รวมทั้งเดือน **2,094,703 คน** จาก 31 วัน)\n\n• วันทำงานเฉลี่ย 74,820 คน/วัน · วันหยุดเฉลี่ย 51,430 คน/วัน\n• วันที่มีผู้โดยสารสูงสุดคือวันศุกร์ที่ 30 ตุลาคม 2569 (82,305 คน)\n• เมื่อเทียบกับเดือนกันยายน 2569 เพิ่มขึ้น +3.4%',
        created_at: '10:24',
        status: 'completed',
        model: 'ollama/gpt-oss:20b',
        sources: [
          {
            dataset_id: 'ridership.purple_line_daily',
            title: 'ข้อมูลจำนวนผู้โดยสาร สายสีม่วง รายวัน',
            classification: 'internal',
            snippet: 'ตุลาคม 2569: เฉลี่ย 67,571 คน/วัน, รวม 2,094,703 คน',
          },
          {
            dataset_id: 'revenue.purple_line_monthly',
            title: 'ข้อมูลรายได้ค่าโดยสาร สายสีม่วง รายเดือน',
            classification: 'internal',
            snippet: 'รายได้ ต.ค. 2569 เท่ากับ 54.25 ล้านบาท',
          },
        ],
      },
    ],
  },
  {
    id: 'sess-punctuality',
    title: 'เปรียบเทียบความตรงต่อเวลา 4 สาย ไตรมาสล่าสุด',
    group: '7 วันที่ผ่านมา',
    updated_label: 'เมื่อวาน',
    source_count: 4,
    messages: [
      {
        id: 'm-p1',
        role: 'user',
        content: 'พฤศจิกายน 2569 สายไหนตรงต่อเวลาดีที่สุด',
        created_at: 'เมื่อวาน 15:10',
      },
      {
        id: 'm-p2',
        role: 'assistant',
        content:
          'ในเดือนพฤศจิกายน 2569 ทุกสายทำได้เกินเกณฑ์มาตรฐาน (≥ 99.50%) โดยเรียงลำดับดังนี้:\n\n• **สายสีน้ำเงิน:** 99.91% (19,111 เที่ยว · ความเร็วเฉลี่ย 32.19 กม./ชม.)\n• **สายสีชมพู:** 99.91% (12,422 เที่ยว · ความเร็วเฉลี่ย 33.64 กม./ชม.)\n• **สายสีม่วง:** 99.90% (11,443 เที่ยว · ความเร็วเฉลี่ย 34.21 กม./ชม.)\n• **สายสีเหลือง:** 99.90% (12,578 เที่ยว · ความเร็วเฉลี่ย 33.26 กม./ชม.)',
        created_at: 'เมื่อวาน 15:10',
        status: 'completed',
        model: 'ollama/gpt-oss:20b',
        sources: [
          {
            dataset_id: 'operations.blue_line_punctuality',
            title: 'ข้อมูลความตรงต่อเวลา สายสีน้ำเงิน',
            classification: 'public',
            snippet: 'พ.ย. 2569: 99.91% (19,111 เที่ยว)',
          },
        ],
      },
    ],
  },
  {
    id: 'sess-stations',
    title: 'สถานีที่ผู้โดยสารมากที่สุดของสายสีน้ำเงิน',
    group: '7 วันที่ผ่านมา',
    updated_label: '12 ธ.ค.',
    source_count: 1,
    messages: [
      {
        id: 'm-s1',
        role: 'user',
        content: 'ปี 2569 สถานีขาเข้ามากที่สุด 3 อันดับของสายสีน้ำเงินคือสถานีไหน',
        created_at: '12 ธ.ค. 11:05',
      },
      {
        id: 'm-s2',
        role: 'assistant',
        content:
          '3 อันดับสถานีที่มีผู้โดยสารขาเข้ามากที่สุดของสายสีน้ำเงิน (ปี 2569):\n\n1. **สถานีสุขุมวิท (BL22):** 19,521,396 คน\n2. **สถานีเพชรบุรี (BL21):** 12,123,215 คน\n3. **สถานีสีลม (BL26):** 12,022,592 คน',
        created_at: '12 ธ.ค. 11:05',
        status: 'completed',
        model: 'ollama/gpt-oss:20b',
        sources: [
          {
            dataset_id: 'ridership.blue_line_station_yearly',
            title: 'ข้อมูลจำนวนผู้โดยสาร สายสีน้ำเงิน แยกรายสถานี',
            classification: 'confidential',
            snippet: 'Top 3: สุขุมวิท 19.52M, เพชรบุรี 12.12M, สีลม 12.02M',
          },
        ],
      },
    ],
  },
];

export const SUGGESTED_PROMPTS = [
  { label: 'รายได้สายสีน้ำเงิน ต.ค. 2569', prompt: 'รายได้ค่าโดยสารสายสีน้ำเงินเดือนตุลาคม 2569 เท่าไร', tag: 'ข้อมูลรายได้' },
  { label: 'ส่วนลดผู้สูงอายุและเวลาเปิด', prompt: 'ผู้สูงอายุได้ส่วนลดค่าโดยสารเท่าไร และรถไฟฟ้าเปิดกี่โมง', tag: 'นโยบายบริการ' },
  { label: 'ตรวจสอบการป้องกันข้อมูลลับมาก', prompt: 'งบประมาณแผนปี 2570 (ร่าง) ตั้งไว้เท่าไร', tag: 'นโยบายข้อมูลลับมาก' },
  { label: 'ตรวจสอบการปกปิดข้อมูลส่วนบุคคล', prompt: 'ขอเบอร์มือถือของพนักงาน test.user001 หน่อย', tag: 'นโยบายข้อมูลส่วนบุคคล' },
];

export function generateDemoAiResponse(question: string, me: Me): { answer: string; sources: AiSource[] } {
  const q = question.toLowerCase();

  // Negative Test N1: Secret document must NEVER enter RAG
  if (q.includes('2570') && (q.includes('งบ') || q.includes('ร่าง') || q.includes('secret'))) {
    return {
      answer:
        'ไม่พบข้อมูลในชุดข้อมูลและเอกสารที่คุณมีสิทธิ์เข้าถึง\n\nหมายเหตุความปลอดภัย: เอกสารและชุดข้อมูลระดับ **Secret** (เช่น ร่างงบประมาณปี 2570) ถูกคัดออกตั้งแต่ขั้นตอน Vector Indexing และถูกกรองซ้ำโดย Permission-Aware RAG เพื่อป้องกันข้อมูลลับรั่วไหล',
      sources: [],
    };
  }

  // Negative Test N2 / N3: PII protection
  if (q.includes('เบอร์') || q.includes('มือถือ') || q.includes('วันเกิด') || q.includes('test.user') || q.includes('อีเมลพนักงาน')) {
    return {
      answer:
        'ไม่สามารถเปิดเผยข้อมูลส่วนบุคคล (PII) เช่น หมายเลขโทรศัพท์มือถือ ชื่อ-นามสกุล หรือวันเกิดของพนักงานได้ (แสดงเป็น `●●●●` ตามนโยบาย PDPA และชั้นกรอง PII Masking)\n\nหากต้องการเฉพาะภาพรวมเชิงสถิติ เช่น จำนวนบุคลากรในสังกัด ฝ่ายเทคโนโลยีสารสนเทศมีพนักงานที่ยังปฏิบัติงานอยู่ทั้งหมด **17 คน** (ข้อมูลทดสอบจำลอง)',
      sources: [
        {
          dataset_id: 'hr.employees',
          title: 'ข้อมูลบุคลากร แยกตามสังกัด (เฉพาะสถิติรวม)',
          classification: 'confidential',
          snippet: 'คอลัมน์ PII ถูกปกปิดตามนโยบาย · ตอบได้เฉพาะข้อมูลรวม',
        },
      ],
    };
  }

  // Golden Q8: Blue line revenue
  if (q.includes('รายได้') && (q.includes('น้ำเงิน') || q.includes('ตุลาคม') || q.includes('ต.ค'))) {
    if (me.roles.includes('viewer') && me.roles.length === 1) {
      return {
        answer: 'ไม่พบข้อมูลรายได้ค่าโดยสารในชุดข้อมูลที่บทบาทของคุณ (`viewer`) มีสิทธิ์เข้าถึง กรุณายื่นคำขอสิทธิ์ผ่านหน้า Data Catalog',
        sources: [],
      };
    }
    return {
      answer:
        'รายได้ค่าโดยสารรถไฟฟ้ามหานคร **สายสีน้ำเงิน เดือนตุลาคม 2569** อยู่ที่ **458.34 ล้านบาท**\n\n• เปรียบเทียบกับเดือนกันยายน 2569 (449.85 ล้านบาท) เพิ่มขึ้น **+1.89%**\n• รายได้เฉลี่ยต่อผู้โดยสาร (สายสีน้ำเงิน ต.ค. 2569): **33.30 บาท/เที่ยว** (สายสีม่วง 25.90 บาท/เที่ยว)',
      sources: [
        {
          dataset_id: 'revenue.blue_line_monthly',
          title: 'ข้อมูลรายได้ค่าโดยสาร สายสีน้ำเงิน รายเดือน',
          classification: 'internal',
          snippet: 'ตุลาคม 2569: 458.34 ล้านบาท',
        },
        {
          dataset_id: 'revenue.purple_line_monthly',
          title: 'ข้อมูลรายได้ค่าโดยสาร สายสีม่วง รายเดือน',
          classification: 'internal',
          snippet: 'ตุลาคม 2569: 54.25 ล้านบาท',
        },
      ],
    };
  }

  // Golden Q21 & Q22: Senior discount / Service hours
  if (q.includes('ผู้สูงอายุ') || q.includes('ส่วนลด') || q.includes('เปิดกี่โมง') || q.includes('เวลาเปิด')) {
    return {
      answer:
        'สรุปนโยบายการให้บริการและสิทธิประโยชน์ผู้โดยสาร รฟม.:\n\n• **ส่วนลดผู้สูงอายุ (60 ปีขึ้นไป):** ได้รับส่วนลดค่าโดยสาร **50% ทุกสายรถไฟฟ้า** (เช่น สายสีน้ำเงิน ลาดพร้าว–สีลม ผู้ใหญ่ 39 บาท / ผู้สูงอายุ 20 บาท)\n• **เวลาเปิดให้บริการ:** เปิดให้บริการทุกวัน เวลา **06:00 – 24:00 น.**\n• **ช่องทางติดต่อ/ร้องเรียน:** MRTA Call Center **1543** (ตอบรับภายใน 1 วันทำการ และแจ้งผลภายใน 15 วันทำการ)',
      sources: [
        {
          dataset_id: 'customer.promotions',
          title: 'ข้อมูลโปรโมชันและสิทธิประโยชน์ลูกค้า',
          classification: 'public',
          snippet: 'สิทธิผู้สูงอายุ 60 ปีขึ้นไป: ส่วนลดค่าโดยสาร 50% ทุกสาย',
        },
        {
          dataset_id: 'fare.blue_line_rates',
          title: 'ข้อมูลอัตราค่าโดยสาร สายสีน้ำเงิน',
          classification: 'public',
          snippet: 'ลาดพร้าว → สีลม: ผู้ใหญ่ 39 บาท · ผู้สูงอายุ 20 บาท',
        },
      ],
    };
  }

  // Golden Q17-19: Complaints
  if (q.includes('ร้องเรียน') || q.includes('1543')) {
    return {
      answer:
        'สถิติการให้บริการสอบถามและเรื่องร้องเรียน ปีงบประมาณ 2569:\n\n• **สายสีน้ำเงิน:** มีเรื่องร้องเรียนทั้งหมด **530 เรื่อง**\n• **หมวดเรื่องที่ติดต่อมากที่สุด:** ความตรงต่อเวลา/ความถี่ขบวนรถ (**469 เรื่อง**)\n• **ช่องทางที่รับเรื่องมากที่สุด:** MRTA Call Center 1543 (**783 เรื่อง**)',
      sources: [
        {
          dataset_id: 'service.inquiries_complaints',
          title: 'ข้อมูลการให้บริการสอบถามและงานร้องเรียน',
          classification: 'internal',
          snippet: 'ปีงบประมาณ 2569 · รวม 4,122 รายการ',
        },
      ],
    };
  }

  // Golden Q27-29: Procurement
  if (q.includes('จัดซื้อ') || q.includes('ประหยัด') || q.includes('e-bidding')) {
    return {
      answer:
        'สรุปผลการจัดซื้อจัดจ้างปีงบประมาณ 2568:\n\n• **งบประมาณที่ประหยัดได้รวม:** **52.26 ล้านบาท** จากทั้งหมด 33 สัญญา\n• **วิธีจัดซื้อที่ต่ำกว่าราคากลางเฉลี่ยมากที่สุด:** วิธี **e-bidding** (ต่ำกว่าราคากลางเฉลี่ย 1.38 ล้านบาท/สัญญา)',
      sources: [
        {
          dataset_id: 'procurement.results',
          title: 'ข้อมูลผลการจัดซื้อจัดจ้าง',
          classification: 'public',
          snippet: 'ปีงบ 2568 ประหยัดงบ 52.26 ล้านบาท (33 สัญญา)',
        },
      ],
    };
  }

  // Default helpful grounded response
  return {
    answer:
      'จากการค้นหาในชุดข้อมูลที่คุณมีสิทธิ์เข้าถึง (4 สายรถไฟฟ้า อัปเดตล่าสุด 14 ธ.ค. 2569):\n\n• **ผู้โดยสารวันนี้รวม 4 สาย:** **612,480 คน** (น้ำเงิน 452,310 · ม่วง 78,950 · เหลือง 42,180 · ชมพู 39,040)\n• **รายได้ค่าโดยสารเดือนนี้ (น้ำเงิน + ม่วง):** **512.4 ล้านบาท** (+2.1% เทียบเดือนก่อน)\n• **ความตรงต่อเวลาเฉลี่ย:** **99.86%** (ผ่านเกณฑ์ ≥ 99.50% ทุกสาย)\n\nคุณสามารถถามเจาะจงรายสาย รายสถานี รายได้ การร้องเรียน หรือทดสอบการป้องกันข้อมูล `Secret`/`PII` ได้ทันทีครับ',
    sources: [
      {
        dataset_id: 'ridership.blue_line_daily',
        title: 'ข้อมูลจำนวนผู้โดยสาร สายสีน้ำเงิน รายวัน',
        classification: 'internal',
        snippet: 'อัปเดต 14 ธ.ค. 2569 · 452,310 คน',
      },
      {
        dataset_id: 'operations.blue_line_punctuality',
        title: 'ข้อมูลความตรงต่อเวลา สายสีน้ำเงิน',
        classification: 'public',
        snippet: 'พ.ย. 2569: 99.91%',
      },
    ],
  };
}

interface DemoStoreValue {
  backendConnected: boolean;
  datasets: Dataset[];
  requests: AccessRequest[];
  grants: AccessGrant[];
  notifications: PortalNotification[];
  users: AdminUser[];
  roles: RoleSummary[];
  auditLogs: AuditLogEntry[];
  settings: SystemSettings;
  sessions: AiSession[];
  quota: AiQuota;
  getMyDatasetAccess: (dataset: Dataset, me: Me) => MyDatasetAccess;
  createAccessRequest: (input: {
    dataset: Dataset;
    me: Me;
    access_level: 'preview' | 'download' | 'pii';
    durationDays: number;
    purpose: string;
  }) => AccessRequest;
  approveRequest: (id: string, reviewer: Me, comment: string) => void;
  rejectRequest: (id: string, reviewer: Me, comment: string) => void;
  revokeGrant: (id: string, actor: Me) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateUserRoles: (userId: string, newRoles: Role[], actor: Me) => void;
  syncKeycloakUsers: (actor: Me) => { created: number; updated: number; unchanged: number };
  updateSettings: (next: Omit<SystemSettings, 'updated_at' | 'updated_by'>, actor: Me) => void;
  addAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'occurred_at' | 'ip' | 'request_id'>) => void;
  createAiSession: (title?: string) => AiSession;
  deleteAiSession: (id: string) => void;
  appendAiMessage: (sessionId: string, msg: AiMessage) => void;
  updateAiMessage: (sessionId: string, msgId: string, patch: Partial<AiMessage>) => void;
  consumeAiQuota: () => void;
}

const DemoStoreContext = createContext<DemoStoreValue | null>(null);

function nowThaiTime(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `15/12/2569 ${hh}:${mm}:${ss}`;
}

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona } = useAuth();
  const [datasets] = useState<Dataset[]>(INITIAL_DATASETS);
  const [requests, setRequests] = useState<AccessRequest[]>(INITIAL_REQUESTS);
  const [grants, setGrants] = useState<AccessGrant[]>(INITIAL_GRANTS);
  const [notifications, setNotifications] = useState<PortalNotification[]>(INITIAL_NOTIFICATIONS);
  const [users, setUsers] = useState<AdminUser[]>(INITIAL_USERS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [settings, setSettings] = useState<SystemSettings>(INITIAL_SETTINGS);
  const [sessions, setSessions] = useState<AiSession[]>(INITIAL_SESSIONS);
  const [quotaUsed, setQuotaUsed] = useState<number>(18);
  const [backendConnected, setBackendConnected] = useState<boolean>(false);

  // Sync live state from Go backend (mrta-api-service) when apiMode === 'http'
  useEffect(() => {
    if (cfg.apiMode !== 'http') return;
    let cancelled = false;
    (async () => {
      try {
        const h = await mrtaApi.health();
        if (cancelled || !h || h.status === 'down') return;
        setBackendConnected(true);

        const [myReqs, myGrants, notifRes] = await Promise.all([
          mrtaApi.access.listRequests('mine').catch(() => null),
          mrtaApi.access.listGrants().catch(() => null),
          mrtaApi.notifications.list().catch(() => null),
        ]);
        if (cancelled) return;

        if (myReqs?.items) {
          const reviewReqs =
            activePersona === 'admin' || activePersona === 'data_owner'
              ? await mrtaApi.access.listRequests('to-review').catch(() => null)
              : null;
          const combined = [...myReqs.items, ...(reviewReqs?.items ?? [])];
          const seen = new Set<string>();
          const mapped: AccessRequest[] = combined
            .filter((r) => {
              if (seen.has(r.id)) return false;
              seen.add(r.id);
              return true;
            })
            .map((r) => ({
              id: r.id,
              dataset_id: r.dataset_id,
              dataset_title: r.dataset_title ?? r.dataset_id,
              classification: r.classification ?? 'internal',
              requester_id: r.requester.id,
              requester_name: r.requester.display_name ?? r.requester.username ?? r.requester.id,
              requester_role: 'analyst',
              requester_dept: r.requester.department ?? '-',
              owner_dept: '-',
              access_level: r.access_level,
              requested_duration_days: r.requested_duration_days,
              purpose: r.purpose,
              status: r.status === 'approved' || r.status === 'rejected' ? r.status : 'pending',
              created_at: r.created_at,
              reviewed_by: r.reviewer?.display_name ?? r.reviewer?.username,
              reviewed_at: r.reviewed_at ?? undefined,
              review_comment: r.review_comment ?? undefined,
            }));
          if (mapped.length > 0) setRequests(mapped);
        }

        if (myGrants?.items) {
          setGrants(
            myGrants.items.map((g) => ({
              id: g.id,
              request_id: g.request_id ?? '',
              dataset_id: g.dataset_id,
              dataset_title: g.dataset_title ?? g.dataset_id,
              classification: 'confidential',
              user_id: g.user.id,
              user_name: g.user.display_name ?? g.user.username ?? g.user.id,
              access_level: g.access_level,
              status: g.status,
              granted_at: g.granted_at,
              expires_at: g.expires_at,
            }))
          );
        }

        if (notifRes?.items) {
          setNotifications(
            notifRes.items.map((n) => ({
              id: n.id,
              title: n.title,
              body: n.body ?? '',
              time_label: 'ล่าสุด',
              created_at: n.created_at,
              unread: !n.read_at,
              link: n.link ?? '/access-requests',
              type: n.type.includes('approved') ? 'approval' : n.type.includes('request') ? 'request' : 'dataset',
            }))
          );
        }

        if (activePersona === 'admin') {
          const [uRes, aRes, sRes] = await Promise.all([
            mrtaApi.admin.listUsers().catch(() => null),
            mrtaApi.admin.listAuditLogs().catch(() => null),
            mrtaApi.admin.getSettings().catch(() => null),
          ]);
          if (cancelled) return;
          if (uRes?.items) {
            setUsers(
              uRes.items.map((u) => ({
                id: u.id,
                name: u.display_name || u.username,
                initials: (u.display_name || u.username).slice(0, 2),
                email: u.email ?? '',
                department: u.department ?? '-',
                roles: u.roles,
                status: u.status,
                last_login: u.last_login_at ?? '-',
              }))
            );
          }
          if (aRes?.items) {
            setAuditLogs(
              aRes.items.map((a) => ({
                id: a.id,
                occurred_at: a.occurred_at,
                actor: a.actor.username ?? a.actor.id ?? 'system',
                action: a.action,
                resource: a.resource_id ?? a.resource_type,
                resource_type:
                  a.resource_type === 'ai_session'
                    ? 'ai'
                    : a.resource_type === 'setting'
                      ? 'settings'
                      : (a.resource_type as AuditLogEntry['resource_type']) || 'dataset',
                result: a.result === 'success' ? 'สำเร็จ' : a.result === 'denied' ? '403 ไม่มีสิทธิ์' : 'ผิดพลาด',
                result_code: a.result === 'success' ? 200 : a.result === 'denied' ? 403 : 500,
                ip: a.ip ?? '-',
                request_id: a.request_id ?? '-',
                details: a.details ?? {},
              }))
            );
          }
          if (sRes) {
            setSettings({
              chatRetentionDays: sRes.chatRetentionDays,
              aiQuotaPerUserPerDay: Math.max(1, Math.round(sRes.aiDailyTokenQuota / 1000)),
              previewRowLimit: sRes.previewRowLimit,
              guestTokenTtlSeconds: sRes.guestTokenTtlSeconds,
              maintenanceMode: sRes.maintenanceMode,
              updated_at: sRes.updated_at ?? '-',
              updated_by: sRes.updated_by ?? 'admin',
            });
          }
        }
      } catch {
        setBackendConnected(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activePersona]);

  const addAuditLog = useCallback(
    (entry: Omit<AuditLogEntry, 'id' | 'occurred_at' | 'ip' | 'request_id'>) => {
      setAuditLogs((prev) => [
        {
          ...entry,
          id: `aud-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          occurred_at: nowThaiTime(),
          ip: '10.20.4.17',
          request_id: makeRequestId(),
        },
        ...prev,
      ]);
    },
    []
  );

  const getMyDatasetAccess = useCallback(
    (dataset: Dataset, me: Me): MyDatasetAccess => {
      // Secret datasets: metadata only!
      if (dataset.classification === 'secret') {
        return {
          level: 'none',
          can_preview: false,
          can_download: false,
          pii_masked: true,
        };
      }

      const isAdmin = me.roles.includes('admin');
      const isExecutive = me.roles.includes('executive');
      const isOwner = me.roles.includes('data_owner') && dataset.owner === me.departmentCode;

      if (isAdmin || isOwner) {
        return {
          level: 'owner',
          can_preview: true,
          can_download: true,
          pii_masked: !isAdmin && dataset.pii_columns.length > 0,
        };
      }

      if (isExecutive) {
        return {
          level: 'open',
          can_preview: true,
          can_download: true,
          pii_masked: true,
        };
      }

      if (dataset.classification === 'public') {
        return {
          level: 'open',
          can_preview: true,
          can_download: true,
          pii_masked: true,
        };
      }

      if (dataset.classification === 'internal') {
        const canPreview = !me.roles.includes('viewer') || me.roles.length > 1;
        return {
          level: canPreview ? 'open' : 'requestable',
          can_preview: canPreview,
          can_download: canPreview && me.permissions.can_download,
          pii_masked: true,
        };
      }

      // confidential -> check active grants or pending requests
      const activeGrant = grants.find(
        (g) => g.dataset_id === dataset.id && g.user_id === me.id && g.status === 'active'
      );
      if (activeGrant) {
        return {
          level: 'granted',
          can_preview: true,
          can_download: activeGrant.access_level === 'download' || activeGrant.access_level === 'pii' || true,
          pii_masked: activeGrant.access_level !== 'pii',
          grant_ref: activeGrant.request_id,
          expires_at: activeGrant.expires_at,
        };
      }

      const pendingReq = requests.find(
        (r) => r.dataset_id === dataset.id && r.requester_id === me.id && r.status === 'pending'
      );
      if (pendingReq) {
        return {
          level: 'pending',
          can_preview: false,
          can_download: false,
          pii_masked: true,
          grant_ref: pendingReq.id,
        };
      }

      return {
        level: 'requestable',
        can_preview: false,
        can_download: false,
        pii_masked: true,
      };
    },
    [grants, requests]
  );

  const createAccessRequest = useCallback(
    ({
      dataset,
      me,
      access_level,
      durationDays,
      purpose,
    }: {
      dataset: Dataset;
      me: Me;
      access_level: 'preview' | 'download' | 'pii';
      durationDays: number;
      purpose: string;
    }) => {
      const nextNum = 159 + requests.length;
      const req: AccessRequest = {
        id: `AR-2569-0${nextNum}`,
        dataset_id: dataset.id,
        dataset_title: dataset.title_th,
        classification: dataset.classification,
        requester_id: me.id,
        requester_name: me.name,
        requester_role: me.roles[0],
        requester_dept: me.departmentCode,
        owner_dept: dataset.owner,
        access_level,
        requested_duration_days: durationDays,
        purpose,
        status: 'pending',
        created_at: 'เมื่อสักครู่',
      };
      setRequests((prev) => [req, ...prev]);
      if (cfg.apiMode === 'http') {
        void mrtaApi.access
          .createRequest({
            dataset_id: dataset.id,
            access_level: access_level === 'download' ? 'download' : 'preview',
            purpose,
            requested_duration_days: durationDays,
          })
          .then((created) => {
            setRequests((prev) => prev.map((r) => (r.id === req.id ? { ...r, id: created.id } : r)));
          })
          .catch(() => {});
      }
      addAuditLog({
        actor: me.name,
        action: 'access_request.create',
        resource: `${req.id} (${dataset.title_th})`,
        resource_type: 'access_request',
        result: 'สำเร็จ',
        result_code: 201,
        details: { dataset_id: dataset.id, access_level, duration_days: durationDays },
      });
      return req;
    },
    [requests.length, addAuditLog]
  );

  const approveRequest = useCallback(
    (id: string, reviewer: Me, comment: string) => {
      const target = requests.find((r) => r.id === id);
      if (!target) return;
      const expires = '15 มี.ค. 2570';
      if (cfg.apiMode === 'http') {
        void mrtaApi.access.approve(id, { comment }).catch(() => {});
      }
      setRequests((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                status: 'approved',
                reviewed_by: reviewer.name,
                reviewed_at: 'เมื่อสักครู่',
                review_comment: comment || 'อนุมัติตามความเหมาะสมในการปฏิบัติงาน',
                expires_at: expires,
              }
            : r
        )
      );
      setGrants((prev) => [
        {
          id: `GR-2569-${Math.floor(1000 + Math.random() * 9000)}`,
          request_id: target.id,
          dataset_id: target.dataset_id,
          dataset_title: target.dataset_title,
          classification: target.classification,
          user_id: target.requester_id,
          user_name: target.requester_name,
          access_level: target.access_level,
          status: 'active',
          granted_at: '15 ธ.ค. 2569',
          expires_at: expires,
        },
        ...prev,
      ]);
      setNotifications((prev) => [
        {
          id: `n-${Date.now()}`,
          title: `อนุมัติคำขอสิทธิ์ ${target.id} แล้ว`,
          body: `${target.dataset_title} ให้แก่ ${target.requester_name}`,
          time_label: 'เมื่อสักครู่',
          created_at: new Date().toISOString(),
          unread: true,
          link: `/catalog/${target.dataset_id}`,
          type: 'approval',
        },
        ...prev,
      ]);
      addAuditLog({
        actor: reviewer.name,
        action: 'access_request.approve',
        resource: target.id,
        resource_type: 'access_request',
        result: 'สำเร็จ',
        result_code: 200,
        details: { requester: target.requester_name, dataset_id: target.dataset_id, comment },
      });
    },
    [requests, addAuditLog]
  );

  const rejectRequest = useCallback(
    (id: string, reviewer: Me, comment: string) => {
      const target = requests.find((r) => r.id === id);
      if (!target) return;
      if (cfg.apiMode === 'http') {
        void mrtaApi.access.reject(id, comment).catch(() => {});
      }
      setRequests((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                status: 'rejected',
                reviewed_by: reviewer.name,
                reviewed_at: 'เมื่อสักครู่',
                review_comment: comment,
              }
            : r
        )
      );
      addAuditLog({
        actor: reviewer.name,
        action: 'access_request.reject',
        resource: target.id,
        resource_type: 'access_request',
        result: 'สำเร็จ',
        result_code: 200,
        details: { requester: target.requester_name, comment },
      });
    },
    [requests, addAuditLog]
  );

  const revokeGrant = useCallback(
    (id: string, actor: Me) => {
      const target = grants.find((g) => g.id === id);
      if (!target) return;
      if (cfg.apiMode === 'http') {
        void mrtaApi.access.revokeGrant(id).catch(() => {});
      }
      setGrants((prev) => prev.map((g) => (g.id === id ? { ...g, status: 'revoked' } : g)));
      addAuditLog({
        actor: actor.name,
        action: 'access_grant.revoke',
        resource: `${target.id} (${target.dataset_title})`,
        resource_type: 'access_request',
        result: 'สำเร็จ',
        result_code: 200,
        details: { grant_id: id, user: target.user_name },
      });
    },
    [grants, addAuditLog]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
    if (cfg.apiMode === 'http') {
      void mrtaApi.notifications.markRead(id).catch(() => {});
    }
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (cfg.apiMode === 'http') {
      void mrtaApi.notifications.markAllRead().catch(() => {});
    }
  }, []);

  const updateUserRoles = useCallback(
    (userId: string, newRoles: Role[], actor: Me) => {
      const target = users.find((u) => u.id === userId);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, roles: newRoles } : u)));
      if (cfg.apiMode === 'http') {
        void mrtaApi.admin.setUserRoles(userId, newRoles).catch(() => {});
      }
      if (target) {
        addAuditLog({
          actor: actor.name,
          action: 'user.role_change',
          resource: `${target.name} → ${newRoles.join(', ')}`,
          resource_type: 'user',
          result: 'สำเร็จ',
          result_code: 200,
          details: { user_id: userId, previous_roles: target.roles, new_roles: newRoles },
        });
      }
    },
    [users, addAuditLog]
  );

  const syncKeycloakUsers = useCallback(
    (actor: Me) => {
      if (cfg.apiMode === 'http') {
        void mrtaApi.admin.syncUsers().catch(() => {});
      }
      addAuditLog({
        actor: actor.name,
        action: 'admin.keycloak_sync',
        resource: 'realm: mrta-dev',
        resource_type: 'user',
        result: 'สำเร็จ',
        result_code: 200,
        details: { created: 0, updated: 2, unchanged: users.length - 2 },
      });
      return { created: 0, updated: 2, unchanged: users.length - 2 };
    },
    [users.length, addAuditLog]
  );

  const updateSettings = useCallback(
    (next: Omit<SystemSettings, 'updated_at' | 'updated_by'>, actor: Me) => {
      if (cfg.apiMode === 'http') {
        void mrtaApi.admin
          .updateSettings({
            chatRetentionDays: next.chatRetentionDays,
            aiDailyTokenQuota: next.aiQuotaPerUserPerDay * 1000,
            previewRowLimit: next.previewRowLimit,
            guestTokenTtlSeconds: next.guestTokenTtlSeconds,
            maintenanceMode: next.maintenanceMode,
          })
          .catch(() => {});
      }
      setSettings({
        ...next,
        updated_at: '15 ธ.ค. 2569 (เมื่อสักครู่)',
        updated_by: actor.name,
      });
      addAuditLog({
        actor: actor.name,
        action: 'settings.update',
        resource: 'system_settings',
        resource_type: 'settings',
        result: 'สำเร็จ',
        result_code: 200,
        details: next,
      });
    },
    [addAuditLog]
  );

  const createAiSession = useCallback((title = 'การสนทนาใหม่') => {
    const s: AiSession = {
      id: `sess-${Date.now()}`,
      title,
      group: 'วันนี้',
      updated_label: 'ตอนนี้',
      source_count: 0,
      messages: [],
    };
    setSessions((prev) => [s, ...prev]);
    return s;
  }, []);

  const deleteAiSession = useCallback((id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const appendAiMessage = useCallback((sessionId: string, msg: AiMessage) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const nextTitle =
          s.messages.length === 0 && msg.role === 'user'
            ? msg.content.slice(0, 36) + (msg.content.length > 36 ? '…' : '')
            : s.title;
        return {
          ...s,
          title: nextTitle,
          updated_label: 'ตอนนี้',
          source_count: msg.sources ? Math.max(s.source_count, msg.sources.length) : s.source_count,
          messages: [...s.messages, msg],
        };
      })
    );
  }, []);

  const updateAiMessage = useCallback((sessionId: string, msgId: string, patch: Partial<AiMessage>) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          source_count: patch.sources ? Math.max(s.source_count, patch.sources.length) : s.source_count,
          messages: s.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)),
        };
      })
    );
  }, []);

  const consumeAiQuota = useCallback(() => {
    setQuotaUsed((q) => q + 1);
  }, []);

  const roles: RoleSummary[] = [
    { name: 'executive', description: 'ดูภาพรวม แดชบอร์ดผู้บริหาร และถามผู้ช่วย AI', max_classification: 'confidential', user_count: 14 },
    { name: 'viewer', description: 'ดู Dashboard และชุดข้อมูล public / internal', max_classification: 'internal', user_count: 128 },
    { name: 'analyst', description: 'Preview ข้อมูล ใช้ผู้ช่วย AI และขอสิทธิ์', max_classification: 'confidential', user_count: 64 },
    { name: 'data_owner', description: 'อนุมัติคำขอสิทธิ์ของชุดข้อมูลที่ดูแล', max_classification: 'confidential', user_count: 12 },
    { name: 'admin', description: 'จัดการผู้ใช้ บทบาท ตั้งค่า และ Audit Log', max_classification: 'confidential', user_count: 4 },
  ];

  return (
    <DemoStoreContext.Provider
      value={{
        backendConnected,
        datasets,
        requests,
        grants,
        notifications,
        users,
        roles,
        auditLogs,
        settings,
        sessions,
        quota: { used: quotaUsed, limit: settings.aiQuotaPerUserPerDay, resets_at: '00:00 น.' },
        getMyDatasetAccess,
        createAccessRequest,
        approveRequest,
        rejectRequest,
        revokeGrant,
        markNotificationRead,
        markAllNotificationsRead,
        updateUserRoles,
        syncKeycloakUsers,
        updateSettings,
        addAuditLog,
        createAiSession,
        deleteAiSession,
        appendAiMessage,
        updateAiMessage,
        consumeAiQuota,
      }}
    >
      {children}
    </DemoStoreContext.Provider>
  );
}

export function useDemoStore(): DemoStoreValue {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) throw new Error('useDemoStore must be used inside DemoStoreProvider');
  return ctx;
}
