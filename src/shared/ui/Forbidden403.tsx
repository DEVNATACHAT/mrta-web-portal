import { ShieldX, Copy, Check, ArrowLeft, KeyRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { makeRequestId } from '../api/client';

interface Forbidden403Props {
  title?: string;
  detail?: string;
  requestId?: string;
  onRequestAccess?: () => void;
  compact?: boolean;
}

export function Forbidden403({
  title = 'ไม่มีสิทธิ์เข้าถึงส่วนนี้ (403 Forbidden)',
  detail = 'บทบาทหรือสิทธิ์ปัจจุบันของคุณไม่ครอบคลุมทรัพยากรนี้ ระบบควบคุมสิทธิ์จากส่วนกลาง (mrta-api-service) ไม่อนุญาตให้เข้าถึง',
  requestId,
  onRequestAccess,
  compact = false,
}: Forbidden403Props) {
  const navigate = useNavigate();
  const [reqId] = useState(() => requestId ?? makeRequestId());
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(reqId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="card"
      style={{
        padding: compact ? '36px 24px' : '56px 28px',
        textAlign: 'center',
        maxWidth: compact ? '100%' : 560,
        margin: compact ? '0' : '40px auto',
      }}
    >
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 14,
          background: '#fef2f2',
          color: '#dc2626',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 14,
        }}
      >
        <ShieldX size={26} />
      </div>
      <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>{title}</h2>
      <p style={{ margin: '0 auto 18px', maxWidth: 440, color: 'var(--text-muted)', fontSize: 13.5 }}>
        {detail}
      </p>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '5px 11px',
          borderRadius: 8,
          background: 'var(--bg-subtle)',
          fontSize: 12,
          color: 'var(--text-secondary)',
          marginBottom: 20,
        }}
      >
        <span className="mono">X-Request-Id: {reqId}</span>
        <button
          type="button"
          onClick={handleCopy}
          style={{
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            color: 'var(--text-secondary)',
            display: 'inline-flex',
            alignItems: 'center',
          }}
          title="คัดลอก Request ID"
        >
          {copied ? <Check size={13} color="#059669" /> : <Copy size={13} />}
        </button>
      </div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
        {onRequestAccess && (
          <button type="button" className="btn btn-primary" onClick={onRequestAccess}>
            <KeyRound size={15} />
            ขอสิทธิ์เข้าถึงข้อมูล
          </button>
        )}
        <button type="button" className="btn" onClick={() => navigate('/')}>
          <ArrowLeft size={15} />
          กลับหน้าแรก
        </button>
      </div>
    </div>
  );
}
