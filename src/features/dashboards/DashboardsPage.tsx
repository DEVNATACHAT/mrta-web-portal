import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Search,
  BarChart3,
  RefreshCw,
  Calendar,
  ShieldCheck,
  Database,
  Train,
  Clock,
  Banknote,
  Briefcase,
  Scale,
  Building2,
  Users,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { useDemoStore } from '../../mocks/mockStore';
import {
  CATALOG_CATEGORIES,
  DASHBOARDS,
  MRT_LINES,
  PLAN_BUDGET_SUMMARY,
  REVENUE_MONTHLY_SERIES,
  TOP_STATIONS,
  WORKFORCE_BY_DEPT,
  canViewDashboard,
} from '../../mocks/dashboardData';
import type { CatalogCategory, DashboardItem } from '../../shared/types/api';
import { Forbidden403 } from '../../shared/ui/Forbidden403';
import { fmtNumber } from '../../shared/utils/formatDate';
import { cfg } from '../../shared/config';
import { mrtaApi } from '../../shared/api/registry';
import { useToast } from '../../shared/ui/Toast';

type LineFilter = 'all' | 'blue' | 'purple' | 'yellow' | 'pink';

function CategoryIcon({ category, active }: { category: CatalogCategory; active?: boolean }) {
  const color = active ? '#1b3668' : '#64748b';
  switch (category) {
    case 'จำนวนผู้โดยสาร':
      return <Train size={15} color={color} />;
    case 'การเดินรถและคุณภาพบริการ':
      return <Clock size={15} color={color} />;
    case 'รายได้และค่าโดยสาร':
      return <Banknote size={15} color={color} />;
    case 'ลูกค้าและโครงการตามแผน':
      return <Briefcase size={15} color={color} />;
    case 'กฎหมายและการจัดซื้อจัดจ้าง':
      return <Scale size={15} color={color} />;
    case 'โครงการ สถานี และอาคาร':
      return <Building2 size={15} color={color} />;
    case 'บุคลากรและโครงสร้างองค์กร':
      return <Users size={15} color={color} />;
    default:
      return <BarChart3 size={15} color={color} />;
  }
}

