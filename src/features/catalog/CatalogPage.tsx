import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  X,
  Users,
  FileSpreadsheet,
  Database,
  RefreshCw,
  Check,
  Lock,
  Clock,
  ShieldAlert,
  LayoutGrid,
  List,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { useDemoStore } from '../../mocks/mockStore';
import { CATALOG_CATEGORIES } from '../../mocks/dashboardData';
import { ClassificationBadge } from '../../shared/ui/ClassificationBadge';
import { FORMAT_LABEL_TH } from '../../shared/utils/labels';
import type { Classification } from '../../shared/types/api';

export function CatalogPage() {
  const { me } = useAuth();
  const { datasets, getMyDatasetAccess } = useDemoStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedOwner, setSelectedOwner] = useState<string>('all');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [accessibleOnly, setAccessibleOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'relevance' | 'quality' | 'rows'>('relevance');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  // Hide secret datasets from roles that are not admin or the dataset owner
  const visibleDatasets = useMemo(() => {
    const isAdmin = me.roles.includes('admin');
    const isOwnerRole = me.roles.includes('data_owner');
    return datasets.filter((d) => {
      if (d.classification !== 'secret') return true;
      return isAdmin || (isOwnerRole && d.owner === me.departmentCode);
    });
  }, [datasets, me.roles, me.departmentCode]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    visibleDatasets.forEach((d) => map.set(d.category, (map.get(d.category) ?? 0) + 1));
    return map;
  }, [visibleDatasets]);

  const orderedCategories = useMemo(() => {
    const known = CATALOG_CATEGORIES.filter((c) => (categoryCounts.get(c) ?? 0) > 0);
    const extras = Array.from(categoryCounts.keys()).filter(
      (c) => !CATALOG_CATEGORIES.includes(c as (typeof CATALOG_CATEGORIES)[number])
    );
    return [...known, ...extras];
  }, [categoryCounts]);

  const owners = useMemo(() => {
    const set = new Set<string>();
    visibleDatasets.forEach((d) => set.add(d.owner));
    return Array.from(set).sort();
  }, [visibleDatasets]);

  const clearAllFilters = () => {
    setQuery('');
    setActiveCategory('all');
    setSelectedOwner('all');
    setSelectedClass('all');
    setAccessibleOnly(false);
    setSearchParams({});
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const res = visibleDatasets.filter((d) => {
      if (q) {
        const hay = `${d.title_th} ${d.description} ${d.owner} ${d.category} ${d.tags.join(' ')} ${d.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (activeCategory !== 'all' && d.category !== activeCategory) return false;
      if (selectedOwner !== 'all' && d.owner !== selectedOwner) return false;
      if (selectedClass !== 'all' && d.classification !== selectedClass) return false;
      if (accessibleOnly) {
        const access = getMyDatasetAccess(d, me);
        if (!access.can_preview) return false;
      }
      return true;
    });

    if (sortBy === 'quality') return [...res].sort((a, b) => b.quality_score - a.quality_score);
    if (sortBy === 'rows') return [...res].sort((a, b) => b.row_count - a.row_count);
    return res;
  }, [
    visibleDatasets,
    query,
    activeCategory,
    selectedOwner,
    selectedClass,
    accessibleOnly,
    sortBy,
    getMyDatasetAccess,
    me,
  ]);

  const hasFilters =
    Boolean(query) ||
    activeCategory !== 'all' ||
    selectedOwner !== 'all' ||
    selectedClass !== 'all' ||
    accessibleOnly;

  const renderAccessBadge = (ds: (typeof visibleDatasets)[number]) => {
    const access = getMyDatasetAccess(ds, me);
    if (ds.classification === 'secret') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
          <ShieldAlert size={14} /> ดูคำอธิบายเท่านั้น
        </span>
      );
    }
    if (access.can_preview) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, fontWeight: 600, color: 'var(--success)' }}>
          <Check size={14} /> มีสิทธิ์เข้าถึง
        </span>
      );
    }
    if (access.level === 'pending') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, fontWeight: 600, color: 'var(--warning)' }}>
          <Clock size={14} /> รออนุมัติ
        </span>
      );
    }
    return (
      <button
        type="button"
        className="btn btn-sm"
        style={{ color: 'var(--primary)', borderColor: 'var(--primary-border)' }}
        onClick={(e) => {
          e.stopPropagation();
          navigate(`/catalog/${ds.id}?request=1`);
        }}
      >
        <Lock size={12} /> ขอสิทธิ์
      </button>
    );
  };

  return (
    <div className="page-content">
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="page-title">คลังข้อมูล</h1>
          <p className="page-subtitle">
            ค้นหาชุดข้อมูลองค์กร อ้างอิงพจนานุกรมข้อมูล 00-SPD-074 · แบ่งตามหมวดข้อมูลและชั้นความลับ
          </p>
        </div>
        <div style={{ display: 'inline-flex', gap: 4, background: '#f1f5f9', padding: 3, borderRadius: 10 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setViewMode('list')}
            style={{
              border: 'none',
              background: viewMode === 'list' ? '#ffffff' : 'transparent',
              boxShadow: viewMode === 'list' ? 'var(--shadow-xs)' : 'none',
            }}
            aria-label="มุมมองรายการ"
          >
            <List size={15} /> รายการ
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setViewMode('grid')}
            style={{
              border: 'none',
              background: viewMode === 'grid' ? '#ffffff' : 'transparent',
              boxShadow: viewMode === 'grid' ? 'var(--shadow-xs)' : 'none',
            }}
            aria-label="มุมมองการ์ด"
          >
            <LayoutGrid size={15} /> การ์ด
          </button>
        </div>
      </div>

      {/* Category Pill Bar (1:1 aligned with Dashboards) */}
      <div className="catalog-pills" role="tablist" aria-label="หมวดข้อมูล">
        <button
          type="button"
          className={`catalog-pill ${activeCategory === 'all' ? 'active' : ''}`}
          onClick={() => setActiveCategory('all')}
        >
          <span>ทั้งหมด</span>
          <span className="catalog-pill-count">{visibleDatasets.length}</span>
        </button>
        {orderedCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`catalog-pill ${activeCategory === cat ? 'active' : ''}`}
            onClick={() => setActiveCategory(cat)}
          >
            <span>{cat}</span>
            <span className="catalog-pill-count">{categoryCounts.get(cat) ?? 0}</span>
          </button>
        ))}
      </div>

      {/* Compact Filter Toolbar */}
      <div className="card catalog-toolbar">
        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: 200 }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }}
          />
          <input
            type="text"
            className="input"
            style={{ paddingLeft: 34, paddingRight: 32 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อชุดข้อมูล คำอธิบาย หรือแท็ก..."
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              style={{
                position: 'absolute',
                right: 8,
                top: '50%',
                transform: 'translateY(-50%)',
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)',
                display: 'inline-flex',
              }}
              aria-label="ล้างคำค้น"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <select
          className="select"
          style={{ width: 'auto', minWidth: 148 }}
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          aria-label="ชั้นความลับ"
        >
          <option value="all">ทุกชั้นความลับ</option>
          <option value="public">สาธารณะ</option>
          <option value="internal">ใช้ภายใน</option>
          <option value="confidential">ลับ</option>
          {visibleDatasets.some((d) => d.classification === 'secret') && <option value="secret">ลับมาก</option>}
        </select>

        <select
          className="select"
          style={{ width: 'auto', minWidth: 132 }}
          value={selectedOwner}
          onChange={(e) => setSelectedOwner(e.target.value)}
          aria-label="เจ้าของข้อมูล"
        >
          <option value="all">ทุกหน่วยงาน</option>
          {owners.map((owner) => (
            <option key={owner} value={owner}>
              {owner}
            </option>
          ))}
        </select>

        <select
          className="select"
          style={{ width: 'auto', minWidth: 158 }}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          aria-label="เรียงลำดับ"
        >
          <option value="relevance">เรียง: ค่าเริ่มต้น</option>
          <option value="quality">เรียง: คุณภาพสูงสุด</option>
          <option value="rows">เรียง: จำนวนแถวมากสุด</option>
        </select>

        <button
          type="button"
          className={`catalog-pill ${accessibleOnly ? 'active' : ''}`}
          onClick={() => setAccessibleOnly((v) => !v)}
          style={{ height: 38 }}
        >
          <Check size={14} /> เฉพาะที่มีสิทธิ์
        </button>
      </div>

      {/* Results Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
          พบ <span style={{ color: 'var(--ink-black)', fontVariantNumeric: 'tabular-nums' }}>{filtered.length}</span> ชุดข้อมูล
          {activeCategory !== 'all' ? ` · หมวด${activeCategory}` : ''}
          {query ? ` · คำค้น “${query}”` : ''}
        </div>
        {hasFilters && (
          <button type="button" className="btn btn-sm" onClick={clearAllFilters}>
            ล้างตัวกรอง
          </button>
        )}
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="card" style={{ padding: '44px 20px', textAlign: 'center' }}>
          <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>ไม่พบชุดข้อมูลที่ตรงกับเงื่อนไข</div>
          <p style={{ color: 'var(--text-muted)', margin: '0 0 16px' }}>ลองปรับคำค้นหาหรือเลือกหมวดข้อมูลอื่น</p>
          <button type="button" className="btn btn-primary" onClick={clearAllFilters}>
            แสดงทั้งหมด
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid Card View */
        <div className="catalog-grid">
          {filtered.map((ds) => (
            <div key={ds.id} className="catalog-card" onClick={() => navigate(`/catalog/${ds.id}`)}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <ClassificationBadge level={ds.classification as Classification} />
                    {ds.pii_columns.length > 0 && (
                      <span className="badge-pii">PII · {ds.pii_columns.length}</span>
                    )}
                  </div>
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{ds.owner}</span>
                </div>

                <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--ink-black)', marginBottom: 4, lineHeight: 1.4 }}>
                  {ds.title_th}
                </div>
                <div className="line-clamp-2" style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.55 }}>
                  {ds.description}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  paddingTop: 12,
                  borderTop: '1px solid var(--border)',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: 'var(--text-muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    {ds.format === 'Database' ? <Database size={13} /> : <FileSpreadsheet size={13} />}
                    {FORMAT_LABEL_TH[ds.format] ?? ds.format}
                  </span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>คุณภาพ {ds.quality_score}%</span>
                </div>
                <div>{renderAccessBadge(ds)}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Scannable List View */
        <div className="card" style={{ overflow: 'hidden' }}>
          {filtered.map((ds, idx) => (
            <div
              key={ds.id}
              className="catalog-row"
              onClick={() => navigate(`/catalog/${ds.id}`)}
              style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, fontSize: 15, color: 'var(--ink-black)' }}>{ds.title_th}</span>
                  <ClassificationBadge level={ds.classification as Classification} />
                  {ds.pii_columns.length > 0 && <span className="badge-pii">PII · {ds.pii_columns.length}</span>}
                </div>
                <div className="line-clamp-2" style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>
                  {ds.description}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, fontSize: 12, color: 'var(--text-muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Users size={13} /> {ds.owner}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    {ds.format === 'Database' ? <Database size={13} /> : <FileSpreadsheet size={13} />}
                    {FORMAT_LABEL_TH[ds.format] ?? ds.format} · {ds.column_count} คอลัมน์
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <RefreshCw size={12} /> อัปเดต {ds.updated_at}
                  </span>
                </div>
              </div>

              {/* Quality Score */}
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 4 }}>คุณภาพข้อมูล</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: 14, minWidth: 26, fontVariantNumeric: 'tabular-nums' }}>{ds.quality_score}</strong>
                  <div className="progress-track" style={{ flex: 1 }}>
                    <div
                      className={`progress-fill ${ds.quality_score < 80 ? 'low' : ''}`}
                      style={{ width: `${ds.quality_score}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Access Status */}
              <div style={{ textAlign: 'right' }}>{renderAccessBadge(ds)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
