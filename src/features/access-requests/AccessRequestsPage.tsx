import { useMemo, useState } from 'react';
import { Search, X, Check, Info, Trash2 } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { useDemoStore } from '../../mocks/mockStore';
import { ClassificationBadge } from '../../shared/ui/ClassificationBadge';
import type { AccessRequest } from '../../shared/types/api';
import { useToast } from '../../shared/ui/Toast';

type ReqTab = 'mine' | 'to-review' | 'grants';

export function AccessRequestsPage() {
  const { me } = useAuth();
  const { requests, grants, approveRequest, rejectRequest, revokeGrant } = useDemoStore();
  const { pushToast } = useToast();

  const canReview = me.permissions.can_review_requests;
  const [activeTab, setActiveTab] = useState<ReqTab>(canReview ? 'to-review' : 'mine');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedReq, setSelectedReq] = useState<AccessRequest | null>(null);
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState('');

  const myRequests = useMemo(
    () => requests.filter((r) => r.requester_id === me.id || r.requester_name === me.name),
    [requests, me]
  );

  const toReviewRequests = useMemo(() => requests, [requests]);
  const pendingToReviewCount = requests.filter((r) => r.status === 'pending').length;

  const listToDisplay = (activeTab === 'mine' ? myRequests : toReviewRequests).filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!`${r.id} ${r.dataset_title} ${r.requester_name}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const handleApprove = () => {
    if (!selectedReq) return;
    approveRequest(selectedReq.id, me, comment.trim());
    pushToast(`อนุมัติคำขอ ${selectedReq.id} เรียบร้อยแล้ว (แจ้งเตือนผู้ขอ + บันทึก Audit Log)`);
    setSelectedReq(null);
    setComment('');
    setCommentError('');
  };

  const handleReject = () => {
    if (!selectedReq) return;
    if (!comment.trim()) {
      setCommentError('กรุณากรอกเหตุผลเมื่อปฏิเสธคำขอ');
      return;
    }
    rejectRequest(selectedReq.id, me, comment.trim());
    pushToast(`ปฏิเสธคำขอ ${selectedReq.id} แล้ว`, 'info');
    setSelectedReq(null);
    setComment('');
    setCommentError('');
  };

  const statusBadge = (status: AccessRequest['status']) => {
    if (status === 'pending') return <span className="badge badge-status-pending">• รออนุมัติ</span>;
    if (status === 'approved') return <span className="badge badge-status-approved">• อนุมัติแล้ว</span>;
    return <span className="badge badge-status-rejected">• ปฏิเสธ</span>;
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">คำขอสิทธิ์</h1>
          <p className="page-subtitle">ขอสิทธิ์เข้าถึงชุดข้อมูล และอนุมัติคำขอสำหรับชุดข้อมูลที่คุณเป็นเจ้าของ</p>
        </div>
      </div>

      <div className="tabs">
        <button type="button" className={`tab-btn ${activeTab === 'mine' ? 'active' : ''}`} onClick={() => setActiveTab('mine')}>
          คำขอของฉัน <span className="tab-count">{myRequests.length}</span>
        </button>
        {canReview && (
          <button
            type="button"
            className={`tab-btn ${activeTab === 'to-review' ? 'active' : ''}`}
            onClick={() => setActiveTab('to-review')}
          >
            รออนุมัติ <span className="tab-count">{pendingToReviewCount}</span>
          </button>
        )}
        <button type="button" className={`tab-btn ${activeTab === 'grants' ? 'active' : ''}`} onClick={() => setActiveTab('grants')}>
          สิทธิ์ที่ได้รับ <span className="tab-count">{grants.filter((g) => g.status === 'active').length}</span>
        </button>
      </div>

      {activeTab !== 'grants' ? (
        <>
          <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 240, maxWidth: 360 }}>
              <Search
                size={15}
                style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }}
              />
              <input
                className="input"
                style={{ paddingLeft: 32 }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาเลขที่คำขอ / ชุดข้อมูล / ผู้ขอ"
              />
            </div>
            <select
              className="select"
              style={{ width: 170 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">สถานะ: ทั้งหมด</option>
              <option value="pending">รออนุมัติ</option>
              <option value="approved">อนุมัติแล้ว</option>
              <option value="rejected">ปฏิเสธ</option>
            </select>
          </div>

          <div className="card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>เลขที่คำขอ</th>
                    <th>ชุดข้อมูล</th>
                    <th>ผู้ขอ</th>
                    <th>ระดับสิทธิ์</th>
                    <th>สถานะ</th>
                    <th>วันที่ขอ</th>
                  </tr>
                </thead>
                <tbody>
                  {listToDisplay.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                        ไม่พบรายการคำขอสิทธิ์
                      </td>
                    </tr>
                  ) : (
                    listToDisplay.map((req) => (
                      <tr
                        key={req.id}
                        className="clickable"
                        onClick={() => {
                          setSelectedReq(req);
                          setComment('');
                          setCommentError('');
                        }}
                      >
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {req.id}
                        </td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{req.dataset_title}</div>
                          <div style={{ marginTop: 3 }}>
                            <ClassificationBadge level={req.classification} />
                          </div>
                        </td>
                        <td>
                          <div>{req.requester_name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{req.requester_dept}</div>
                        </td>
                        <td>{req.access_level === 'pii' ? 'ดู PII' : req.access_level === 'download' ? 'อ่าน + ดาวน์โหลด' : 'อ่าน · Preview'}</td>
                        <td>{statusBadge(req.status)}</td>
                        <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{req.created_at}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>รหัสสิทธิ์</th>
                  <th>ชุดข้อมูล</th>
                  <th>ผู้ได้รับสิทธิ์</th>
                  <th>ระดับ</th>
                  <th>วันหมดอายุ</th>
                  <th>สถานะ</th>
                  <th style={{ textAlign: 'right' }}>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {grants.map((g) => (
                  <tr key={g.id}>
                    <td className="mono">{g.id}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{g.dataset_title}</div>
                      <ClassificationBadge level={g.classification} />
                    </td>
                    <td>{g.user_name}</td>
                    <td>{g.access_level}</td>
                    <td>{g.expires_at}</td>
                    <td>
                      <span className={`badge badge-status-${g.status}`}>
                        {g.status === 'active' ? '• ใช้งานได้' : g.status === 'revoked' ? '• เพิกถอนแล้ว' : '• หมดอายุ'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {g.status === 'active' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger-outline"
                          onClick={() => {
                            revokeGrant(g.id, me);
                            pushToast(`เพิกถอนสิทธิ์ ${g.id} แล้ว`, 'info');
                          }}
                        >
                          <Trash2 size={13} /> เพิกถอน
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Right Slide-Over Review Drawer */}
      {selectedReq && (
        <div className="drawer-backdrop" onClick={() => setSelectedReq(null)}>
          <div className="drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div style={{ padding: '20px 22px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span className="mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {selectedReq.id}
                </span>
                <button type="button" className="icon-btn" onClick={() => setSelectedReq(null)} aria-label="ปิด">
                  <X size={18} />
                </button>
              </div>
              <h2 style={{ margin: '0 0 10px', fontSize: 17 }}>{selectedReq.dataset_title}</h2>
              <div style={{ display: 'flex', gap: 8 }}>
                <ClassificationBadge level={selectedReq.classification} />
                {statusBadge(selectedReq.status)}
              </div>
            </div>

            <div style={{ padding: '20px 22px', flex: 1, overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '92px 1fr', rowGap: 12, fontSize: 13.5, marginBottom: 20 }}>
                <span style={{ color: 'var(--text-muted)' }}>ผู้ขอ</span>
                <div>
                  <div style={{ fontWeight: 600 }}>{selectedReq.requester_name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {selectedReq.requester_role} · {selectedReq.requester_dept}
                  </div>
                </div>
                <span style={{ color: 'var(--text-muted)' }}>สิทธิ์ที่ขอ</span>
                <span>อ่าน · Preview · ใช้ตอบ AI ({selectedReq.access_level})</span>
                <span style={{ color: 'var(--text-muted)' }}>ระยะเวลา</span>
                <span>{selectedReq.requested_duration_days} วัน</span>
                <span style={{ color: 'var(--text-muted)' }}>วันที่ขอ</span>
                <span>{selectedReq.created_at}</span>
              </div>

              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 6 }}>เหตุผลการขอ</div>
                <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid var(--border)', fontSize: 13.5 }}>
                  {selectedReq.purpose}
                </div>
              </div>

              {selectedReq.status === 'pending' && canReview ? (
                <div>
                  <label className="form-label">ความเห็นผู้อนุมัติ (ต้องกรอกเมื่อปฏิเสธ)</label>
                  <textarea
                    className="textarea"
                    rows={3}
                    value={comment}
                    onChange={(e) => {
                      setComment(e.target.value);
                      setCommentError('');
                    }}
                    placeholder="พิมพ์ความเห็น..."
                  />
                  {commentError && <div className="form-error">{commentError}</div>}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, fontSize: 12, color: 'var(--text-muted)' }}>
                    <Info size={14} /> ผลการอนุมัติจะแจ้งผู้ขอและบันทึกใน Audit Log อัตโนมัติ
                  </div>
                </div>
              ) : selectedReq.review_comment ? (
                <div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 6 }}>
                    ความเห็นผู้อนุมัติ ({selectedReq.reviewed_by})
                  </div>
                  <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid var(--border)' }}>
                    {selectedReq.review_comment}
                  </div>
                </div>
              ) : null}
            </div>

            {selectedReq.status === 'pending' && canReview && (
              <div
                style={{
                  padding: '14px 22px',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  background: '#fcfcfd',
                }}
              >
                <button type="button" className="btn" onClick={handleReject}>
                  <X size={15} /> ปฏิเสธ
                </button>
                <button type="button" className="btn btn-primary" onClick={handleApprove}>
                  <Check size={15} /> อนุมัติ
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
