import { AlertTriangle, RotateCcw } from 'lucide-react';
import type { Problem } from '../types/api';

interface ProblemAlertProps {
  problem: Problem;
  onRetry?: () => void;
}

export function ProblemAlert({ problem, onRetry }: ProblemAlertProps) {
  return (
    <div
      role="alert"
      style={{
        border: '1px solid #fecaca',
        background: '#fef2f2',
        borderRadius: 10,
        padding: '12px 14px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
        color: '#991b1b',
      }}
    >
      <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: 13.5 }}>
          {problem.title} (HTTP {problem.status})
        </div>
        {problem.detail && <div style={{ fontSize: 13, marginTop: 2 }}>{problem.detail}</div>}
        {problem.request_id && (
          <div className="mono" style={{ fontSize: 11.5, marginTop: 4, opacity: 0.75 }}>
            Request ID: {problem.request_id} · application/problem+json (RFC 9457)
          </div>
        )}
      </div>
      {onRetry && (
        <button type="button" className="btn btn-sm" onClick={onRetry}>
          <RotateCcw size={13} />
          ลองใหม่
        </button>
      )}
    </div>
  );
}