export function DashboardsPage() {
  const { dashboardId } = useParams<{ dashboardId?: string }>();
  const navigate = useNavigate();
  const { me } = useAuth();
  const { grants, settings, addAuditLog } = useDemoStore();
  const { pushToast } = useToast();

  const [search, setSearch] = useState('');
  const [lineFilter, setLineFilter] = useState<LineFilter>('all');
  const [dateRange, setDateRange] = useState('1 ต.ค. 2569 – 30 พ.ย. 2569');
  const [tokenSecondsLeft, setTokenSecondsLeft] = useState(settings.guestTokenTtlSeconds);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Only expose dashboards that the current user is permitted to view
  const accessibleDashboards = useMemo(
    () => DASHBOARDS.filter((d) => canViewDashboard(d, me, grants)),
    [me, grants]
  );

  // If user switches persona while viewing a dashboard that is no longer permitted, jump cleanly to first permitted dashboard
  const prevUserIdRef = useRef(me.id);
  useEffect(() => {
    if (prevUserIdRef.current !== me.id) {
      prevUserIdRef.current = me.id;
      if (dashboardId && !accessibleDashboards.some((d) => d.id === dashboardId)) {
        if (accessibleDashboards[0]) {
          navigate(`/dashboards/${accessibleDashboards[0].id}`, { replace: true });
        } else {
          navigate('/dashboards', { replace: true });
        }
      }
    }
  }, [me.id, dashboardId, accessibleDashboards, navigate]);

  const requestedDashboard = dashboardId ? DASHBOARDS.find((d) => d.id === dashboardId) : undefined;
  const isDirectForbidden = Boolean(requestedDashboard && !canViewDashboard(requestedDashboard, me, grants));
  const selected: DashboardItem | undefined = isDirectForbidden
    ? requestedDashboard
    : accessibleDashboards.find((d) => d.id === dashboardId) ?? accessibleDashboards[0];

  // Guest token countdown
  useEffect(() => {
    if (!selected || isDirectForbidden) return;
    setTokenSecondsLeft(settings.guestTokenTtlSeconds);
    const timer = setInterval(() => {
      setTokenSecondsLeft((s) => (s <= 1 ? settings.guestTokenTtlSeconds : s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [selected?.id, isDirectForbidden, settings.guestTokenTtlSeconds]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return accessibleDashboards;
    return accessibleDashboards.filter(
      (d) => d.title.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)
    );
  }, [accessibleDashboards, search]);

  const visibleLines = lineFilter === 'all' ? MRT_LINES : MRT_LINES.filter((l) => l.key === lineFilter);
  const avgDaily = Math.round(visibleLines.reduce((acc, l) => acc + l.todayRidership * 0.977, 0));
  const peakDay = Math.round(avgDaily * 1.123);
  const totalPeriodM = ((avgDaily * 61) / 1_000_000).toFixed(2);
  const showLineFilter =
    selected?.category === 'จำนวนผู้โดยสาร' ||
    selected?.category === 'การเดินรถและคุณภาพบริการ' ||
    selected?.category === 'โครงการ สถานี และอาคาร';

  const handleRefresh = () => {
    if (!selected) return;
    setIsRefreshing(true);
    setTokenSecondsLeft(settings.guestTokenTtlSeconds);
    if (cfg.apiMode === 'http') {
      void mrtaApi.dashboards.createGuestToken(selected.id).catch(() => {});
    }
    addAuditLog({
      actor: me.name,
      action: 'dashboard.guest_token',
      resource: selected.title,
      resource_type: 'dashboard',
      result: 'สำเร็จ',
      result_code: 200,
      details: { dashboard_id: selected.id, ttl_seconds: settings.guestTokenTtlSeconds, rls_applied: true },
    });
    setTimeout(() => {
      setIsRefreshing(false);
      pushToast('รีเฟรชข้อมูลแดชบอร์ดเรียบร้อยแล้ว', 'info');
    }, 300);
  };

  // Build SVG polyline points for 14-day ridership series
  const maxY = lineFilter === 'all' || lineFilter === 'blue' ? 540 : 110;
  const toPoints = (series: number[]) =>
    series
      .map((v, i) => {
        const x = 36 + (i / (series.length - 1)) * 454;
        const y = 185 - (v / maxY) * 160;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  if (!selected) {
    return (
      <div className="page-content">
        <div className="card" style={{ padding: '48px 24px', textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>ยังไม่มีแดชบอร์ดที่เปิดสิทธิ์สำหรับบัญชีนี้</h2>
          <p style={{ color: 'var(--text-muted)', margin: '0 0 18px' }}>
            คุณสามารถค้นหาชุดข้อมูลในคลังข้อมูลและส่งคำขอสิทธิ์เพื่อเข้าถึงรายงานเพิ่มเติมได้
          </p>
          <Link to="/catalog" className="btn btn-primary">
            ไปที่คลังข้อมูล
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      {/* Mobile / Tablet Dashboard Selector */}
      <div className="mobile-dash-select">
        <label className="form-label" htmlFor="mobile-dashboard-picker">
          เลือกแดชบอร์ด ({accessibleDashboards.length} รายการที่มีสิทธิ์)
        </label>
        <select
          id="mobile-dashboard-picker"
          className="select"
          value={isDirectForbidden ? '' : selected.id}
          onChange={(e) => {
            if (e.target.value) navigate(`/dashboards/${e.target.value}`);
          }}
        >
          {CATALOG_CATEGORIES.map((cat) => {
            const items = accessibleDashboards.filter((d) => d.category === cat);
            if (items.length === 0) return null;
            return (
              <optgroup key={cat} label={cat}>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </div>

      <div className="dashboard-layout">
        {/* Left Dashboard List (Aligned with 7 Data Catalog categories, authorized only) */}
        <aside className="card card-pad dashboard-sidebar">
          <div style={{ position: 'relative', marginBottom: 14 }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 32, height: 36 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาแดชบอร์ด"
            />
          </div>

          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 12, paddingLeft: 2 }}>
            แสดงเฉพาะแดชบอร์ดที่มีสิทธิ์ ({accessibleDashboards.length} รายการ)
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {CATALOG_CATEGORIES.map((cat) => {
              const items = filteredList.filter((d) => d.category === cat);
              if (items.length === 0) return null;
              return (
                <div key={cat}>
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: 5,
                      paddingLeft: 8,
                    }}
                  >
                    {cat}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {items.map((item) => {
                      const active = !isDirectForbidden && item.id === selected.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigate(`/dashboards/${item.id}`)}
                          className={`dashboard-nav-btn ${active ? 'active' : ''}`}
                        >
                          <CategoryIcon category={item.category} active={active} />
                          <span style={{ flex: 1, lineHeight: 1.35 }}>{item.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {filteredList.length === 0 && (
              <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '12px 6px', textAlign: 'center' }}>
                ไม่พบแดชบอร์ดที่ค้นหา
              </div>
            )}
          </div>
        </aside>

        {/* Right Embedded Dashboard Panel */}
        <section style={{ minWidth: 0 }}>
          <div className="page-header" style={{ marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)', marginBottom: 4 }}>
                หมวด{selected.category}
              </div>
              <h1 className="page-title">{selected.title}</h1>
              <p className="page-subtitle">
                เจ้าของข้อมูล {selected.owner} · อัปเดตล่าสุด {selected.updated_at}
              </p>
            </div>
            {!isDirectForbidden && (
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn" onClick={handleRefresh}>
                  <RefreshCw size={15} />
                  รีเฟรช
                </button>
              </div>
            )}
          </div>

          {isDirectForbidden ? (
            <Forbidden403
              compact
              title="ไม่มีสิทธิ์ดูแดชบอร์ดนี้ (403)"
              detail={`แดชบอร์ด "${selected.title}" อยู่นอกเหนือสิทธิ์ของบทบาทปัจจุบัน`}
            />
          ) : (
            <>
              {/* Filter Bar */}
              <div
                className="card"
                style={{
                  padding: '12px 14px',
                  marginBottom: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>ช่วงเวลา</span>
                    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                      <Calendar size={14} style={{ position: 'absolute', left: 10, color: 'var(--text-muted)' }} />
                      <select
                        className="select"
                        style={{ paddingLeft: 32, height: 34, width: 215 }}
                        value={dateRange}
                        onChange={(e) => setDateRange(e.target.value)}
                      >
                        <option>1 ต.ค. 2569 – 30 พ.ย. 2569</option>
                        <option>1 พ.ย. 2569 – 14 ธ.ค. 2569</option>
                        <option>ปีงบประมาณ 2569 (ทั้งปี)</option>
                      </select>
                    </div>
                  </div>

                  {showLineFilter && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>สาย</span>
                      {(
                        [
                          { id: 'all', label: 'ทั้งหมด' },
                          { id: 'blue', label: 'น้ำเงิน' },
                          { id: 'purple', label: 'ม่วง' },
                          { id: 'yellow', label: 'เหลือง' },
                          { id: 'pink', label: 'ชมพู' },
                        ] as const
                      ).map((pill) => (
                        <button
                          key={pill.id}
                          type="button"
                          onClick={() => setLineFilter(pill.id)}
                          className={`catalog-pill ${lineFilter === pill.id ? 'active' : ''}`}
                          style={{ padding: '4px 12px', fontSize: 12.5 }}
                        >
                          {pill.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button type="button" className="btn btn-primary btn-sm" onClick={handleRefresh}>
                  ใช้ตัวกรอง
                </button>
              </div>

              {/* Dashboard Canvas */}
              <div
                className="card"
                style={{
                  padding: 18,
                  background: '#ffffff',
                  opacity: isRefreshing ? 0.65 : 1,
                  transition: 'opacity 0.2s ease',
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '4px 11px',
                    borderRadius: 999,
                    border: '1px solid #d1fae5',
                    background: '#f0fdf4',
                    fontSize: 12,
                    fontWeight: 500,
                    color: '#15803d',
                    marginBottom: 16,
                  }}
                >
                  <ShieldCheck size={14} color="#15803d" />
                  <span>
                    สิทธิ์ข้อมูลระดับแผนก ({me.departmentCode}) · ต่ออายุสิทธิ์อัตโนมัติ ({Math.floor(tokenSecondsLeft / 60)}:
                    {String(tokenSecondsLeft % 60).padStart(2, '0')})
                  </span>
                </div>

                {/* Category 1: จำนวนผู้โดยสาร */}
                {selected.category === 'จำนวนผู้โดยสาร' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 500 }}>ผู้โดยสารเฉลี่ย / วัน</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{fmtNumber(avgDaily)}</div>
                        <div style={{ fontSize: 12, color: 'var(--success)', marginTop: 3, fontWeight: 500 }}>+3.4% เทียบช่วงก่อน</div>
                      </div>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 500 }}>สูงสุดในช่วง</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{fmtNumber(peakDay)}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>ศุกร์ 27 พ.ย. 2569</div>
                      </div>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 500 }}>วันทำงาน / วันหยุด</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
                          {Math.round((avgDaily * 1.09) / 1000)}k / {Math.round((avgDaily * 0.76) / 1000)}k
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>ค่าเฉลี่ยต่อวัน</div>
                      </div>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 500 }}>ผู้โดยสารรวม</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{totalPeriodM} ล้าน</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>61 วัน ({dateRange})</div>
                      </div>
                    </div>

                    <div className="dashboard-charts-grid">
                      <div className="card card-pad">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                          <strong style={{ fontSize: 14 }}>ผู้โดยสารรายวัน แยกตามสาย (พันคน)</strong>
                          <div style={{ display: 'flex', gap: 10, fontSize: 12, flexWrap: 'wrap' }}>
                            {visibleLines.map((l) => (
                              <span key={l.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                <span style={{ width: 10, height: 3, background: l.color, borderRadius: 2 }} />
                                {l.shortLabel}
                              </span>
                            ))}
                          </div>
                        </div>

                        <svg viewBox="0 0 510 215" style={{ width: '100%', height: 'auto', maxHeight: 230 }}>
                          {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
                            const y = 185 - t * 160;
                            const labelVal = Math.round(t * maxY);
                            return (
                              <g key={i}>
                                <line x1="36" y1={y} x2="494" y2={y} stroke="#e2e8f0" strokeWidth="1" />
                                <text x="30" y={y + 4} textAnchor="end" fontSize="10.5" fill="#94a3b8">
                                  {labelVal === 0 ? '0' : `${labelVal}k`}
                                </text>
                              </g>
                            );
                          })}
                          {visibleLines.map((line) => (
                            <polyline
                              key={line.key}
                              fill="none"
                              stroke={line.color}
                              strokeWidth="2.2"
                              strokeLinejoin="round"
                              strokeLinecap="round"
                              points={toPoints(line.dailySeries)}
                            />
                          ))}
                          {['1 ต.ค.', '16 ต.ค.', '1 พ.ย.', '16 พ.ย.', '30 พ.ย.'].map((lbl, idx) => (
                            <text key={lbl} x={36 + (idx / 4) * 454} y="204" textAnchor="middle" fontSize="10.5" fill="#94a3b8">
                              {lbl}
                            </text>
                          ))}
                        </svg>
                      </div>

                      <div className="card card-pad">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                          <strong style={{ fontSize: 14 }}>10 สถานีผู้โดยสารสูงสุด</strong>
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>เฉลี่ย/วัน</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                          {TOP_STATIONS.map((st) => (
                            <div key={st.name} style={{ display: 'grid', gridTemplateColumns: '68px 1fr 42px', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{st.name}</span>
                              <div className="progress-track" style={{ height: 7 }}>
                                <div
                                  className="progress-fill"
                                  style={{ width: `${Math.round((st.avgDailyK / 65) * 100)}%`, background: '#64748b' }}
                                />
                              </div>
                              <span style={{ fontSize: 12, textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                                {st.avgDailyK.toFixed(1)}k
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Category 2: การเดินรถและคุณภาพบริการ */}
                {selected.category === 'การเดินรถและคุณภาพบริการ' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>ความตรงต่อเวลาเฉลี่ย</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>99.90%</div>
                        <div style={{ fontSize: 12, color: 'var(--success)', marginTop: 3 }}>ผ่านเกณฑ์ ≥ 99.50% ทุกสาย</div>
                      </div>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>จำนวนเที่ยวเดินรถรวม / เดือน</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
                          {fmtNumber(visibleLines.reduce((s, l) => s + l.tripsMonthly, 0))}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>เที่ยวเดินรถ ({visibleLines.length} สาย)</div>
                      </div>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>ความเร็วเฉลี่ยเชิงพาณิชย์</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
                          {(visibleLines.reduce((s, l) => s + l.avgSpeedKmh, 0) / visibleLines.length).toFixed(2)} กม./ชม.
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>ค่าเฉลี่ยตลอดวัน</div>
                      </div>
                    </div>

                    <div className="dashboard-charts-grid">
                      <div className="card card-pad">
                        <strong style={{ fontSize: 14, display: 'block', marginBottom: 14 }}>จำนวนเที่ยวเดินรถต่อเดือน แยกตามสาย</strong>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                          {visibleLines.map((l) => (
                            <div key={l.key} style={{ display: 'grid', gridTemplateColumns: '92px 1fr 70px', alignItems: 'center', gap: 10 }}>
                              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{l.label}</span>
                              <div className="progress-track" style={{ height: 9 }}>
                                <div
                                  className="progress-fill"
                                  style={{ width: `${Math.round((l.tripsMonthly / 20000) * 100)}%`, background: l.color }}
                                />
                              </div>
                              <span style={{ fontSize: 12.5, textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                                {fmtNumber(l.tripsMonthly)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="card card-pad">
                        <strong style={{ fontSize: 14, display: 'block', marginBottom: 14 }}>ความตรงต่อเวลาและความเร็วเฉลี่ย</strong>
                        <div className="table-wrap">
                          <table className="data-table">
                            <thead>
                              <tr>
                                <th>สายรถไฟฟ้า</th>
                                <th>ตรงต่อเวลา</th>
                                <th>ความเร็ว (กม./ชม.)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {visibleLines.map((l) => (
                                <tr key={l.key}>
                                  <td style={{ fontWeight: 500 }}>{l.label}</td>
                                  <td style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--success)', fontWeight: 600 }}>
                                    {l.punctuality.toFixed(2)}%
                                  </td>
                                  <td style={{ fontVariantNumeric: 'tabular-nums' }}>{l.avgSpeedKmh.toFixed(2)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Category 3: รายได้และค่าโดยสาร */}
                {selected.category === 'รายได้และค่าโดยสาร' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>รายได้เดือนล่าสุด (น้ำเงิน + ม่วง)</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>512.4 ล้านบาท</div>
                        <div style={{ fontSize: 12, color: 'var(--success)', marginTop: 3 }}>+2.1% เทียบช่วงก่อน</div>
                      </div>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>ค่าโดยสารสายสีน้ำเงิน</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>17–45 บาท</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>ตามระยะทาง (ผู้ใหญ่)</div>
                      </div>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>นโยบายสายสีม่วง</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>สูงสุด 20 บาท</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>ตลอดสาย · สิทธิ์ผู้สูงอายุลด 50%</div>
                      </div>
                    </div>

                    <div className="card card-pad">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                        <strong style={{ fontSize: 14 }}>รายได้ค่าโดยสารรายเดือน (ล้านบาท)</strong>
                        <div style={{ display: 'flex', gap: 14, fontSize: 12 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <span style={{ width: 10, height: 10, borderRadius: 2, background: '#1b3668' }} /> สายสีน้ำเงิน
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <span style={{ width: 10, height: 10, borderRadius: 2, background: '#6d28d9' }} /> สายสีม่วง
                          </span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                        {REVENUE_MONTHLY_SERIES.map((row) => {
                          const total = row.blueM + row.purpleM;
                          return (
                            <div key={row.month} style={{ display: 'grid', gridTemplateColumns: '118px 1fr 78px', alignItems: 'center', gap: 10 }}>
                              <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{row.month}</span>
                              <div style={{ display: 'flex', height: 10, borderRadius: 999, overflow: 'hidden', background: '#e6ebf4' }}>
                                <div style={{ width: `${(row.blueM / 540) * 100}%`, background: '#1b3668' }} />
                                <div style={{ width: `${(row.purpleM / 540) * 100}%`, background: '#6d28d9' }} />
                              </div>
                              <span style={{ fontSize: 12.5, textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                                {total.toFixed(1)} ลบ.
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {/* Category 4: ลูกค้าและโครงการตามแผน */}
                {selected.category === 'ลูกค้าและโครงการตามแผน' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>โครงการตามแผนทั้งหมด</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>38 โครงการ</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>4 แผนแม่บทหลัก</div>
                      </div>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>งบประมาณรวม</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>324.25 ล้านบาท</div>
                        <div style={{ fontSize: 12, color: 'var(--success)', marginTop: 3 }}>เบิกจ่ายตามแผน 83.5%</div>
                      </div>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>เรื่องร้องเรียน/สอบถาม</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>4,122 รายการ</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>ช่องทางหลัก Call Center 1543</div>
                      </div>
                    </div>

                    <div className="card card-pad">
                      <strong style={{ fontSize: 14, display: 'block', marginBottom: 14 }}>ความก้าวหน้าและงบประมาณแยกตามแผนแม่บท</strong>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        {PLAN_BUDGET_SUMMARY.map((p) => (
                          <div key={p.code}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 13 }}>
                              <span>
                                <strong>{p.code}</strong> · {p.name} ({p.projects} โครงการ)
                              </span>
                              <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
                                {p.budgetM.toFixed(2)} ลบ. · {p.progressPct}%
                              </span>
                            </div>
                            <div className="progress-track" style={{ height: 8 }}>
                              <div className="progress-fill" style={{ width: `${p.progressPct}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Category 5: กฎหมายและการจัดซื้อจัดจ้าง */}
                {selected.category === 'กฎหมายและการจัดซื้อจัดจ้าง' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>งบประมาณที่ประหยัดได้</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, color: 'var(--success)' }}>52.26 ล้านบาท</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>ปีงบประมาณ 2568</div>
                      </div>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>จำนวนสัญญาทั้งหมด</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>33 สัญญา</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>เปิดเผยตาม พ.ร.บ. จัดซื้อฯ</div>
                      </div>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>ต่ำกว่าราคากลางเฉลี่ย (e-bidding)</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>1.38 ล้านบาท</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>ต่อสัญญา</div>
                      </div>
                    </div>

                    <div className="card card-pad">
                      <strong style={{ fontSize: 14, display: 'block', marginBottom: 12 }}>สัดส่วนสัญญาตามวิธีการจัดซื้อจัดจ้าง</strong>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                        {[
                          { label: 'วิธีประกวดราคาอิเล็กทรอนิกส์ (e-bidding)', contracts: 19, pct: 58, savings: '36.4 ลบ.' },
                          { label: 'วิธีคัดเลือก', contracts: 8, pct: 24, savings: '11.2 ลบ.' },
                          { label: 'วิธีเฉพาะเจาะจง', contracts: 6, pct: 18, savings: '4.66 ลบ.' },
                        ].map((row) => (
                          <div key={row.label}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                              <span>{row.label}</span>
                              <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--text-secondary)' }}>
                                {row.contracts} สัญญา · ประหยัด {row.savings}
                              </span>
                            </div>
                            <div className="progress-track" style={{ height: 8 }}>
                              <div className="progress-fill" style={{ width: `${row.pct}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Category 6: โครงการ สถานี และอาคาร */}
                {selected.category === 'โครงการ สถานี และอาคาร' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>สถานีเปิดให้บริการทั้งหมด</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>
                          {visibleLines.reduce((s, l) => s + l.stationsCount, 0)} สถานี
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>ครอบคลุม {visibleLines.length} เส้นทาง</div>
                      </div>
                      <div className="card card-pad">
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>จุดเชื่อมต่อระหว่างสาย</div>
                        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>9 จุดเชื่อมต่อ</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>เตาปูน · ลาดพร้าว · ศูนย์ราชการฯ</div>
                      </div>
                    </div>

                    <div className="card card-pad">
                      <strong style={{ fontSize: 14, display: 'block', marginBottom: 14 }}>จำนวนสถานีที่เปิดให้บริการ แยกตามเส้นทาง</strong>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {visibleLines.map((l) => (
                          <div key={l.key} style={{ display: 'grid', gridTemplateColumns: '96px 1fr 72px', alignItems: 'center', gap: 10 }}>
                            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{l.label}</span>
                            <div className="progress-track" style={{ height: 9 }}>
                              <div
                                className="progress-fill"
                                style={{ width: `${Math.round((l.stationsCount / 40) * 100)}%`, background: l.color }}
                              />
                            </div>
                            <span style={{ fontSize: 12.5, textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                              {l.stationsCount} สถานี
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Category 7: บุคลากรและโครงสร้างองค์กร */}
                {selected.category === 'บุคลากรและโครงสร้างองค์กร' && (
                  <>
                    <div
                      style={{
                        padding: '10px 14px',
                        borderRadius: 10,
                        border: '1px solid #fde68a',
                        background: '#fffbeb',
                        color: '#92400e',
                        fontSize: 12.5,
                        marginBottom: 16,
                      }}
                    >
                      รายงานนี้แสดงเฉพาะตัวเลขสรุปรวมระดับฝ่าย ข้อมูลส่วนบุคคล (PII) เช่น เลขบัตรประชาชนและเงินเดือนถูกปกปิดตามนโยบาย PDPA
                    </div>

                    <div className="card card-pad">
                      <strong style={{ fontSize: 14, display: 'block', marginBottom: 14 }}>สัดส่วนอัตรากำลังบุคลากรตามสังกัด (กลุ่มตัวอย่าง 65 ราย)</strong>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {WORKFORCE_BY_DEPT.map((w) => (
                          <div key={w.dept} style={{ display: 'grid', gridTemplateColumns: 'minmax(140px, 220px) 1fr 72px', alignItems: 'center', gap: 10 }}>
                            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{w.dept}</span>
                            <div className="progress-track" style={{ height: 9 }}>
                              <div className="progress-fill" style={{ width: `${w.pct}%` }} />
                            </div>
                            <span style={{ fontSize: 12.5, textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                              {w.count} คน ({w.pct}%)
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Related Datasets */}
              <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>ชุดข้อมูลอ้างอิง:</span>
                {selected.dataset_ids.map((dsId) => (
                  <Link key={dsId} to={`/catalog/${dsId}`} className="source-chip">
                    <Database size={12} />
                    <span className="mono">{dsId}</span>
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
