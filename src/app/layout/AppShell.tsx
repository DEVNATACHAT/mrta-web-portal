import { useState, useEffect, type ReactNode } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  BookOpen,
  LayoutGrid,
  MessageSquare,
  KeyRound,
  Settings,
  Bell,
  ChevronDown,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  AlertTriangle,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { useDemoStore } from '../../mocks/mockStore';
import type { Role } from '../../shared/types/api';
import { useToast } from '../../shared/ui/Toast';
import { roleLabel } from '../../shared/utils/labels';

interface NavMenuItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  matchPrefix?: string;
  showPendingBadge?: boolean;
}

interface NavSection {
  title: string;
  items: NavMenuItem[];
}

const ROLE_NAV_SECTIONS: Record<Role, NavSection[]> = {
  executive: [
    {
      title: 'สำหรับผู้บริหาร',
      items: [
        { to: '/', label: 'หน้าแรก', icon: Home, end: true },
        { to: '/dashboards', label: 'แดชบอร์ดผู้บริหาร', icon: LayoutGrid },
        { to: '/ai', label: 'ผู้ช่วย AI', icon: MessageSquare },
      ],
    },
  ],
  admin: [
    {
      title: 'ภาพรวมและวิเคราะห์',
      items: [
        { to: '/', label: 'หน้าแรก', icon: Home, end: true },
        { to: '/catalog', label: 'คลังข้อมูล', icon: BookOpen },
        { to: '/dashboards', label: 'แดชบอร์ด', icon: LayoutGrid },
        { to: '/ai', label: 'ผู้ช่วย AI', icon: MessageSquare },
      ],
    },
    {
      title: 'การดูแลระบบและสิทธิ์',
      items: [
        { to: '/access-requests', label: 'คำขอสิทธิ์', icon: KeyRound, showPendingBadge: true },
        { to: '/admin/users', label: 'ผู้ดูแลระบบ', icon: Settings, matchPrefix: '/admin' },
      ],
    },
  ],
  data_owner: [
    {
      title: 'ข้อมูลและวิเคราะห์',
      items: [
        { to: '/', label: 'หน้าแรก', icon: Home, end: true },
        { to: '/catalog', label: 'คลังข้อมูล', icon: BookOpen },
        { to: '/dashboards', label: 'แดชบอร์ด', icon: LayoutGrid },
        { to: '/ai', label: 'ผู้ช่วย AI', icon: MessageSquare },
      ],
    },
    {
      title: 'การอนุมัติสิทธิ์',
      items: [{ to: '/access-requests', label: 'คำขอสิทธิ์รออนุมัติ', icon: KeyRound, showPendingBadge: true }],
    },
  ],
  analyst: [
    {
      title: 'วิเคราะห์ข้อมูล',
      items: [
        { to: '/', label: 'หน้าแรก', icon: Home, end: true },
        { to: '/catalog', label: 'คลังข้อมูล', icon: BookOpen },
        { to: '/dashboards', label: 'แดชบอร์ด', icon: LayoutGrid },
        { to: '/ai', label: 'ผู้ช่วย AI', icon: MessageSquare },
      ],
    },
    {
      title: 'สิทธิ์ของฉัน',
      items: [{ to: '/access-requests', label: 'คำขอสิทธิ์', icon: KeyRound }],
    },
  ],
  viewer: [
    {
      title: 'เมนูผู้ใช้งาน',
      items: [
        { to: '/', label: 'หน้าแรก', icon: Home, end: true },
        { to: '/catalog', label: 'คลังข้อมูล', icon: BookOpen },
        { to: '/dashboards', label: 'แดชบอร์ด', icon: LayoutGrid },
        { to: '/access-requests', label: 'คำขอสิทธิ์', icon: KeyRound },
      ],
    },
  ],
};

function isPathAllowedForRole(pathname: string, role: Role): boolean {
  if (pathname === '/' || pathname.startsWith('/notifications')) return true;
  const sections = ROLE_NAV_SECTIONS[role];
  return sections.some((sec) =>
    sec.items.some((item) => {
      if (item.matchPrefix) return pathname.startsWith(item.matchPrefix);
      if (item.to === '/') return pathname === '/';
      return pathname === item.to || pathname.startsWith(`${item.to}/`);
    })
  );
}

const PERSONA_ORDER: Role[] = ['executive', 'admin', 'data_owner', 'analyst', 'viewer'];

