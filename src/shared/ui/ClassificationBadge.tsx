import { Lock, ShieldAlert, Globe, Building2 } from 'lucide-react';
import type { Classification } from '../types/api';
import { CLASSIFICATION_LABEL_TH } from '../utils/labels';

const CONFIG: Record<Classification, { className: string; icon: typeof Globe }> = {
  public: { className: 'badge badge-public', icon: Globe },
  internal: { className: 'badge badge-internal', icon: Building2 },
  confidential: { className: 'badge badge-confidential', icon: Lock },
  secret: { className: 'badge badge-secret', icon: ShieldAlert },
};

export function ClassificationBadge({ level }: { level: Classification }) {
  const { className, icon: Icon } = CONFIG[level];
  const label = CLASSIFICATION_LABEL_TH[level];
  return (
    <span className={className} title={`ชั้นความลับ: ${label}`}>
      <Icon size={11} />
      {label}
    </span>
  );
}
