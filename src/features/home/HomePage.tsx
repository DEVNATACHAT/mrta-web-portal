import { Link, useNavigate } from 'react-router-dom';
import { Train, TrendingUp, Clock, ChevronRight, MessageSquare, Building2 } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { useDemoStore } from '../../mocks/mockStore';
import { DASHBOARDS, MRT_LINES, canViewDashboard } from '../../mocks/dashboardData';
import { fmtNumber } from '../../shared/utils/formatDate';

export function HomePage() {
  const { me } = useAuth();
  const { grants, notifications, sessions, markNotificationRead, markAllNotificationsRead } = useDemoStore();
  const navigate = useNavigate();

  const totalToday = MRT_LINES.reduce((sum, l) => sum + l.todayRidership, 0);
  const totalStations = MRT_LINES.reduce((sum, l) => sum + l.stationsCount, 0);
  const canViewRevenue = !me.roles.includes('viewer') || me.roles.length > 1;
  const recentDashboards = DASHBOARDS.filter((d) => canViewDashboard(d, me, grants)).slice(0, 3);

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">สวัสดี คุณ{me.name.split(' ')[0]}</h1>
          <p className="page-subtitle">วันอังคารที่ 15 ธันวาคม 2569 · อัปเดตข้อมูลล่าสุด 06:00 น.</p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 13px',
            borderRadius: 999,
            background: '#ffffff',
            border: '1px solid var(--border)',
            fontSize: 12.5,
            fontWeight: 500,
            color: 'var(--text-secondary)',
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#15803d',
              display: 'inline-block',
            }}
          />
          <span>เชื่อมต่อข้อมูล 4 สายปกติ</span>
        </div>
      </div>

      {/* 3 KPI Cards */}
      <div className="kpi-grid">
        {/* Card 1: Ridership */}
        <div className="card card-pad kpi-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 14 }}>
            <div className="icon-tile icon-tile-blue">
              <Train size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--ink-black)' }}>ผู้โดยสารวันนี้ · 4 สาย</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>ถึง 06:00 น.</div>
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <span className="kpi-value">{fmtNumber(totalToday)}</span>
            <span className="kpi-unit">คน</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {MRT_LINES.map((line) => (
              <div key={line.key} style={{ display: 'grid', gridTemplateColumns: '76px 1fr 62px', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{line.label}</span>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${Math.max(8, Math.round((line.todayRidership / 460000) * 100))}%`,
                      background: line.color,
                    }}
                  />
                </div>
                <span style={{ fontSize: 12.5, textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                  {fmtNumber(line.todayRidership)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Monthly Revenue (shown only if permitted; otherwise show public Stations KPI) */}
        {canViewRevenue ? (
          <div className="card card-pad kpi-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 14 }}>
                <div className="icon-tile icon-tile-dark">
                  <TrendingUp size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--ink-black)' }}>รายได้ค่าโดยสารเดือนนี้</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>สายสีน้ำเงิน + ม่วง</div>
                </div>
              </div>
              <div>
                <span className="kpi-value">512.4</span>
                <span className="kpi-unit">ล้านบาท</span>
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--success)', marginTop: 4, fontWeight: 500 }}>
                +2.1% เทียบช่วงเดียวกันเดือนก่อน
              </div>
            </div>

            <div>
              <svg viewBox="0 0 280 58" style={{ width: '100%', height: 58, marginTop: 12 }}>
                <polyline
                  fill="none"
                  stroke="#1b3668"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points="4,48 26,42 48,44 70,36 92,38 114,32 136,34 158,28 180,30 202,22 224,25 246,16 274,12"
                />
              </svg>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>สายสีน้ำเงิน + ม่วง · 1–14 ธ.ค. 2569</div>
            </div>
          </div>
        ) : (
          <div className="card card-pad kpi-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 14 }}>
              <div className="icon-tile icon-tile-dark">
                <Building2 size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--ink-black)' }}>สถานีเปิดให้บริการ</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>โครงข่าย 4 เส้นทาง</div>
              </div>
            </div>
            <div style={{ marginBottom: 16 }}>
              <span className="kpi-value">{totalStations}</span>
              <span className="kpi-unit">สถานี</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {MRT_LINES.map((line) => (
                <div key={line.key} style={{ display: 'grid', gridTemplateColumns: '76px 1fr 56px', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{line.label}</span>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.round((line.stationsCount / 40) * 100)}%`,
                        background: line.color,
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 12.5, textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    {line.stationsCount} แห่ง
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Card 3: Punctuality */}
        <div className="card card-pad kpi-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 14 }}>
            <div className="icon-tile icon-tile-white">
              <Clock size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--ink-black)' }}>ความตรงต่อเวลา</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>เป้าหมาย ≥ 99.50%</div>
            </div>
          </div>
          <div>
            <span className="kpi-value">99.86</span>
            <span className="kpi-unit">%</span>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4, marginBottom: 14 }}>
            ผ่านเกณฑ์ทุกสาย · เดือนนี้
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {MRT_LINES.map((line) => (
              <div key={line.key} style={{ display: 'grid', gridTemplateColumns: '56px 1fr 44px', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{line.shortLabel}</span>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.round((line.punctuality - 99) * 100)}%`, background: '#475569' }}
                  />
                </div>
                <span style={{ fontSize: 12.5, textAlign: 'right', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
                  {line.punctuality.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lower Grid: Left (Permitted Dashboards + Recent AI Chats) / Right (Notifications) */}
      <div className="home-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Permitted Dashboards */}
          {recentDashboards.length > 0 && (
            <div className="card card-pad">
              <div className="card-header">
                <h2 className="card-title">แดชบอร์ดที่ใช้งานได้</h2>
                <Link to="/dashboards" style={{ fontSize: 13, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                  ดูทั้งหมด <ChevronRight size={15} />
                </Link>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                {recentDashboards.map((d, idx) => (
                  <div
                    key={d.id}
                    className="dashboard-thumb-card"
                    onClick={() => navigate(`/dashboards/${d.id}`)}
                  >
                    <div
                      style={{
                        height: 86,
                        borderRadius: 10,
                        background: '#f8fafc',
                        border: '1px solid var(--border)',
                        padding: 12,
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'center',
                        marginBottom: 10,
                      }}
                    >
                      {idx === 0 && (
                        <svg viewBox="0 0 180 54" style={{ width: '100%', height: 50 }}>
                          <polyline
                            fill="none"
                            stroke="#1b3668"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points="6,18 22,15 32,38 42,38 54,16 78,19 88,42 98,42 110,18 136,13 146,34 156,34 166,14 176,16"
                          />
                          <polyline
                            fill="none"
                            stroke="#c81e2b"
                            strokeWidth="1.6"
                            strokeDasharray="3 3"
                            points="6,44 32,46 54,42 88,48 110,43 146,45 176,41"
                          />
                        </svg>
                      )}
                      {idx === 1 && (
                        <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', height: 50, width: '100%', justifyContent: 'center' }}>
                          {[22, 32, 26, 40, 35, 44, 38, 48].map((h, i) => (
                            <div
                              key={i}
                              style={{
                                width: 10,
                                height: h,
                                background: i === 7 ? '#1b3668' : '#cbd5e1',
                                borderRadius: '3px 3px 1px 1px',
                              }}
                            />
                          ))}
                        </div>
                      )}
                      {idx === 2 && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, width: '100%', alignSelf: 'center' }}>
                          {[
                            { v: '99.9%', c: '#1b3668' },
                            { v: '612k', c: '#334155' },
                            { v: '+3.4%', c: '#15803d' },
                          ].map((m, i) => (
                            <div
                              key={i}
                              style={{
                                height: 40,
                                borderRadius: 7,
                                background: '#ffffff',
                                border: '1px solid var(--border)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 11.5,
                                fontWeight: 700,
                                color: m.c,
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              {m.v}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 2 }}>{d.category}</div>
                    <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--ink-black)' }}>{d.title}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent AI Chats (only shown if AI is enabled for this role) */}
          {me.permissions.ai_enabled && (
            <div className="card card-pad">
              <div className="card-header">
                <h2 className="card-title">แชต AI ล่าสุด</h2>
                <Link to="/ai" style={{ fontSize: 13, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                  เปิดผู้ช่วย AI <ChevronRight size={15} />
                </Link>
              </div>
              <div>
                {sessions.slice(0, 3).map((s, i) => (
                  <div
                    key={s.id}
                    onClick={() => navigate(`/ai/${s.id}`)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '11px 6px',
                      borderTop: i === 0 ? 'none' : '1px solid var(--border)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                      <MessageSquare size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 500, fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {s.title}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {s.group} · {s.messages.length} ข้อความ
                        </div>
                      </div>
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--text-faint)', whiteSpace: 'nowrap' }}>{s.updated_label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Notifications Card */}
        <div className="card card-pad">
          <div className="card-header">
            <h2 className="card-title">การแจ้งเตือน</h2>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              style={{ border: 'none', background: 'none', color: 'var(--text-muted)', fontSize: 12.5, cursor: 'pointer' }}
            >
              อ่านทั้งหมดแล้ว
            </button>
          </div>
          <div>
            {notifications.slice(0, 5).map((n, i) => (
              <div
                key={n.id}
                onClick={() => {
                  markNotificationRead(n.id);
                  navigate(n.link);
                }}
                style={{
                  display: 'flex',
                  gap: 10,
                  padding: '11px 0',
                  borderTop: i === 0 ? 'none' : '1px solid var(--border)',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    marginTop: 6,
                    flexShrink: 0,
                    background: n.unread ? 'var(--primary)' : 'transparent',
                    border: n.unread ? 'none' : '1.5px solid #cbd5e1',
                  }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: n.unread ? 600 : 500, fontSize: 13.5 }}>{n.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    {n.body} · {n.time_label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
