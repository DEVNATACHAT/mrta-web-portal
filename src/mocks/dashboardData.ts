import type { AccessGrant, CatalogCategory, DashboardItem, Me } from '../shared/types/api';

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  'จำนวนผู้โดยสาร',
  'การเดินรถและคุณภาพบริการ',
  'รายได้และค่าโดยสาร',
  'ลูกค้าและโครงการตามแผน',
  'กฎหมายและการจัดซื้อจัดจ้าง',
  'โครงการ สถานี และอาคาร',
  'บุคลากรและโครงสร้างองค์กร',
];

export const DASHBOARDS: DashboardItem[] = [
  {
    id: 'ridership-4lines',
    title: 'ภาพรวมผู้โดยสาร 4 สาย',
    category: 'จำนวนผู้โดยสาร',
    owner: 'ฝปก.',
    updated_at: '14 ธ.ค. 2569',
    classification: 'public',
    dataset_ids: ['ridership.blue_line_daily', 'ridership.purple_line_daily', 'ridership.yellow_line_daily', 'ridership.pink_line_daily'],
    last_opened: 'เปิดเมื่อ 2 ชม.ที่แล้ว',
  },
  {
    id: 'ridership-station',
    title: 'ผู้โดยสารรายสถานี',
    category: 'จำนวนผู้โดยสาร',
    owner: 'ฝปก.',
    updated_at: '14 ธ.ค. 2569',
    classification: 'confidential',
    dataset_ids: ['ridership.blue_line_station_yearly', 'ridership.purple_line_station_yearly'],
    min_role: ['analyst', 'data_owner', 'admin'],
    last_opened: 'เปิดเมื่อ 1 วันที่แล้ว',
  },
  {
    id: 'ops-punctuality',
    title: 'ความตรงต่อเวลาและความเร็วเฉลี่ย',
    category: 'การเดินรถและคุณภาพบริการ',
    owner: 'ฝปก.',
    updated_at: '14 ธ.ค. 2569',
    classification: 'public',
    dataset_ids: ['operations.blue_line_punctuality'],
    last_opened: 'เปิดเมื่อ 3 วันก่อน',
  },
  {
    id: 'ops-trips',
    title: 'จำนวนเที่ยวเดินรถ 4 สาย',
    category: 'การเดินรถและคุณภาพบริการ',
    owner: 'ฝปก.',
    updated_at: '14 ธ.ค. 2569',
    classification: 'public',
    dataset_ids: ['operations.blue_line_punctuality'],
  },
  {
    id: 'revenue-monthly',
    title: 'รายได้ค่าโดยสารรายเดือน',
    category: 'รายได้และค่าโดยสาร',
    owner: 'ฝธด.',
    updated_at: '14 ธ.ค. 2569',
    classification: 'internal',
    dataset_ids: ['revenue.blue_line_monthly', 'revenue.purple_line_monthly'],
    min_role: ['analyst', 'data_owner', 'admin'],
    last_opened: 'เปิดเมื่อวาน',
  },
  {
    id: 'fare-rates-overview',
    title: 'อัตราค่าโดยสารและโปรโมชัน',
    category: 'รายได้และค่าโดยสาร',
    owner: 'ฝธด.',
    updated_at: '14 ธ.ค. 2569',
    classification: 'public',
    dataset_ids: ['fare.blue_line_rates', 'customer.promotions'],
  },
  {
    id: 'plan-projects-kpi',
    title: 'ความก้าวหน้าโครงการตามแผนแม่บท',
    category: 'ลูกค้าและโครงการตามแผน',
    owner: 'ฝทบ.',
    updated_at: '14 ธ.ค. 2569',
    classification: 'internal',
    dataset_ids: ['plan.km_projects', 'plan.innovation_projects'],
    min_role: ['analyst', 'data_owner', 'admin'],
  },
  {
    id: 'procurement-summary',
    title: 'ผลการจัดซื้อจัดจ้างและงบประหยัด',
    category: 'กฎหมายและการจัดซื้อจัดจ้าง',
    owner: 'ฝจบ.',
    updated_at: '14 ธ.ค. 2569',
    classification: 'public',
    dataset_ids: ['procurement.results'],
  },
  {
    id: 'stations-network',
    title: 'สถานีรถไฟฟ้าที่เปิดให้บริการ',
    category: 'โครงการ สถานี และอาคาร',
    owner: 'ฝพธ.',
    updated_at: '14 ธ.ค. 2569',
    classification: 'public',
    dataset_ids: ['station.stations_open'],
  },
  {
    id: 'hr-headcount',
    title: 'อัตรากำลังบุคลากรตามสังกัด',
    category: 'บุคลากรและโครงสร้างองค์กร',
    owner: 'ฝทบ.',
    updated_at: '15 ธ.ค. 2569',
    classification: 'confidential',
    dataset_ids: ['hr.employees'],
    min_role: ['data_owner', 'admin'],
  },
];

/**
 * Authoritative UI helper: dashboards the user has no permission to view MUST NOT be shown in menus/lists.
 */
export function canViewDashboard(d: DashboardItem, me: Me, grants: AccessGrant[] = []): boolean {
  if (me.roles.includes('admin')) return true;
  if (d.classification === 'secret') return false;
  if (me.roles.includes('executive')) return true;
  if (me.roles.includes('data_owner') && d.owner === me.departmentCode) return true;

  // Check active grants on any backing dataset
  const hasActiveGrant = grants.some(
    (g) => g.user_id === me.id && g.status === 'active' && d.dataset_ids.includes(g.dataset_id)
  );
  if (hasActiveGrant) return true;

  if (d.min_role && !d.min_role.some((r) => me.roles.includes(r))) {
    return false;
  }
  if (d.classification === 'confidential') {
    return false;
  }
  if (d.classification === 'internal' && me.roles.length === 1 && me.roles[0] === 'viewer') {
    return false;
  }
  return true;
}

