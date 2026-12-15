import { EyeOff } from 'lucide-react';

export function MaskedCell() {
  return (
    <span
      className="masked-cell"
      aria-label="ข้อมูลถูกปกปิด"
      title="คอลัมน์ PII ถูกปกปิดตามสิทธิ์ของคุณโดย mrta-api-service"
    >
      <EyeOff size={12} style={{ opacity: 0.65 }} />
      ●●●●
    </span>
  );
}
