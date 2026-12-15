export function fmtNumber(n: number): string {
  return new Intl.NumberFormat('th-TH').format(n);
}

export function fmtDateTimeBE(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('th-TH-u-ca-buddhist', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Bangkok',
  }).format(d);
}

export function fmtDateBE(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('th-TH-u-ca-buddhist', {
    dateStyle: 'medium',
    timeZone: 'Asia/Bangkok',
  }).format(d);
}

export function refreshLabelTH(refresh: string): string {
  const map: Record<string, string> = {
    daily: 'รายวัน 06:00 น.',
    monthly: 'รายเดือน',
    quarterly: 'รายไตรมาส',
    yearly: 'รายปี',
    on_change: 'เมื่อมีการเปลี่ยนแปลง',
  };
  return map[refresh] ?? refresh;
}
