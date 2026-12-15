import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Users,
  Database,
  FileSpreadsheet,
  RefreshCw,
  EyeOff,
  Download,
  KeyRound,
  Check,
  Clock,
  ShieldAlert,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { useDemoStore } from '../../mocks/mockStore';
import { ClassificationBadge } from '../../shared/ui/ClassificationBadge';
import { MaskedCell } from '../../shared/ui/MaskedCell';
import { Forbidden403 } from '../../shared/ui/Forbidden403';
import { downloadCsvWithBom } from '../../shared/utils/download';
import { fmtNumber, refreshLabelTH } from '../../shared/utils/formatDate';
import { COLUMN_TYPE_TH, FORMAT_LABEL_TH } from '../../shared/utils/labels';
import { cfg } from '../../shared/config';
import { mrtaApi } from '../../shared/api/registry';
import { useToast } from '../../shared/ui/Toast';

type DetailTab = 'overview' | 'columns' | 'preview' | 'lineage' | 'quality';

export function DatasetDetailPage() {
  const { datasetId } = useParams<{ datasetId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { me, activePersona } = useAuth();
  const { datasets, getMyDatasetAccess, createAccessRequest, addAuditLog } = useDemoStore();
  const { pushToast } = useToast();

  const dataset = datasets.find((d) => d.id === datasetId);
  const [activeTab, setActiveTab] = useState<DetailTab>('preview');
  const [requestModalOpen, setRequestModalOpen] = useState(searchParams.get('request') === '1');
  const [reqLevel, setReqLevel] = useState<'preview' | 'download' | 'pii'>('preview');
  const [reqDuration, setReqDuration] = useState(90);
  const [reqPurpose, setReqPurpose] = useState('');
  const [reqError, setReqError] = useState('');
  const [livePreviewRows, setLivePreviewRows] = useState<Record<string, string | number>[] | null>(null);
  const [liveMaskedCols, setLiveMaskedCols] = useState<string[] | null>(null);

  useEffect(() => {
    setLivePreviewRows(null);
    setLiveMaskedCols(null);
    if (cfg.apiMode !== 'http' || !dataset || dataset.classification === 'secret') return;
    let cancelled = false;
    mrtaApi.datasets
      .preview(dataset.id, 100)
      .then((res) => {
        if (cancelled) return;
        const rows = (res.rows ?? []).map((rowArr) => {
          const obj: Record<string, string | number> = {};
          res.columns.forEach((col, i) => {
            const v = rowArr[i];
            obj[col.name] = v === null || v === undefined ? '' : v;
          });
          return obj;
        });
        if (rows.length > 0) {
          setLivePreviewRows(rows);
          setLiveMaskedCols(res.masked_columns ?? []);
        }
      })
      .catch(() => {
        // fallback cleanly to local preview or 403 gate
      });
    return () => {
      cancelled = true;
    };
  }, [dataset?.id, dataset?.classification, activePersona]);

  if (!dataset) {
    return (
      <div className="page-content">
        <div className="card card-pad" style={{ textAlign: 'center', padding: 48 }}>
          <h2>ไม่พบชุดข้อมูล ({datasetId})</h2>
          <Link to="/catalog" className="btn btn-primary" style={{ marginTop: 12 }}>
            กลับไปหน้าคลังข้อมูล
          </Link>
        </div>
      </div>
    );
  }

  const access = getMyDatasetAccess(dataset, me);
  const piiSet = new Set(liveMaskedCols ?? dataset.pii_columns);
  const rowsToShow = livePreviewRows ?? dataset.preview_rows;
  const previewColumns = rowsToShow.length > 0 ? Object.keys(rowsToShow[0]) : [];

  const handleDownloadCsv = async () => {
    if (cfg.apiMode === 'http') {
      try {
        const res = await fetch(mrtaApi.datasets.downloadUrl(dataset.id, 'csv'), {
          headers: { 'X-Demo-Role': activePersona, 'Accept-Language': 'th' },
        });
        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${dataset.id.replace(/\./g, '_')}.csv`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          pushToast('ดาวน์โหลดไฟล์ CSV จากระบบหลังบ้านสำเร็จและบันทึกในประวัติการใช้งานแล้ว');
          return;
        }
      } catch {
        // fallback below
      }
    }
    const headers = previewColumns;
    const rows = rowsToShow.map((r) =>
      headers.map((col) => (access.pii_masked && piiSet.has(col) ? '●●●●' : r[col] ?? ''))
    );
    downloadCsvWithBom(`${dataset.id.replace(/\./g, '_')}_preview.csv`, headers, rows);
    addAuditLog({
      actor: me.name,
      action: 'dataset.download',
      resource: dataset.title_th,
      resource_type: 'dataset',
      result: 'สำเร็จ',
      result_code: 200,
      details: { dataset_id: dataset.id, pii_masked: access.pii_masked, format: 'csv-utf8-bom' },
    });
    pushToast('ดาวน์โหลดไฟล์ CSV เรียบร้อยและบันทึกในประวัติการใช้งานแล้ว');
  };

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (reqPurpose.trim().length < 10) {
      setReqError('กรุณาระบุวัตถุประสงค์การใช้งานอย่างน้อย 10 ตัวอักษร');
      return;
    }
    const created = createAccessRequest({
      dataset,
      me,
      access_level: reqLevel,
      durationDays: reqDuration,
      purpose: reqPurpose.trim(),
    });
    setReqError('');
    setReqPurpose('');
    setRequestModalOpen(false);
    pushToast(`ส่งคำขอสิทธิ์ ${created.id} ถึง ${dataset.owner} เรียบร้อยแล้ว`);
  };

  return (
    <div className="page-content">
      {/* Breadcrumb */}
      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>
        <Link to="/catalog" style={{ color: 'var(--text-muted)' }}>
          คลังข้อมูล
        </Link>
        {'  ›  '}
        <span>{dataset.category}</span>
        {'  ›  '}
        <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{dataset.title_th}</span>
      </div>

      {/* Header + Quality Score Card */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 22, flexWrap: 'wrap' }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 8 }}>
            {dataset.title_th}
          </h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, fontSize: 13, color: 'var(--text-muted)' }}>
            <ClassificationBadge level={dataset.classification} />
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Users size={14} /> เจ้าของ {dataset.owner}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              {dataset.format === 'Database' ? <Database size={14} /> : <FileSpreadsheet size={14} />}
              {FORMAT_LABEL_TH[dataset.format] ?? dataset.format} · {dataset.column_count} คอลัมน์
              {dataset.pii_columns.length > 0 ? ` · ข้อมูลส่วนบุคคล ${dataset.pii_columns.length} คอลัมน์` : ''}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <RefreshCw size={13} /> อัปเดต {dataset.updated_at}
            </span>
          </div>
        </div>

        <div className="card" style={{ padding: '12px 22px', textAlign: 'center', minWidth: 112 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>คะแนนคุณภาพ</div>
          <div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.15 }}>{dataset.quality_score}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>จาก 100</div>
        </div>
      </div>

      <div className="dataset-detail-layout">
        {/* Main Left Area */}
        <div>
          <div className="tabs">
            {(
              [
                { id: 'overview', label: 'ภาพรวม' },
                { id: 'columns', label: 'คอลัมน์', count: dataset.column_count },
                { id: 'preview', label: 'ตัวอย่างข้อมูล' },
                { id: 'lineage', label: 'เส้นทางข้อมูล' },
                { id: 'quality', label: 'คุณภาพ' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tab-btn ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                {t.label}
                {'count' in t && t.count !== undefined && <span className="tab-count">{t.count}</span>}
              </button>
            ))}
          </div>

          {/* TAB: Overview */}
          {activeTab === 'overview' && (
            <div className="card card-pad">
              <p style={{ marginTop: 0, fontSize: 14.5 }}>{dataset.description}</p>
              <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', rowGap: 12, columnGap: 16, fontSize: 13.5, marginTop: 18 }}>
                <span style={{ color: 'var(--text-muted)' }}>หมวด</span>
                <span>{dataset.category}</span>
                <span style={{ color: 'var(--text-muted)' }}>เจ้าของ</span>
                <span>{dataset.owner}</span>
                <span style={{ color: 'var(--text-muted)' }}>ชั้นความลับ</span>
                <span>
                  <ClassificationBadge level={dataset.classification} />
                </span>
                <span style={{ color: 'var(--text-muted)' }}>ใช้ใน Dashboard</span>
                <span>{dataset.used_in_dashboard ?? '—'}</span>
                <span style={{ color: 'var(--text-muted)' }}>ใช้ตอบ AI (RAG)</span>
                <span>
                  {dataset.classification === 'secret' ? (
                    <strong style={{ color: 'var(--danger)' }}>ไม่อนุญาต — คัดออกเด็ดขาด (Secret)</strong>
                  ) : dataset.pii_columns.length > 0 ? (
                    'ใช่ · เฉพาะคอลัมน์ที่ไม่ใช่ PII'
                  ) : (
                    'ใช่ · กรองตามสิทธิ์ผู้ใช้'
                  )}
                </span>
                <span style={{ color: 'var(--text-muted)' }}>อ้างอิง</span>
                <span>00-SPD-074 ชุดที่ {dataset.dataset_no}</span>
              </div>
            </div>
          )}

          {/* TAB: Columns */}
          {activeTab === 'columns' && (
            <div className="card">
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ชื่อคอลัมน์</th>
                      <th>ชนิด</th>
                      <th>คำอธิบาย</th>
                      <th style={{ textAlign: 'right' }}>แท็ก</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dataset.columns.map((c) => (
                      <tr key={c.name}>
                        <td className="mono" style={{ fontSize: 13, fontWeight: 500 }}>
                          {c.name}
                        </td>
                        <td>{COLUMN_TYPE_TH[c.type] ?? c.type}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{c.description}</td>
                        <td style={{ textAlign: 'right' }}>
                          {c.pk && <span className="badge badge-internal" style={{ marginRight: 5 }}>รหัสหลัก</span>}
                          {c.pii && <span className="badge-pii">ข้อมูลส่วนบุคคล</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: Preview */}
          {activeTab === 'preview' && (
            <div>
              {dataset.classification === 'secret' ? (
                <div className="card card-pad" style={{ textAlign: 'center', padding: 44 }}>
                  <ShieldAlert size={30} color="#0f172a" />
                  <h3 style={{ margin: '10px 0 6px' }}>ชุดข้อมูลระดับ Secret — แสดงเฉพาะ Metadata</h3>
                  <p style={{ color: 'var(--text-muted)', maxWidth: 440, margin: '0 auto' }}>
                    ตามนโยบายความปลอดภัยข้อมูล รฟม. ชุดข้อมูลระดับลับมากไม่อนุญาตให้ดูตัวอย่าง (Preview) ดาวน์โหลด หรือนำไปใช้ในผู้ช่วย AI
                  </p>
                </div>
              ) : !access.can_preview ? (
                <Forbidden403
                  compact
                  title="ไม่มีสิทธิ์ดูตัวอย่างชุดข้อมูลนี้ (403)"
                  detail={`ชุดข้อมูลนี้มีชั้นความลับระดับ ${dataset.classification} (${dataset.owner}) กรุณายื่นคำขอสิทธิ์เพื่อเข้าถึงข้อมูลตัวอย่าง`}
                  onRequestAccess={access.level === 'requestable' ? () => setRequestModalOpen(true) : undefined}
                />
              ) : (
                <>
                  {dataset.pii_columns.length > 0 && access.pii_masked && (
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 14px',
                        borderRadius: 9,
                        border: '1px solid var(--border)',
                        background: '#ffffff',
                        fontSize: 13,
                        color: 'var(--text-secondary)',
                        marginBottom: 14,
                      }}
                    >
                      <EyeOff size={15} />
                      <span>
                        คอลัมน์ PII ถูกปิดบังเป็น <strong>●●●●</strong> ตามสิทธิ์ของคุณ · แสดงสูงสุด 100 แถว
                      </span>
                    </div>
                  )}

                  <div className="card">
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            {previewColumns.map((col) => (
                              <th key={col}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                  <span className="mono">{col}</span>
                                  {piiSet.has(col) && <span className="badge-pii">PII</span>}
                                </span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {rowsToShow.map((row, i) => (
                            <tr key={i}>
                              {previewColumns.map((col) => (
                                <td key={col}>
                                  {access.pii_masked && piiSet.has(col) ? <MaskedCell /> : String(row[col] ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div
                      style={{
                        padding: '10px 14px',
                        borderTop: '1px solid var(--border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        color: 'var(--text-muted)',
                        background: '#fcfcfd',
                      }}
                    >
                      <span>แสดง {rowsToShow.length} จาก 100 แถวแรก</span>
                      <span>สิทธิ์อ่านอย่างเดียว (จำกัดสูงสุด 100 แถว) · 0.6 วินาที</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB: Lineage */}
          {activeTab === 'lineage' && (
            <div className="card card-pad">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 18 }}>
                <strong style={{ fontSize: 14.5 }}>เส้นทางที่มาและปลายทางข้อมูล (Lineage)</strong>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>ซิงก์จาก OpenMetadata</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                {dataset.lineage.map((node, i) => (
                  <div key={node.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        padding: '12px 16px',
                        borderRadius: 11,
                        border: node.current ? '2px solid #0f172a' : '1px solid var(--border)',
                        background: node.restricted ? '#f1f5f9' : '#fff',
                        minWidth: 155,
                      }}
                    >
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 3 }}>
                        {node.layer}
                        {node.current ? ' · ชุดนี้' : ''}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 13 }} className={node.layer !== 'ต้นทาง' && node.layer !== 'Dashboard' ? 'mono' : ''}>
                        {node.restricted ? '🔒 ' : ''}
                        {node.name}
                      </div>
                    </div>
                    {i < dataset.lineage.length - 1 && <ArrowRight size={16} color="var(--text-faint)" />}
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 18, fontSize: 12, color: 'var(--text-muted)' }}>
                คอลัมน์ PII และชั้นความลับถูกติด tag อัตโนมัติที่ชั้น Silver โดย mrta-data-platform
              </div>
            </div>
          )}

          {/* TAB: Quality 5 Dimensions */}
          {activeTab === 'quality' && (
            <div className="card card-pad">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 18 }}>
                <strong style={{ fontSize: 14.5 }}>คะแนนคุณภาพข้อมูล 5 มิติ</strong>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>ตรวจล่าสุด 15 ธ.ค. 2569 05:40 น.</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {(
                  [
                    { label: 'ความครบถ้วน', sub: 'ค่าว่างในคอลัมน์บังคับ', val: dataset.quality_dimensions.completeness },
                    { label: 'ความถูกต้อง', sub: 'รูปแบบอีเมล / วันที่ / ตัวเลข', val: dataset.quality_dimensions.validity },
                    { label: 'ความสอดคล้อง', sub: 'รหัสสังกัดและรหัสสถานีตรงมาตรฐาน', val: dataset.quality_dimensions.consistency },
                    { label: 'ความทันเวลา', sub: 'อัปเดตตรงตามรอบที่กำหนด', val: dataset.quality_dimensions.timeliness },
                    { label: 'ความเป็นเอกลักษณ์', sub: 'รหัสหลักไม่ซ้ำซ้อน', val: dataset.quality_dimensions.uniqueness },
                  ] as const
                ).map((dim) => (
                  <div key={dim.label} style={{ display: 'grid', gridTemplateColumns: '210px 1fr 40px', gap: 14, alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{dim.label}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{dim.sub}</div>
                    </div>
                    <div className="progress-track" style={{ height: 9 }}>
                      <div className={`progress-fill ${dim.val < 75 ? 'low' : ''}`} style={{ width: `${dim.val}%` }} />
                    </div>
                    <strong style={{ textAlign: 'right' }}>{dim.val}</strong>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 18, fontSize: 12, color: 'var(--text-muted)' }}>
                คะแนนรวม {dataset.quality_score} = ค่าเฉลี่ย 5 มิติ · มิติที่ต่ำกว่า 75 แสดงแถบสีเข้ม
              </div>
            </div>
          )}
        </div>

        {/* Right Action & Metadata Sidebar */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card card-pad">
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>สิทธิ์ของคุณ</div>
            {dataset.classification === 'secret' ? (
              <div style={{ fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Lock size={15} /> จำกัดเฉพาะผู้มีอำนาจระดับสูง
              </div>
            ) : access.can_preview ? (
              <>
                <div style={{ fontWeight: 600, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--success)' }}>
                  <Check size={16} />
                  {dataset.pii_columns.length > 0 && access.pii_masked ? 'อ่านได้ · PII ถูกปิดบัง' : 'อ่านและ Preview ได้'}
                </div>
                {access.grant_ref && (
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                    ได้รับจากคำขอ {access.grant_ref} · หมดอายุ {access.expires_at}
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
                  <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={handleDownloadCsv}>
                    <Download size={15} />
                    ดาวน์โหลด CSV
                  </button>
                  {dataset.pii_columns.length > 0 && access.pii_masked && (
                    <button
                      type="button"
                      className="btn"
                      style={{ width: '100%' }}
                      onClick={() => {
                        setReqLevel('pii');
                        setRequestModalOpen(true);
                      }}
                    >
                      <KeyRound size={15} />
                      ขอสิทธิ์ดูคอลัมน์ PII
                    </button>
                  )}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-faint)', marginTop: 10 }}>
                  การดาวน์โหลดทุกครั้งถูกบันทึกใน Audit Log
                </div>
              </>
            ) : access.level === 'pending' ? (
              <>
                <div style={{ fontWeight: 600, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--warning)' }}>
                  <Clock size={16} /> รอเจ้าของข้อมูลพิจารณา
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                  เลขที่คำขอ: {access.grant_ref}
                </div>
                <button
                  type="button"
                  className="btn"
                  style={{ width: '100%', marginTop: 12 }}
                  onClick={() => navigate('/access-requests')}
                >
                  ติดตามสถานะคำขอ
                </button>
              </>
            ) : (
              <>
                <div style={{ fontWeight: 600, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Lock size={15} /> ยังไม่มีสิทธิ์เข้าถึง
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                  ต้องได้รับอนุมัติจากเจ้าของข้อมูล ({dataset.owner})
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: 14 }}
                  onClick={() => setRequestModalOpen(true)}
                >
                  <KeyRound size={15} />
                  ยื่นคำขอสิทธิ์
                </button>
              </>
            )}
          </div>

          <div className="card card-pad">
            <div style={{ display: 'grid', gridTemplateColumns: '86px 1fr', rowGap: 10, fontSize: 13 }}>
              <span style={{ color: 'var(--text-muted)' }}>เจ้าของ</span>
              <span style={{ fontWeight: 500 }}>{dataset.owner}</span>
              <span style={{ color: 'var(--text-muted)' }}>ต้นทาง</span>
              <span>{dataset.format}</span>
              <span style={{ color: 'var(--text-muted)' }}>ความถี่</span>
              <span>{refreshLabelTH(dataset.refresh)}</span>
              <span style={{ color: 'var(--text-muted)' }}>จำนวนแถว</span>
              <span>{fmtNumber(dataset.row_count)}</span>
              <span style={{ color: 'var(--text-muted)' }}>PK</span>
              <span className="mono" style={{ fontSize: 12.5 }}>{dataset.pk ?? '—'}</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
              {dataset.tags.map((t) => (
                <span key={t} className="badge badge-internal">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Request Access Modal */}
      {requestModalOpen && (
        <div className="backdrop" onClick={() => setRequestModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h2 style={{ margin: '0 0 4px', fontSize: 18 }}>ยื่นคำขอสิทธิ์เข้าถึงชุดข้อมูล</h2>
            <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--text-muted)' }}>
              {dataset.title_th} (เจ้าของ: {dataset.owner})
            </p>
            <form onSubmit={handleSubmitRequest} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="form-label">ระดับสิทธิ์ที่ต้องการ</label>
                <select
                  className="select"
                  value={reqLevel}
                  onChange={(e) => setReqLevel(e.target.value as typeof reqLevel)}
                >
                  <option value="preview">อ่านและ Preview (ไม่รวม PII)</option>
                  <option value="download">อ่าน Preview และดาวน์โหลดไฟล์</option>
                  {dataset.pii_columns.length > 0 && <option value="pii">ขอดูคอลัมน์ PII (ต้องมีเหตุผลตาม PDPA)</option>}
                </select>
              </div>
              <div>
                <label className="form-label">ระยะเวลาขอใช้สิทธิ์ (วัน)</label>
                <input
                  type="number"
                  className="input"
                  min={1}
                  max={365}
                  value={reqDuration}
                  onChange={(e) => setReqDuration(Number(e.target.value))}
                />
                <div className="form-hint">1–365 วัน (ค่าเริ่มต้น 90 วัน · หมดอายุอัตโนมัติตามนโยบาย PDPA)</div>
              </div>
              <div>
                <label className="form-label">เหตุผลและวัตถุประสงค์การใช้งาน *</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={reqPurpose}
                  onChange={(e) => setReqPurpose(e.target.value)}
                  placeholder="ระบุภารกิจหรือโครงการที่ต้องใช้ข้อมูลนี้ (อย่างน้อย 10 ตัวอักษร)"
                />
                {reqError && <div className="form-error">{reqError}</div>}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button type="button" className="btn" onClick={() => setRequestModalOpen(false)}>
                  ยกเลิก
                </button>
                <button type="submit" className="btn btn-primary">
                  ส่งคำขอสิทธิ์
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
