import { useState } from 'react';
import { LayoutGrid, BookOpen, MessageSquare, KeyRound, Info, RefreshCw, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import type { Role } from '../../shared/types/api';

export function LoginPage() {
  const { loginAs } = useAuth();
  const [redirecting, setRedirecting] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role>('admin');

  const handleSsoLogin = (role: Role = selectedRole) => {
    setRedirecting(true);
    setTimeout(() => {
      loginAs(role);
    }, 450);
  };

  return (
    <div className="login-page">
      {/* Left Value Panel */}
      <div className="login-left">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="mrta-logo" style={{ width: 42, height: 42, fontSize: 13 }}>
            รฟม.
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#ffffff' }}>MRTA Data Portal</div>
            <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.8)' }}>การรถไฟฟ้าขนส่งมวลชนแห่งประเทศไทย</div>
          </div>
        </div>

        <div style={{ maxWidth: 420, margin: '48px 0' }}>
          <div style={{ display: 'inline-flex', gap: 6, marginBottom: 14 }}>
            <span style={{ width: 32, height: 4, borderRadius: 99, background: '#c81e2b' }} />
            <span style={{ width: 16, height: 4, borderRadius: 99, background: '#ffffff' }} />
          </div>
          <h1 style={{ fontSize: 34, lineHeight: 1.25, margin: '0 0 12px', fontWeight: 700, color: '#ffffff' }}>
            ข้อมูลองค์กรในที่เดียว
            <br />
            ตามสิทธิ์ของคุณ
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.82)', fontSize: 15, margin: '0 0 32px' }}>
            ดูแดชบอร์ด ค้นหาชุดข้อมูล และถามผู้ช่วย AI ภายในองค์กร
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.14)',
                  border: '1px solid rgba(255,255,255,0.25)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <LayoutGrid size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600, color: '#ffffff' }}>แดชบอร์ดตามบทบาท</div>
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.78)' }}>ผู้โดยสาร รายได้ และการเดินรถ 4 สาย</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.14)',
                  border: '1px solid rgba(255,255,255,0.25)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <BookOpen size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600, color: '#ffffff' }}>คลังข้อมูลองค์กร</div>
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.78)' }}>
                  55 ชุดข้อมูล พร้อมคำอธิบายคอลัมน์และคะแนนคุณภาพ
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.14)',
                  border: '1px solid rgba(255,255,255,0.25)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <MessageSquare size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600, color: '#ffffff' }}>ผู้ช่วย AI</div>
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.78)' }}>
                  ตอบจากข้อมูลที่คุณมีสิทธิ์เท่านั้น ภายในองค์กร
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)' }}>© 2569 ฝ่ายเทคโนโลยีสารสนเทศ รฟม.</div>
      </div>

      {/* Right SSO Panel */}
      <div className="login-right">
        <div style={{ width: '100%', maxWidth: 400 }}>
          <h2 style={{ fontSize: 24, margin: '0 0 6px' }}>เข้าสู่ระบบ</h2>
          <p style={{ color: 'var(--text-muted)', margin: '0 0 24px' }}>
            ใช้บัญชีเดียวกับระบบงานภายในของ รฟม.
          </p>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            style={{ width: '100%' }}
            disabled={redirecting}
            onClick={() => handleSsoLogin(selectedRole)}
          >
            {redirecting ? <RefreshCw size={17} className="spin" /> : <KeyRound size={17} />}
            {redirecting ? 'กำลังพาไปยังระบบยืนยันตัวตนองค์กร...' : 'เข้าสู่ระบบด้วยบัญชีองค์กร'}
          </button>

          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'flex-start',
              marginTop: 14,
              fontSize: 12.5,
              color: 'var(--text-muted)',
            }}
          >
            <Info size={15} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>ระบบจะเชื่อมต่อไปยังหน้ายืนยันตัวตนกลางขององค์กร แล้วกลับมาที่หน้านี้อัตโนมัติ</span>
          </div>

          <div
            style={{
              marginTop: 24,
              padding: 16,
              borderRadius: 14,
              border: '1px solid var(--border)',
              background: '#f8faff',
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)', marginBottom: 10 }}>
              เข้าชมระบบตามบทบาทผู้ใช้งาน
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {(
                [
                  { role: 'executive', label: 'ผู้บริหาร', sub: 'วิชัย · ภาพรวม แดชบอร์ด และผู้ช่วย AI' },
                  { role: 'admin', label: 'ผู้ดูแลระบบ', sub: 'ศิริพร · ทุกเมนูและประวัติการใช้งาน' },
                  { role: 'data_owner', label: 'เจ้าของข้อมูล', sub: 'ประเสริฐ · อนุมัติคำขอสิทธิ์' },
                  { role: 'analyst', label: 'นักวิเคราะห์', sub: 'นที · คลังข้อมูลและผู้ช่วย AI' },
                  { role: 'viewer', label: 'ผู้ใช้งานทั่วไป', sub: 'ธนกร · สิทธิ์มาตรฐาน' },
                ] as const
              ).map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => {
                    setSelectedRole(item.role);
                    handleSsoLogin(item.role);
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '10px 11px',
                    borderRadius: 10,
                    border: selectedRole === item.role ? '1.5px solid var(--primary)' : '1px solid var(--border)',
                    background: '#fff',
                    cursor: 'pointer',
                    transition: 'border-color 0.15s',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--ink-black)' }}>{item.label}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>{item.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              marginTop: 18,
              paddingTop: 16,
              borderTop: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12.5,
              color: 'var(--text-muted)',
            }}
          >
            <span>ติดปัญหา? ติดต่อฝ่ายเทคโนโลยีสารสนเทศ</span>
            <span>นโยบายการใช้ข้อมูล</span>
          </div>
        </div>
      </div>
    </div>
  );
}