export function AppShell({ children }: { children: ReactNode }) {
  const { me, activePersona, switchPersona, logout } = useAuth();
  const { requests, notifications, settings, markNotificationRead, markAllNotificationsRead } = useDemoStore();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const unreadCount = notifications.filter((n) => n.unread).length;
  const navSections = ROLE_NAV_SECTIONS[activePersona] ?? ROLE_NAV_SECTIONS.viewer;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setUserMenuOpen(false);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
    setNotifOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  const handlePersonaChange = (role: Role) => {
    switchPersona(role);
    if (!isPathAllowedForRole(location.pathname, role)) {
      navigate('/', { replace: true });
    }
    const labelMap: Record<Role, string> = {
      executive: 'ผู้บริหาร (วิชัย ประเสริฐศักดิ์)',
      admin: 'ผู้ดูแลระบบ (ศิริพร แสงทอง)',
      data_owner: 'เจ้าของข้อมูล (ประเสริฐ อินทร์แก้ว)',
      analyst: 'นักวิเคราะห์ (นที สมใจ)',
      viewer: 'ผู้ใช้งานทั่วไป (ธนกร วงศ์ใหญ่)',
    };
    pushToast(`สลับบทบาทเป็น ${labelMap[role]}`, 'info');
  };

  return (
    <div className="app-shell">
      {mobileNavOpen && (
        <div
          className="backdrop"
          style={{ zIndex: 35, background: 'rgba(15,23,42,0.25)' }}
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Sidebar (Role-Based Menu) */}
      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`} aria-label="เมนูหลัก">
        <div className="sidebar-brand">
          <div className="mrta-logo">รฟม.</div>
          <div>
            <div className="brand-title">MRTA Data Portal</div>
            <div className="brand-subtitle">ศูนย์ข้อมูลกลาง รฟม.</div>
          </div>
          {mobileNavOpen && (
            <button
              type="button"
              className="icon-btn"
              style={{ marginLeft: 'auto', color: '#ffffff' }}
              onClick={() => setMobileNavOpen(false)}
              aria-label="ปิดเมนู"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav className="sidebar-nav">
          {navSections.map((section, sIdx) => (
            <div key={section.title} style={{ marginTop: sIdx === 0 ? 0 : 18 }}>
              <div className="nav-section-label">{section.title}</div>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => {
                      const active = item.matchPrefix
                        ? location.pathname.startsWith(item.matchPrefix)
                        : isActive;
                      return `nav-item ${active ? 'active' : ''}`;
                    }}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                    {item.showPendingBadge && pendingCount > 0 && (
                      <span className="nav-badge">{pendingCount}</span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <ShieldCheck size={14} />
          <span>บทบาท: {roleLabel(activePersona)}</span>
        </div>
      </aside>

      {/* Main Column */}
      <div className="main-wrapper">
        {settings.maintenanceMode && (
          <div className="maintenance-banner">
            <AlertTriangle size={15} />
            <span>ระบบอยู่ในโหมดปิดปรับปรุงชั่วคราว — ผู้ดูแลระบบยังสามารถตั้งค่าได้</span>
          </div>
        )}

        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="เปิดเมนู"
            >
              <Menu size={19} />
            </button>
            <span className="topbar-org-label" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
              การรถไฟฟ้าขนส่งมวลชนแห่งประเทศไทย (รฟม.)
            </span>
          </div>

          <div className="topbar-right">
            {/* Notification Bell */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setUserMenuOpen(false);
                }}
                aria-label="การแจ้งเตือน"
              >
                <Bell size={19} />
                {unreadCount > 0 && <span className="notif-count">{unreadCount}</span>}
              </button>

              {notifOpen && (
                <div className="dropdown-panel">
                  <div
                    style={{
                      padding: '12px 16px',
                      borderBottom: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <strong style={{ fontSize: 14 }}>การแจ้งเตือน ({unreadCount})</strong>
                    <button
                      type="button"
                      style={{
                        border: 'none',
                        background: 'none',
                        color: 'var(--primary)',
                        fontSize: 12.5,
                        cursor: 'pointer',
                      }}
                      onClick={markAllNotificationsRead}
                    >
                      อ่านทั้งหมดแล้ว
                    </button>
                  </div>
                  <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                    {notifications.slice(0, 5).map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotifOpen(false);
                          navigate(isPathAllowedForRole(n.link, activePersona) ? n.link : '/');
                        }}
                        style={{
                          padding: '11px 16px',
                          borderBottom: '1px solid var(--border)',
                          cursor: 'pointer',
                          background: n.unread ? '#f8fafc' : '#fff',
                          display: 'flex',
                          gap: 10,
                          alignItems: 'flex-start',
                        }}
                      >
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            background: n.unread ? 'var(--primary)' : '#cbd5e1',
                            marginTop: 6,
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: n.unread ? 600 : 500, fontSize: 13 }}>{n.title}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                            {n.body} · {n.time_label}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={{ padding: '10px 16px', textAlign: 'center', background: '#fcfcfd' }}>
                    <button
                      type="button"
                      style={{
                        border: 'none',
                        background: 'none',
                        color: 'var(--primary)',
                        fontWeight: 500,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/notifications');
                      }}
                    >
                      ดูการแจ้งเตือนทั้งหมด
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* User & Role Switcher Menu */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="user-menu-btn"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
              >
                <div className="avatar">{me.initials}</div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span className="user-name">{me.name}</span>
                  <span className="user-meta">
                    {roleLabel(activePersona)} · {me.department}
                  </span>
                </div>
                <ChevronDown size={15} color="var(--text-muted)" />
              </button>

              {userMenuOpen && (
                <div className="dropdown-panel" style={{ width: 256 }}>
                  <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{me.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{me.email}</div>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 6 }}>
                      {me.roles.map((r) => (
                        <span key={r} className="badge badge-internal">
                          {roleLabel(r)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div style={{ padding: 6 }}>
                    <div style={{ padding: '6px 10px', fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                      สลับมุมมองตามบทบาทผู้ใช้
                    </div>
                    {PERSONA_ORDER.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          handlePersonaChange(r);
                          setUserMenuOpen(false);
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '7px 10px',
                          borderRadius: 7,
                          border: 'none',
                          background: activePersona === r ? 'var(--primary-soft)' : 'transparent',
                          color: activePersona === r ? 'var(--primary)' : 'var(--text-primary)',
                          fontWeight: activePersona === r ? 600 : 400,
                          cursor: 'pointer',
                          fontSize: 13,
                        }}
                      >
                        {roleLabel(r)}
                      </button>
                    ))}
                  </div>
                  <div style={{ borderTop: '1px solid var(--border)', padding: 6 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 7,
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--danger)',
                        cursor: 'pointer',
                        fontSize: 13,
                        fontWeight: 500,
                      }}
                    >
                      <LogOut size={15} />
                      ออกจากระบบ
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div
            key={
              location.pathname.startsWith('/ai')
                ? '/ai'
                : location.pathname.startsWith('/dashboards')
                  ? '/dashboards'
                  : location.pathname.startsWith('/admin')
                    ? '/admin'
                    : location.pathname
            }
            className="page-transition"
            style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
