import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Users, FileText, Settings as SettingsIcon, RefreshCw, Download, Search, Clock, X } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { useDemoStore } from '../../mocks/mockStore';
import { Forbidden403 } from '../../shared/ui/Forbidden403';
import { downloadCsvWithBom } from '../../shared/utils/download';
import type { AdminUser, AuditLogEntry, Role } from '../../shared/types/api';
import { auditActionLabel, roleLabel } from '../../shared/utils/labels';
import { cfg } from '../../shared/config';
import { mrtaApi } from '../../shared/api/registry';
import { useToast } from '../../shared/ui/Toast';

export function AdminPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { me } = useAuth();
  const { users, roles, auditLogs, settings, updateUserRoles, syncKeycloakUsers, updateSettings } = useDemoStore();
  const { pushToast } = useToast();

  // Users tab state
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editingRoles, setEditingRoles] = useState<Role[]>([]);
  const [syncing, setSyncing] = useState(false);

  // Audit tab state
  const [auditActor, setAuditActor] = useState('all');
  const [auditAction, setAuditAction] = useState('all');
  const [auditResource, setAuditResource] = useState('');
  const [auditResult, setAuditResult] = useState('all');
  const [selectedAudit, setSelectedAudit] = useState<AuditLogEntry | null>(null);

  // Settings tab state
  const [formSettings, setFormSettings] = useState({
    chatRetentionDays: settings.chatRetentionDays,
    aiQuotaPerUserPerDay: settings.aiQuotaPerUserPerDay,
    previewRowLimit: settings.previewRowLimit,
    guestTokenTtlSeconds: settings.guestTokenTtlSeconds,
    maintenanceMode: settings.maintenanceMode,
  });
  const [settingsErr, setSettingsErr] = useState<Record<string, string>>({});

  if (!me.permissions.can_manage_admin) {
    return (
      <div className="page-content">
        <Forbidden403
          title="สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (403)"
          detail="หน้า Admin Console สำหรับจัดการผู้ใช้ Audit Log และตั้งค่าระบบ สงวนไว้เฉพาะบทบาท admin เท่านั้น"
        />
      </div>
    );
  }

  const activeTab = location.pathname.includes('/audit-logs')
    ? 'audit'
    : location.pathname.includes('/settings')
      ? 'settings'
      : 'users';

  // Filtered Users
  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'all' && !u.roles.includes(roleFilter as Role)) return false;
    if (statusFilter !== 'all' && u.status !== statusFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.trim().toLowerCase();
      if (!`${u.name} ${u.email} ${u.department}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  // Filtered Audit Logs
  const filteredLogs = auditLogs.filter((l) => {
    if (auditActor !== 'all' && l.actor !== auditActor) return false;
    if (auditAction !== 'all' && l.action !== auditAction) return false;
    if (auditResult === 'ok' && l.result_code >= 400) return false;
    if (auditResult === 'err' && l.result_code < 400) return false;
    if (auditResource.trim() && !l.resource.toLowerCase().includes(auditResource.trim().toLowerCase())) return false;
    return true;
  });

  const handleSyncKeycloak = () => {
    setSyncing(true);
    setTimeout(() => {
      const res = syncKeycloakUsers(me);
      setSyncing(false);
      pushToast(`ซิงก์ผู้ใช้จาก Keycloak สำเร็จ (อัปเดต ${res.updated} · ไม่เปลี่ยนแปลง ${res.unchanged})`);
    }, 500);
  };

  const handleSaveUserRoles = () => {
    if (!editingUser || editingRoles.length === 0) return;
    updateUserRoles(editingUser.id, editingRoles, me);
    pushToast(`อัปเดตบทบาทของ ${editingUser.name} แล้ว (บันทึกใน Audit Log)`);
    setEditingUser(null);
  };

  const handleExportAuditCsv = async () => {
    if (cfg.apiMode === 'http') {
      try {
        const csvText = await mrtaApi.admin.exportAuditCsv();
        const blob = new Blob([csvText.startsWith('\uFEFF') ? csvText : '\uFEFF' + csvText], {
          type: 'text/csv;charset=utf-8;',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'mrta-audit-logs.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        pushToast('ส่งออกไฟล์ประวัติการใช้งาน (CSV UTF-8 BOM) จากระบบหลังบ้านสำเร็จ');
        return;
      } catch {
        // fallback to client export
      }
    }
    const headers = ['เวลา', 'ผู้ใช้', 'การกระทำ', 'ทรัพยากร', 'ผลลัพธ์', 'IP', 'รหัสอ้างอิง'];
    const rows = filteredLogs.map((l) => [l.occurred_at, l.actor, auditActionLabel(l.action), l.resource, l.result, l.ip, l.request_id]);
    downloadCsvWithBom('mrta-audit-logs-2569-12-15.csv', headers, rows);
    pushToast(`ส่งออกประวัติการใช้งานจำนวน ${filteredLogs.length} รายการ (CSV UTF-8 BOM) สำเร็จ`);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (formSettings.chatRetentionDays < 1 || formSettings.chatRetentionDays > 3650) {
      errs.chatRetentionDays = 'ต้องอยู่ระหว่าง 1 – 3650 วัน';
    }
    if (formSettings.aiQuotaPerUserPerDay < 0) {
      errs.aiQuotaPerUserPerDay = 'ต้องมากกว่าหรือเท่ากับ 0';
    }
    if (formSettings.previewRowLimit < 1 || formSettings.previewRowLimit > 100) {
      errs.previewRowLimit = 'Trino บังคับไม่เกิน 100 แถว (1 – 100)';
    }
    if (formSettings.guestTokenTtlSeconds < 60 || formSettings.guestTokenTtlSeconds > 3600) {
      errs.guestTokenTtlSeconds = 'ต้องอยู่ระหว่าง 60 – 3600 วินาที';
    }
    setSettingsErr(errs);
    if (Object.keys(errs).length > 0) return;

    updateSettings(formSettings, me);
    pushToast('บันทึกการตั้งค่าระบบและลง Audit Log เรียบร้อยแล้ว');
  };

  const uniqueActors = Array.from(new Set(auditLogs.map((l) => l.actor)));
  const uniqueActions = Array.from(new Set(auditLogs.map((l) => l.action)));

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">ผู้ดูแลระบบ</h1>
          <p className="page-subtitle">จัดการผู้ใช้ บทบาท ประวัติการใช้งาน และการตั้งค่าระบบ</p>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => navigate('/admin/users')}
        >
          <Users size={15} /> ผู้ใช้และบทบาท
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'audit' ? 'active' : ''}`}
          onClick={() => navigate('/admin/audit-logs')}
        >
          <FileText size={15} /> ประวัติการใช้งาน
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => navigate('/admin/settings')}
        >
          <SettingsIcon size={15} /> ตั้งค่า
        </button>
      </div>

      {/* TAB 1: Users & Roles */}
      {activeTab === 'users' && (
        <div className="dataset-detail-layout">
          <div>
            <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
                <Search
                  size={15}
                  style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }}
                />
                <input
                  className="input"
                  style={{ paddingLeft: 32 }}
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="ค้นหาชื่อ / อีเมล"
                />
              </div>
              <select className="select" style={{ width: 170 }} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                <option value="all">บทบาท: ทั้งหมด</option>
                <option value="viewer">ผู้ใช้งานทั่วไป</option>
                <option value="analyst">นักวิเคราะห์</option>
                <option value="data_owner">เจ้าของข้อมูล</option>
                <option value="admin">ผู้ดูแลระบบ</option>
              </select>
              <select className="select" style={{ width: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">สถานะ: ทั้งหมด</option>
                <option value="active">ใช้งาน</option>
                <option value="disabled">ระงับ</option>
              </select>
              <button type="button" className="btn" onClick={handleSyncKeycloak} disabled={syncing}>
                <RefreshCw size={14} /> {syncing ? 'กำลังซิงก์...' : 'ซิงก์รายชื่อผู้ใช้'}
              </button>
            </div>

            <div className="card">
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ผู้ใช้</th>
                      <th>สังกัด</th>
                      <th>บทบาท</th>
                      <th>สถานะ</th>
                      <th>เข้าใช้ล่าสุด</th>
                      <th style={{ textAlign: 'right' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div className="avatar">{u.initials}</div>
                            <div>
                              <div style={{ fontWeight: 600 }}>{u.name}</div>
                              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>{u.department}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                            {u.roles.map((r) => (
                              <span key={r} className="badge badge-internal">
                                {roleLabel(r)}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${u.status === 'active' ? 'badge-status-active' : 'badge-status-expired'}`}>
                            • {u.status === 'active' ? 'ใช้งาน' : 'ระงับ'}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{u.last_login}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => {
                              setEditingUser(u);
                              setEditingRoles([...u.roles]);
                            }}
                          >
                            แก้ไข
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ padding: '11px 16px', fontSize: 12.5, color: 'var(--text-muted)', borderTop: '1px solid var(--border)' }}>
                ผู้ใช้ทั้งหมด 208 คน · ซิงก์ล่าสุด 15 ธ.ค. 2569 06:00 น.
              </div>
            </div>
          </div>

          <aside className="card card-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <strong style={{ fontSize: 15 }}>บทบาทผู้ใช้งาน</strong>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>สิทธิ์ระบบกลาง</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {roles.map((r) => (
                <div key={r.name} style={{ paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <strong>{roleLabel(r.name)}</strong>
                    <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{r.user_count} คน</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{r.description}</div>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 12 }}>
              บัญชีผู้ใช้จัดการที่ระบบยืนยันตัวตนกลาง · การเปลี่ยนแปลงบทบาททุกครั้งจะบันทึกในประวัติการใช้งาน
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: Audit Log */}
      {activeTab === 'audit' && (
        <div>
          <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div style={{ minWidth: 150 }}>
              <label className="form-label" style={{ fontSize: 12 }}>ผู้ใช้</label>
              <select className="select" value={auditActor} onChange={(e) => setAuditActor(e.target.value)}>
                <option value="all">ทุกคน</option>
                {uniqueActors.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div style={{ minWidth: 170 }}>
              <label className="form-label" style={{ fontSize: 12 }}>การกระทำ</label>
              <select className="select" value={auditAction} onChange={(e) => setAuditAction(e.target.value)}>
                <option value="all">ทั้งหมด</option>
                {uniqueActions.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: 180 }}>
              <label className="form-label" style={{ fontSize: 12 }}>ทรัพยากร</label>
              <input
                className="input"
                value={auditResource}
                onChange={(e) => setAuditResource(e.target.value)}
                placeholder="ชุดข้อมูล / เลขคำขอ"
              />
            </div>
            <div style={{ minWidth: 140 }}>
              <label className="form-label" style={{ fontSize: 12 }}>ผลลัพธ์</label>
              <select className="select" value={auditResult} onChange={(e) => setAuditResult(e.target.value)}>
                <option value="all">ทั้งหมด</option>
                <option value="ok">สำเร็จ (2xx)</option>
                <option value="err">ถูกปฏิเสธ/เกินโควตา (4xx)</option>
              </select>
            </div>
            <button type="button" className="btn btn-primary" onClick={handleExportAuditCsv}>
              <Download size={15} /> ส่งออกไฟล์ CSV
            </button>
          </div>

          <div className="card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>เวลา</th>
                    <th>ผู้ใช้</th>
                    <th>การกระทำ</th>
                    <th>ทรัพยากร</th>
                    <th>ผลลัพธ์</th>
                    <th>ที่อยู่ IP</th>
                    <th>รหัสอ้างอิง</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((l) => (
                    <tr key={l.id} className="clickable" onClick={() => setSelectedAudit(l)}>
                      <td className="mono" style={{ fontSize: 12.5 }}>{l.occurred_at}</td>
                      <td>{l.actor}</td>
                      <td style={{ fontWeight: 500 }}>{auditActionLabel(l.action)}</td>
                      <td>{l.resource}</td>
                      <td>
                        <span
                          className={`badge ${
                            l.result_code >= 400 ? 'badge-status-rejected' : 'badge-status-active'
                          }`}
                        >
                          • {l.result}
                        </span>
                      </td>
                      <td className="mono" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{l.ip}</td>
                      <td className="mono" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{l.request_id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding: '11px 16px', fontSize: 12.5, color: 'var(--text-muted)', borderTop: '1px solid var(--border)' }}>
              แสดง {filteredLogs.length} รายการ · ส่งออกเป็นไฟล์ CSV ที่เปิดอ่านภาษาไทยใน Excel ได้ทันที
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Settings */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} style={{ maxWidth: 820 }}>
          <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div>
              <h3 style={{ margin: '0 0 14px', fontSize: 15.5 }}>ผู้ช่วย AI</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: 16, alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>ระยะเวลาเก็บประวัติการสนทนา</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>ข้อความที่เก่ากว่ากำหนดจะถูกลบอัตโนมัติตามนโยบาย PDPA</div>
                    {settingsErr.chatRetentionDays && <div className="form-error">{settingsErr.chatRetentionDays}</div>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="number"
                      className="input"
                      value={formSettings.chatRetentionDays}
                      onChange={(e) => setFormSettings({ ...formSettings, chatRetentionDays: Number(e.target.value) })}
                    />
                    <span style={{ fontSize: 13, color: 'var(--text-muted)', minWidth: 34 }}>วัน</span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: 16, alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>โควตาคำถาม AI ต่อผู้ใช้</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>หากใช้งานครบโควตาจะรีเซ็ตใหม่อัตโนมัติเวลาเที่ยงคืน</div>
                    {settingsErr.aiQuotaPerUserPerDay && <div className="form-error">{settingsErr.aiQuotaPerUserPerDay}</div>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="number"
                      className="input"
                      value={formSettings.aiQuotaPerUserPerDay}
                      onChange={(e) => setFormSettings({ ...formSettings, aiQuotaPerUserPerDay: Number(e.target.value) })}
                    />
                    <span style={{ fontSize: 13, color: 'var(--text-muted)', minWidth: 52 }}>ครั้ง/วัน</span>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
              <h3 style={{ margin: '0 0 14px', fontSize: 15.5 }}>ข้อมูล</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: 16, alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>จำนวนแถวตัวอย่างข้อมูลสูงสุด</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>จำกัดการแสดงผลตัวอย่างไม่เกินค่าที่กำหนด (สูงสุด 100 แถว)</div>
                  {settingsErr.previewRowLimit && <div className="form-error">{settingsErr.previewRowLimit}</div>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="number"
                    className="input"
                    value={formSettings.previewRowLimit}
                    onChange={(e) => setFormSettings({ ...formSettings, previewRowLimit: Number(e.target.value) })}
                  />
                  <span style={{ fontSize: 13, color: 'var(--text-muted)', minWidth: 34 }}>แถว</span>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
              <h3 style={{ margin: '0 0 14px', fontSize: 15.5 }}>แดชบอร์ดและระบบ</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: 16, alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>อายุสิทธิ์การแสดงผลแดชบอร์ด</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>ระบบจะต่ออายุสิทธิ์การเข้าชมให้อัตโนมัติก่อนหมดเวลา</div>
                    {settingsErr.guestTokenTtlSeconds && <div className="form-error">{settingsErr.guestTokenTtlSeconds}</div>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="number"
                      className="input"
                      value={formSettings.guestTokenTtlSeconds}
                      onChange={(e) => setFormSettings({ ...formSettings, guestTokenTtlSeconds: Number(e.target.value) })}
                    />
                    <span style={{ fontSize: 13, color: 'var(--text-muted)', minWidth: 42 }}>วินาที</span>
                  </div>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', paddingTop: 4 }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>โหมดปิดปรับปรุงระบบ</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>แสดงแบนเนอร์แจ้งเตือนทั่วทั้งพอร์ทัล</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={formSettings.maintenanceMode}
                    onChange={(e) => setFormSettings({ ...formSettings, maintenanceMode: e.target.checked })}
                  />
                </label>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, flexWrap: 'wrap', gap: 12 }}>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Clock size={14} /> แก้ไขล่าสุดโดย {settings.updated_by} · {settings.updated_at} · บันทึกใน Audit Log
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  setFormSettings({
                    chatRetentionDays: settings.chatRetentionDays,
                    aiQuotaPerUserPerDay: settings.aiQuotaPerUserPerDay,
                    previewRowLimit: settings.previewRowLimit,
                    guestTokenTtlSeconds: settings.guestTokenTtlSeconds,
                    maintenanceMode: settings.maintenanceMode,
                  })
                }
              >
                ยกเลิก
              </button>
              <button type="submit" className="btn btn-primary">
                บันทึกการตั้งค่า
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Role Editor Modal */}
      {editingUser && (
        <div className="backdrop" onClick={() => setEditingUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>แก้ไขบทบาทผู้ใช้</h3>
              <button type="button" className="icon-btn" onClick={() => setEditingUser(null)}>
                <X size={17} />
              </button>
            </div>
            <div style={{ marginBottom: 16, fontSize: 13.5 }}>
              <strong>{editingUser.name}</strong> ({editingUser.email})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
              {(['executive', 'viewer', 'analyst', 'data_owner', 'admin'] as Role[]).map((r) => (
                <label
                  key={r}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={editingRoles.includes(r)}
                    onChange={() =>
                      setEditingRoles((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]))
                    }
                  />
                  <span className="mono" style={{ fontWeight: 600 }}>{r}</span>
                </label>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn" onClick={() => setEditingUser(null)}>
                ยกเลิก
              </button>
              <button type="button" className="btn btn-primary" disabled={editingRoles.length === 0} onClick={handleSaveUserRoles}>
                บันทึกบทบาท
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Audit Detail Modal */}
      {selectedAudit && (
        <div className="backdrop" onClick={() => setSelectedAudit(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>รายละเอียด Audit Log</h3>
              <button type="button" className="icon-btn" onClick={() => setSelectedAudit(null)}>
                <X size={17} />
              </button>
            </div>
            <div style={{ fontSize: 13, marginBottom: 12, color: 'var(--text-secondary)' }}>
              {selectedAudit.occurred_at} · <strong>{selectedAudit.actor}</strong> · <span className="mono">{selectedAudit.action}</span>
            </div>
            <pre
              className="mono"
              style={{
                background: '#0f172a',
                color: '#e2e8f0',
                padding: 14,
                borderRadius: 10,
                fontSize: 12,
                overflowX: 'auto',
                margin: 0,
              }}
            >
              {JSON.stringify(
                {
                  request_id: selectedAudit.request_id,
                  ip: selectedAudit.ip,
                  resource: selectedAudit.resource,
                  result: selectedAudit.result,
                  details: selectedAudit.details,
                },
                null,
                2
              )}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