export interface LineStat {
  key: 'blue' | 'purple' | 'yellow' | 'pink';
  label: string;
  shortLabel: string;
  color: string;
  todayRidership: number;
  punctuality: number;
  tripsMonthly: number;
  avgSpeedKmh: number;
  stationsCount: number;
  dailySeries: number[]; // 14 points (in thousands)
}

export const MRT_LINES: LineStat[] = [
  {
    key: 'blue',
    label: 'สายสีน้ำเงิน',
    shortLabel: 'น้ำเงิน',
    color: '#1b3668',
    todayRidership: 452310,
    punctuality: 99.91,
    tripsMonthly: 19111,
    avgSpeedKmh: 32.19,
    stationsCount: 38,
    dailySeries: [462, 474, 342, 318, 468, 481, 476, 489, 512, 355, 326, 484, 504, 492],
  },
  {
    key: 'purple',
    label: 'สายสีม่วง',
    shortLabel: 'ม่วง',
    color: '#6d28d9',
    todayRidership: 78950,
    punctuality: 99.9,
    tripsMonthly: 11443,
    avgSpeedKmh: 34.21,
    stationsCount: 16,
    dailySeries: [82, 85, 58, 52, 84, 87, 86, 89, 92, 60, 55, 86, 88, 84],
  },
  {
    key: 'yellow',
    label: 'สายสีเหลือง',
    shortLabel: 'เหลือง',
    color: '#b45309',
    todayRidership: 42180,
    punctuality: 99.9,
    tripsMonthly: 12578,
    avgSpeedKmh: 33.26,
    stationsCount: 23,
    dailySeries: [51, 53, 36, 34, 52, 54, 53, 55, 56, 37, 35, 53, 55, 52],
  },
  {
    key: 'pink',
    label: 'สายสีชมพู',
    shortLabel: 'ชมพู',
    color: '#be185d',
    todayRidership: 39040,
    punctuality: 99.91,
    tripsMonthly: 12422,
    avgSpeedKmh: 33.64,
    stationsCount: 30,
    dailySeries: [42, 44, 30, 28, 43, 45, 44, 46, 48, 31, 29, 44, 46, 43],
  },
];

export const TOP_STATIONS = [
  { name: 'สุขุมวิท', line: 'blue', avgDailyK: 62.1 },
  { name: 'สีลม', line: 'blue', avgDailyK: 55.4 },
  { name: 'เพชรบุรี', line: 'blue', avgDailyK: 48.9 },
  { name: 'จตุจักร', line: 'blue', avgDailyK: 44.2 },
  { name: 'พระราม 9', line: 'blue', avgDailyK: 41.7 },
  { name: 'ห้วยขวาง', line: 'blue', avgDailyK: 37.5 },
  { name: 'ลาดพร้าว', line: 'blue', avgDailyK: 35.8 },
  { name: 'บางซื่อ', line: 'blue', avgDailyK: 33.0 },
  { name: 'หัวลำโพง', line: 'blue', avgDailyK: 31.2 },
  { name: 'สามยอด', line: 'blue', avgDailyK: 18.4 },
];

export const REVENUE_MONTHLY_SERIES = [
  { month: 'ก.ค. 69', blueM: 438.2, purpleM: 52.1 },
  { month: 'ส.ค. 69', blueM: 444.6, purpleM: 53.0 },
  { month: 'ก.ย. 69', blueM: 449.9, purpleM: 53.4 },
  { month: 'ต.ค. 69', blueM: 458.3, purpleM: 54.3 },
  { month: 'พ.ย. 69', blueM: 463.1, purpleM: 55.2 },
  { month: 'ธ.ค. 69 (ประมาณการ)', blueM: 457.8, purpleM: 54.6 },
];

export const PLAN_BUDGET_SUMMARY = [
  { code: 'AP', name: 'แผนปฏิบัติการ', projects: 12, budgetM: 129.11, progressPct: 86 },
  { code: 'KM', name: 'แผนแม่บทการจัดการความรู้', projects: 10, budgetM: 75.66, progressPct: 81 },
  { code: 'IM', name: 'แผนแม่บทการจัดการนวัตกรรม', projects: 8, budgetM: 60.47, progressPct: 79 },
  { code: 'SM', name: 'แผนผู้มีส่วนได้ส่วนเสีย', projects: 8, budgetM: 59.01, progressPct: 88 },
];

export const WORKFORCE_BY_DEPT = [
  { dept: 'ฝ่ายปฏิบัติการ (ฝปก.)', count: 24, pct: 37 },
  { dept: 'ฝ่ายเทคโนโลยีสารสนเทศ (ฝทส.)', count: 17, pct: 26 },
  { dept: 'ฝ่ายบริหารทรัพยากรบุคคล (ฝทบ.)', count: 10, pct: 15 },
  { dept: 'ฝ่ายนโยบายและแผน (ฝนย.)', count: 8, pct: 12 },
  { dept: 'ฝ่ายจัดซื้อจัดจ้างและพัสดุ (ฝจบ.)', count: 6, pct: 10 },
];
