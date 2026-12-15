import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useDemoStore } from '../../mocks/mockStore';

export function NotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useDemoStore();
  const navigate = useNavigate();
  const [unreadOnly, setUnreadOnly] = useState(false);

  const visible = unreadOnly ? notifications.filter((n) => n.unread) : notifications;

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">การแจ้งเตือน</h1>
          <p className="page-subtitle">ติดตามผลการอนุมัติคำขอสิทธิ์ การอัปเดตชุดข้อมูล และแจ้งเตือนคุณภาพข้อมูล</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className={`btn ${unreadOnly ? 'btn-primary' : ''}`}
            onClick={() => setUnreadOnly((v) => !v)}
          >
            {unreadOnly ? 'แสดงเฉพาะยังไม่อ่าน' : 'กรองเฉพาะยังไม่อ่าน'}
          </button>
          <button type="button" className="btn" onClick={markAllNotificationsRead}>
            <CheckCheck size={15} /> อ่านทั้งหมดแล้ว
          </button>
        </div>
      </div>

      <div className="card">
        {visible.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
            <Bell size={28} style={{ opacity: 0.4, marginBottom: 8 }} />
            <div>ไม่มีการแจ้งเตือน</div>
          </div>
        ) : (
          visible.map((n, i) => (
            <div
              key={n.id}
              onClick={() => {
                markNotificationRead(n.id);
                navigate(n.link);
              }}
              style={{
                padding: '16px 20px',
                borderTop: i === 0 ? 'none' : '1px solid var(--border)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                cursor: 'pointer',
                background: n.unread ? '#f8fafc' : '#fff',
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  marginTop: 7,
                  background: n.unread ? '#0f172a' : '#cbd5e1',
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: n.unread ? 600 : 500 }}>{n.title}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{n.body}</div>
              </div>
              <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>{n.time_label}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
