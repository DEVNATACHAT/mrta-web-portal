import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Info,
  X,
  MessageSquareText,
  Tag,
  ListFilter,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';
import {
  BASELINE_SUMMARY,
  INITIAL_SENTIMENT_TOPICS,
  SENTIMENT_LINES,
  SENTIMENT_PERIODS,
  TOPIC_RECLASSIFY_OPTIONS,
  type ConfidenceLevel,
  type SentimentTopic,
  type SentimentType,
} from '../../mocks/sentimentData';
import { useAuth } from '../../auth/AuthContext';
import { useDemoStore } from '../../mocks/mockStore';
import { fmtNumber } from '../../shared/utils/formatDate';
import { useToast } from '../../shared/ui/Toast';
import { cfg } from '../../shared/config';
import { mrtaApi } from '../../shared/api/registry';

type FontScale = 'sm' | 'md' | 'lg';

const FONT_SCALE_CSS: Record<FontScale, number> = {
  sm: 13,
  md: 14,
  lg: 16.5,
};

function SentimentBadge({ type }: { type: SentimentType }) {
  if (type === 'positive') {
    return (
      <span
        className="badge"
        style={{ background: '#ecfdf5', color: '#15803d', borderColor: '#bbf7d0' }}
      >
        ● เชิงบวก
      </span>
    );
  }
  if (type === 'negative') {
    return (
      <span
        className="badge"
        style={{ background: '#fef2f2', color: '#b91c1c', borderColor: '#fecaca' }}
      >
        ● เชิงลบ
      </span>
    );
  }
  return (
    <span
      className="badge"
      style={{ background: '#f1f5f9', color: '#475569', borderColor: '#cbd5e1' }}
    >
      ● เป็นกลาง
    </span>
  );
}

function ConfidenceBadge({ level }: { level: ConfidenceLevel }) {
  if (level === 'สูง') {
    return (
      <span
        className="badge"
        style={{ background: '#ecfdf5', color: '#15803d', borderColor: '#bbf7d0' }}
      >
        <CheckCircle2 size={12} /> สูง
      </span>
    );
  }
  if (level === 'ปานกลาง') {
    return (
      <span
        className="badge"
        style={{ background: '#eff6ff', color: '#1b3668', borderColor: '#bfdbfe' }}
      >
        <Info size={12} /> ปานกลาง
      </span>
    );
  }
  return (
    <span
      className="badge"
      style={{ background: '#fffbeb', color: '#b45309', borderColor: '#fde68a' }}
    >
      <AlertCircle size={12} /> ควรตรวจทาน
    </span>
  );
}

export function VoiceAnalyticsPage() {
  const { me } = useAuth();
  const { addAuditLog } = useDemoStore();
  const { pushToast } = useToast();

  // Accessibility font size control (MRTA standard)
  const [fontScale, setFontScale] = useState<FontScale>('md');

  // Topics state (editable via "แก้หมวดหมู่")
  const [topics, setTopics] = useState<SentimentTopic[]>(INITIAL_SENTIMENT_TOPICS);

  // Filter draft & applied state
  const [draftPeriod, setDraftPeriod] = useState<string>('30d');
  const [draftLine, setDraftLine] = useState<string>('all');
  const [draftTopic, setDraftTopic] = useState<string>('all');
  const [appliedPeriod, setAppliedPeriod] = useState<string>('30d');
  const [appliedLine, setAppliedLine] = useState<string>('all');
  const [appliedTopic, setAppliedTopic] = useState<string>('all');

  // Sync Voice Analytics topics from Go backend when apiMode === 'http'
  useEffect(() => {
    if (cfg.apiMode !== 'http') return;
    let cancelled = false;
    void mrtaApi.voice
      .topics({ period: appliedPeriod, line: appliedLine, topic: 'all' })
      .then((res) => {
        if (!cancelled && Array.isArray(res.items) && res.items.length > 0) {
          setTopics(res.items as unknown as SentimentTopic[]);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [appliedPeriod, appliedLine]);

  // Expand/collapse sample quote inline
  const [expandedQuotes, setExpandedQuotes] = useState<Record<string, boolean>>({});

  // Detail Side Drawer + sub-modals
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [reclassifyOpen, setReclassifyOpen] = useState(false);
  const [reclassifyTarget, setReclassifyTarget] = useState('');
  const [reclassifyNote, setReclassifyNote] = useState('');
  const [allPostsOpen, setAllPostsOpen] = useState(false);
  const [allPostsFilter, setAllPostsFilter] = useState<'all' | SentimentType>('all');
  const [showFormulaHighlight, setShowFormulaHighlight] = useState(false);

  const formulaRef = useRef<HTMLDivElement>(null);

  const periodObj = SENTIMENT_PERIODS.find((p) => p.id === appliedPeriod) ?? SENTIMENT_PERIODS[1];
  const lineObj = SENTIMENT_LINES.find((l) => l.id === appliedLine) ?? SENTIMENT_LINES[0];
  const isDefaultFilter = appliedPeriod === '30d' && appliedLine === 'all' && appliedTopic === 'all';

  // Compute scaled topics based on applied filters
  const displayedTopics = useMemo(() => {
    const multiplier = periodObj.scale * lineObj.scale;
    return topics
      .filter((t) => appliedTopic === 'all' || t.id === appliedTopic)
      .map((t) => {
        if (multiplier === 1) return t;
        const postCount = Math.max(12, Math.round(t.postCount * multiplier));
        const positiveCount = Math.round((postCount * t.positivePct) / 100);
        const negativeCount = Math.round((postCount * t.negativePct) / 100);
        const neutralCount = Math.max(0, postCount - positiveCount - negativeCount);
        return {
          ...t,
          postCount,
          positiveCount,
          neutralCount,
          negativeCount,
        };
      });
  }, [topics, appliedTopic, periodObj.scale, lineObj.scale]);

  // Compute 4 summary cards
  const summary = useMemo(() => {
    if (isDefaultFilter) {
      return BASELINE_SUMMARY;
    }
    if (appliedTopic === 'all') {
      const m = periodObj.scale * lineObj.scale;
      const totalPosts = Math.max(40, Math.round(BASELINE_SUMMARY.totalPosts * m));
      return {
        totalPosts,
        positivePct: BASELINE_SUMMARY.positivePct,
        neutralPct: BASELINE_SUMMARY.neutralPct,
        negativePct: BASELINE_SUMMARY.negativePct,
        positiveCount: Math.round((totalPosts * BASELINE_SUMMARY.positivePct) / 100),
        neutralCount: Math.round((totalPosts * BASELINE_SUMMARY.neutralPct) / 100),
        negativeCount: Math.round((totalPosts * BASELINE_SUMMARY.negativePct) / 100),
      };
    }
    const single = displayedTopics[0];
    if (!single) return BASELINE_SUMMARY;
    return {
      totalPosts: single.postCount,
      positivePct: single.positivePct,
      neutralPct: single.neutralPct,
      negativePct: single.negativePct,
      positiveCount: single.positiveCount,
      neutralCount: single.neutralCount,
      negativeCount: single.negativeCount,
    };
  }, [isDefaultFilter, appliedTopic, periodObj.scale, lineObj.scale, displayedTopics]);

  const selectedTopic = useMemo(
    () => displayedTopics.find((t) => t.id === selectedTopicId) ?? topics.find((t) => t.id === selectedTopicId) ?? null,
    [displayedTopics, topics, selectedTopicId]
  );

  const handleApplyFilter = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedPeriod(draftPeriod);
    setAppliedLine(draftLine);
    setAppliedTopic(draftTopic);
    pushToast('อัปเดตผลวิเคราะห์ตามตัวกรองที่เลือกแล้ว', 'info');
  };

  const scrollToFormula = () => {
    setShowFormulaHighlight(true);
    formulaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => setShowFormulaHighlight(false), 2200);
  };

  const handleConfirmReclassify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopic || !reclassifyTarget) return;
    if (cfg.apiMode === 'http') {
      void mrtaApi.voice
        .patchTopic(selectedTopic.id, {
          categoryGroup: reclassifyTarget,
          confidence: 'สูง',
          confidenceNote: `ผ่านการตรวจทานและยืนยันหมวดหมู่โดย ${me.name}`,
          note: reclassifyNote,
        })
        .catch(() => {});
    }
    setTopics((prev) =>
      prev.map((t) =>
        t.id === selectedTopic.id
          ? {
              ...t,
              categoryGroup: reclassifyTarget,
              confidence: 'สูง',
              confidenceNote: `ผ่านการตรวจทานและยืนยันหมวดหมู่โดย ${me.name}`,
            }
          : t
      )
    );
    addAuditLog({
      actor: me.name,
      action: 'voice_analytics.reclassify',
      resource: `${selectedTopic.name} → ${reclassifyTarget}`,
      resource_type: 'dataset',
      result: 'สำเร็จ',
      result_code: 200,
      details: { topic_id: selectedTopic.id, new_category: reclassifyTarget, note: reclassifyNote },
    });
    setReclassifyOpen(false);
    setReclassifyNote('');
    pushToast(`ปรับหมวดหมู่ประเด็น "${selectedTopic.name}" และบันทึกใน Audit Log แล้ว`);
  };

  const formatNet = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');

  return (
    <div
      className="page-content"
      style={{
        fontSize: FONT_SCALE_CSS[fontScale],
        color: '#1e293b',
      }}
    >
      {/* Header + MRTA Accessibility Font Size Control */}
      <div
        className="page-header"
        style={{
          alignItems: 'flex-start',
          paddingBottom: 16,
          borderBottom: '3px solid #1b3668',
          boxShadow: '0 2px 0 #c81e2b',
          marginBottom: 22,
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
            <span style={{ width: 18, height: 4, borderRadius: 99, background: '#1b3668' }} />
            <span style={{ width: 10, height: 4, borderRadius: 99, background: '#c81e2b' }} />
            <span style={{ fontSize: '0.8em', fontWeight: 700, color: '#1b3668', letterSpacing: '0.02em' }}>
              การรถไฟฟ้าขนส่งมวลชนแห่งประเทศไทย (รฟม.)
            </span>
          </div>
          <h1 className="page-title" style={{ color: '#1b3668', fontSize: '1.6em' }}>
            วิเคราะห์เสียงผู้ใช้บริการ
          </h1>
          <p className="page-subtitle" style={{ fontSize: '0.92em', color: '#475569' }}>
            สรุปความคิดเห็นจากโพสต์สาธารณะตามประเด็นและช่วงเวลาที่เลือก
          </p>
        </div>

        {/* MRTA Accessibility Text Size Switcher */}
        <div
          role="group"
          aria-label="ปรับขนาดตัวอักษรตามแนวทางการเข้าถึงเว็บไซต์ รฟม."
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 10px',
            borderRadius: 10,
            background: '#ffffff',
            border: '1px solid #cbd5e1',
          }}
        >
          <span style={{ fontSize: 12, color: '#475569', fontWeight: 500 }}>ขนาดตัวอักษร:</span>
          {(
            [
              { id: 'sm', label: 'ก-', title: 'ขนาดเล็ก' },
              { id: 'md', label: 'ก', title: 'ขนาดปกติ' },
              { id: 'lg', label: 'ก+', title: 'ขนาดใหญ่ (อ่านง่าย)' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              title={opt.title}
              aria-pressed={fontScale === opt.id}
              onClick={() => setFontScale(opt.id)}
              style={{
                minWidth: 32,
                height: 28,
                padding: '0 8px',
                borderRadius: 7,
                border: fontScale === opt.id ? '1.5px solid #1b3668' : '1px solid #e2e8f0',
                background: fontScale === opt.id ? '#1b3668' : '#ffffff',
                color: fontScale === opt.id ? '#ffffff' : '#1e293b',
                fontWeight: 700,
                fontSize: opt.id === 'sm' ? 12 : opt.id === 'lg' ? 15 : 13.5,
                cursor: 'pointer',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top Filter Bar */}
      <form
        onSubmit={handleApplyFilter}
        className="card"
        style={{
          padding: '14px 18px',
          marginBottom: 20,
          background: '#ffffff',
          display: 'flex',
          alignItems: 'flex-end',
          gap: 14,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ minWidth: 170, flex: '1 1 170px' }}>
          <label className="form-label" style={{ fontSize: '0.88em', color: '#334155' }}>
            ช่วงเวลา
          </label>
          <select
            className="select"
            value={draftPeriod}
            onChange={(e) => setDraftPeriod(e.target.value)}
            aria-label="เลือกช่วงเวลา"
          >
            {SENTIMENT_PERIODS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div style={{ minWidth: 170, flex: '1 1 170px' }}>
          <label className="form-label" style={{ fontSize: '0.88em', color: '#334155' }}>
            สายรถไฟฟ้า
          </label>
          <select
            className="select"
            value={draftLine}
            onChange={(e) => setDraftLine(e.target.value)}
            aria-label="เลือกสายรถไฟฟ้า"
          >
            {SENTIMENT_LINES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        <div style={{ minWidth: 210, flex: '1.2 1 210px' }}>
          <label className="form-label" style={{ fontSize: '0.88em', color: '#334155' }}>
            ประเด็น
          </label>
          <select
            className="select"
            value={draftTopic}
            onChange={(e) => setDraftTopic(e.target.value)}
            aria-label="เลือกประเด็น"
          >
            <option value="all">ทั้งหมด</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{
            height: 38,
            padding: '0 22px',
          }}
        >
          <Search size={15} />
          ค้นหา
        </button>
      </form>

      {/* 4 Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 16,
          marginBottom: 22,
        }}
      >
        {/* Total Posts */}
        <div
          className="card card-pad kpi-card"
          style={{ borderTop: '3.5px solid #1b3668', background: '#ffffff' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: '0.92em', fontWeight: 700, color: '#111827' }}>โพสต์ทั้งหมด</span>
            <div className="icon-tile icon-tile-sm icon-tile-blue">
              <MessageSquareText size={16} />
            </div>
          </div>
          <div style={{ fontSize: '2.1em', fontWeight: 800, color: '#0b0f19', lineHeight: 1.15, letterSpacing: '-0.025em' }}>
            {fmtNumber(summary.totalPosts)}
          </div>
          <div style={{ fontSize: '0.84em', color: '#64748b', marginTop: 6 }}>
            {periodObj.label} · {lineObj.label}
          </div>
        </div>

        {/* Positive */}
        <div
          className="card card-pad kpi-card"
          style={{ borderTop: '3.5px solid #15803d', background: '#ffffff' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: '0.92em', fontWeight: 700, color: '#15803d' }}>เชิงบวก</span>
            <span className="badge" style={{ background: '#ecfdf5', color: '#15803d', borderColor: '#bbf7d0' }}>
              สีเขียว · บวก
            </span>
          </div>
          <div style={{ fontSize: '2.1em', fontWeight: 800, color: '#15803d', lineHeight: 1.15, letterSpacing: '-0.025em' }}>
            {summary.positivePct}%
          </div>
          <div style={{ fontSize: '0.84em', color: '#475569', marginTop: 6 }}>
            จำนวน {fmtNumber(summary.positiveCount)} โพสต์
          </div>
        </div>

        {/* Neutral */}
        <div
          className="card card-pad kpi-card"
          style={{ borderTop: '3.5px solid #64748b', background: '#ffffff' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: '0.92em', fontWeight: 700, color: '#475569' }}>เป็นกลาง</span>
            <span className="badge" style={{ background: '#f1f5f9', color: '#475569', borderColor: '#cbd5e1' }}>
              สีเทา · กลาง
            </span>
          </div>
          <div style={{ fontSize: '2.1em', fontWeight: 800, color: '#334155', lineHeight: 1.15, letterSpacing: '-0.025em' }}>
            {summary.neutralPct}%
          </div>
          <div style={{ fontSize: '0.84em', color: '#475569', marginTop: 6 }}>
            จำนวน {fmtNumber(summary.neutralCount)} โพสต์
          </div>
        </div>

        {/* Negative */}
        <div
          className="card card-pad kpi-card"
          style={{ borderTop: '3.5px solid #c81e2b', background: '#ffffff' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: '0.92em', fontWeight: 700, color: '#b91c1c' }}>เชิงลบ</span>
            <span className="badge" style={{ background: '#fef2f2', color: '#b91c1c', borderColor: '#fecaca' }}>
              สีแดง · ลบ
            </span>
          </div>
          <div style={{ fontSize: '2.1em', fontWeight: 800, color: '#b91c1c', lineHeight: 1.15, letterSpacing: '-0.025em' }}>
            {summary.negativePct}%
          </div>
          <div style={{ fontSize: '0.84em', color: '#475569', marginTop: 6 }}>
            จำนวน {fmtNumber(summary.negativeCount)} โพสต์
          </div>
        </div>
      </div>

      {/* Topic Breakdown Table */}
      <div className="card" style={{ background: '#ffffff', overflow: 'hidden', marginBottom: 16 }}>
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <h2 className="card-title" style={{ color: '#0f172a', fontSize: '1.08em' }}>
              ตารางแยกประเด็นความคิดเห็น
            </h2>
            <div style={{ fontSize: '0.84em', color: '#64748b', marginTop: 2 }}>
              คลิกที่แต่ละแถวเพื่อเปิดแผงรายละเอียดประเด็น ตัวอย่างโพสต์ และเหตุผลการจัดประเภท
            </div>
          </div>

          {/* Explicit Color Legend */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: '0.84em', color: '#334155', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#16a34a' }} />
              เชิงบวก
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#94a3b8' }} />
              เป็นกลาง
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#dc2626' }} />
              เชิงลบ
            </span>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ minWidth: 185 }}>ประเด็น</th>
                <th style={{ minWidth: 105, textAlign: 'right' }}>จำนวนโพสต์</th>
                <th style={{ minWidth: 215 }}>บวก / กลาง / ลบ</th>
                <th style={{ minWidth: 130, textAlign: 'center' }}>
                  <div>อารมณ์สุทธิ</div>
                  <button
                    type="button"
                    onClick={scrollToFormula}
                    style={{
                      border: 'none',
                      background: 'none',
                      padding: 0,
                      marginTop: 2,
                      fontSize: 11,
                      color: '#1b3668',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      fontWeight: 500,
                      textDecoration: 'underline',
                    }}
                  >
                    <HelpCircle size={11} /> วิธีคำนวณ
                  </button>
                </th>
                <th style={{ minWidth: 300 }}>ตัวอย่างโพสต์</th>
              </tr>
            </thead>
            <tbody>
              {displayedTopics.map((topic) => {
                const isExpanded = Boolean(expandedQuotes[topic.id]);
                const netColor =
                  topic.netSentiment > 0 ? '#15803d' : topic.netSentiment < 0 ? '#b91c1c' : '#475569';
                const netBg =
                  topic.netSentiment > 0 ? '#ecfdf5' : topic.netSentiment < 0 ? '#fef2f2' : '#f1f5f9';
                const netBorder =
                  topic.netSentiment > 0 ? '#bbf7d0' : topic.netSentiment < 0 ? '#fecaca' : '#cbd5e1';

                return (
                  <tr
                    key={topic.id}
                    className="clickable"
                    onClick={() => {
                      setSelectedTopicId(topic.id);
                      setReclassifyOpen(false);
                    }}
                    style={{
                      background: selectedTopicId === topic.id ? '#eff6ff' : undefined,
                    }}
                  >
                    <td>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{topic.name}</div>
                      <div style={{ fontSize: '0.82em', color: '#64748b', marginTop: 2 }}>
                        {topic.categoryGroup}
                      </div>
                    </td>

                    <td style={{ textAlign: 'right', fontWeight: 600, color: '#0f172a' }}>
                      {fmtNumber(topic.postCount)}
                    </td>

                    <td>
                      {/* Stacked Sentiment Bar */}
                      <div
                        style={{
                          display: 'flex',
                          height: 9,
                          borderRadius: 999,
                          overflow: 'hidden',
                          background: '#e2e8f0',
                          marginBottom: 6,
                        }}
                        aria-label={`บวก ${topic.positivePct}%, กลาง ${topic.neutralPct}%, ลบ ${topic.negativePct}%`}
                      >
                        <div style={{ width: `${topic.positivePct}%`, background: '#16a34a' }} />
                        <div style={{ width: `${topic.neutralPct}%`, background: '#94a3b8' }} />
                        <div style={{ width: `${topic.negativePct}%`, background: '#dc2626' }} />
                      </div>
                      <div style={{ fontSize: '0.84em', display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ color: '#15803d', fontWeight: 600 }}>บวก {topic.positivePct}%</span>
                        <span style={{ color: '#cbd5e1' }}>/</span>
                        <span style={{ color: '#475569', fontWeight: 500 }}>กลาง {topic.neutralPct}%</span>
                        <span style={{ color: '#cbd5e1' }}>/</span>
                        <span style={{ color: '#b91c1c', fontWeight: 600 }}>ลบ {topic.negativePct}%</span>
                      </div>
                    </td>

                    <td style={{ textAlign: 'center' }}>
                      <span
                        className="badge"
                        style={{
                          background: netBg,
                          color: netColor,
                          borderColor: netBorder,
                          fontSize: '0.92em',
                          padding: '3px 12px',
                          fontWeight: 700,
                        }}
                      >
                        {formatNet(topic.netSentiment)}
                      </span>
                    </td>

                    <td>
                      <div
                        style={{
                          color: '#334155',
                          display: '-webkit-box',
                          WebkitLineClamp: isExpanded ? 'unset' : 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        “{topic.sampleQuote}”
                      </div>
                      <div style={{ marginTop: 4, display: 'flex', gap: 12, alignItems: 'center' }}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedQuotes((prev) => ({ ...prev, [topic.id]: !prev[topic.id] }));
                          }}
                          style={{
                            border: 'none',
                            background: 'none',
                            padding: 0,
                            color: '#1b3668',
                            fontWeight: 600,
                            fontSize: '0.85em',
                            cursor: 'pointer',
                          }}
                        >
                          {isExpanded ? 'ย่อข้อความ' : 'อ่านเพิ่ม'}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTopicId(topic.id);
                          }}
                          style={{
                            border: 'none',
                            background: 'none',
                            padding: 0,
                            color: '#475569',
                            fontSize: '0.84em',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          ดูรายละเอียดประเด็น <ExternalLink size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Disclaimer footer inside table */}
        <div
          style={{
            padding: '10px 18px',
            background: '#f8fafc',
            borderTop: '1px solid #e2e8f0',
            fontSize: '0.84em',
            color: '#64748b',
          }}
        >
          ตัวอย่างข้อความและตัวเลขข้างต้นเป็นข้อมูลจำลองเพื่อแสดงหน้าตาและวิธีคำนวณ ไม่ใช่ผลวิเคราะห์โพสต์จริง
        </div>
      </div>

      {/* Calculation Method Box (below table) */}
      <div
        ref={formulaRef}
        className="card"
        style={{
          padding: '16px 20px',
          background: showFormulaHighlight ? '#eff6ff' : '#ffffff',
          borderColor: showFormulaHighlight ? '#1b3668' : '#e2e8f0',
          transition: 'background 0.25s, border-color 0.25s',
          color: '#475569',
          fontSize: '0.88em',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, color: '#1b3668', marginBottom: 8 }}>
          <Info size={16} />
          <span>วิธีคำนวณค่าอารมณ์สุทธิ (Net Sentiment)</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          <div style={{ lineHeight: 1.65 }}>
            <div style={{ fontWeight: 600, color: '#1e293b' }}>
              อารมณ์สุทธิ = (% เชิงบวก − % เชิงลบ)
            </div>
            <div>• ค่าอยู่ระหว่าง <strong>−100</strong> ถึง <strong>+100</strong></div>
            <div>• ค่าเป็นบวกแปลว่าเสียงเชิงบวกมากกว่า ค่าติดลบแปลว่าเสียงเชิงลบมากกว่า</div>
          </div>

          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 10,
              padding: '10px 14px',
              lineHeight: 1.65,
            }}
          >
            <div style={{ fontWeight: 600, color: '#1e293b', marginBottom: 3 }}>ตัวอย่างประเด็นค่าโดยสาร:</div>
            <div>• เชิงบวก 64 โพสต์ จาก 320 = <strong>20%</strong></div>
            <div>• เชิงลบ 176 โพสต์ จาก 320 = <strong>55%</strong></div>
            <div>
              • อารมณ์สุทธิ = 20 − 55 = <strong style={{ color: '#b91c1c' }}>−35</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Side Detail Drawer when a Topic is Opened */}
      {selectedTopic && (
        <div className="drawer-backdrop" onClick={() => setSelectedTopicId(null)}>
          <div
            className="drawer"
            style={{ maxWidth: 500 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`รายละเอียดประเด็น ${selectedTopic.name}`}
          >
            {/* Drawer Header */}
            <div
              style={{
                padding: '18px 22px',
                borderBottom: '1px solid #e2e8f0',
                background: '#f8fafc',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#1b3668', marginBottom: 3 }}>
                    รายละเอียดประเด็น · {selectedTopic.categoryGroup}
                  </div>
                  <h2 style={{ margin: 0, fontSize: 19, color: '#0f172a' }}>{selectedTopic.name}</h2>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setSelectedTopicId(null)}
                  aria-label="ปิดแผงรายละเอียด"
                >
                  <X size={18} />
                </button>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
                <span className="badge badge-internal">จำนวน {fmtNumber(selectedTopic.postCount)} โพสต์</span>
                <span
                  className="badge"
                  style={{
                    background: selectedTopic.netSentiment >= 0 ? '#ecfdf5' : '#fef2f2',
                    color: selectedTopic.netSentiment >= 0 ? '#15803d' : '#b91c1c',
                    borderColor: selectedTopic.netSentiment >= 0 ? '#bbf7d0' : '#fecaca',
                  }}
                >
                  อารมณ์สุทธิ {formatNet(selectedTopic.netSentiment)}
                </span>
                <ConfidenceBadge level={selectedTopic.confidence} />
              </div>
            </div>

            {/* Drawer Scrollable Body */}
            <div style={{ padding: '18px 22px', flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* 1. Topic Summary */}
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>สรุปประเด็น</div>
                <p
                  style={{
                    margin: 0,
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    color: '#334155',
                    lineHeight: 1.6,
                  }}
                >
                  {selectedTopic.summary}
                </p>
              </div>

              {/* 2. Sentiment Breakdown Bar + Counts */}
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
                  สัดส่วนอารมณ์ (พร้อมจำนวนโพสต์)
                </div>
                <div
                  style={{
                    display: 'flex',
                    height: 14,
                    borderRadius: 999,
                    overflow: 'hidden',
                    background: '#e2e8f0',
                    marginBottom: 10,
                  }}
                >
                  <div style={{ width: `${selectedTopic.positivePct}%`, background: '#16a34a' }} />
                  <div style={{ width: `${selectedTopic.neutralPct}%`, background: '#94a3b8' }} />
                  <div style={{ width: `${selectedTopic.negativePct}%`, background: '#dc2626' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  <div style={{ padding: '8px 10px', borderRadius: 8, background: '#ecfdf5', border: '1px solid #bbf7d0' }}>
                    <div style={{ fontSize: 11.5, color: '#15803d', fontWeight: 600 }}>เชิงบวก (สีเขียว)</div>
                    <div style={{ fontWeight: 700, color: '#15803d', fontSize: 15 }}>
                      {selectedTopic.positivePct}%
                    </div>
                    <div style={{ fontSize: 11.5, color: '#166534' }}>{fmtNumber(selectedTopic.positiveCount)} โพสต์</div>
                  </div>
                  <div style={{ padding: '8px 10px', borderRadius: 8, background: '#f1f5f9', border: '1px solid #cbd5e1' }}>
                    <div style={{ fontSize: 11.5, color: '#475569', fontWeight: 600 }}>เป็นกลาง (สีเทา)</div>
                    <div style={{ fontWeight: 700, color: '#334155', fontSize: 15 }}>
                      {selectedTopic.neutralPct}%
                    </div>
                    <div style={{ fontSize: 11.5, color: '#475569' }}>{fmtNumber(selectedTopic.neutralCount)} โพสต์</div>
                  </div>
                  <div style={{ padding: '8px 10px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca' }}>
                    <div style={{ fontSize: 11.5, color: '#b91c1c', fontWeight: 600 }}>เชิงลบ (สีแดง)</div>
                    <div style={{ fontWeight: 700, color: '#b91c1c', fontSize: 15 }}>
                      {selectedTopic.negativePct}%
                    </div>
                    <div style={{ fontSize: 11.5, color: '#991b1b' }}>{fmtNumber(selectedTopic.negativeCount)} โพสต์</div>
                  </div>
                </div>
              </div>

              {/* 3. Classification Reason & Detected Keywords */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>
                  <Tag size={14} color="#1b3668" />
                  <span>เหตุผลที่ระบบจัดประเภท</span>
                </div>
                <div style={{ fontSize: 13, color: '#475569', marginBottom: 8 }}>{selectedTopic.classificationReason}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {selectedTopic.detectedKeywords.map((kw) => (
                    <span
                      key={kw}
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        color: '#1b3668',
                        fontSize: 12,
                        fontWeight: 500,
                      }}
                    >
                      “{kw}”
                    </span>
                  ))}
                </div>
              </div>

              {/* 4. Analysis Confidence */}
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>ความมั่นใจของผลวิเคราะห์</div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{selectedTopic.confidenceNote}</div>
                </div>
                <ConfidenceBadge level={selectedTopic.confidence} />
              </div>

              {/* 5. Sample Posts */}
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
                  ตัวอย่างโพสต์ ({selectedTopic.posts.length} รายการล่าสุด)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {selectedTopic.posts.slice(0, 3).map((post) => (
                    <div
                      key={post.id}
                      style={{
                        padding: '11px 13px',
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        background: '#ffffff',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 6 }}>
                        <span style={{ fontSize: 12, color: '#64748b' }}>
                          <strong>{post.platform}</strong> · {post.line} · {post.date}
                        </span>
                        <SentimentBadge type={post.sentiment} />
                      </div>
                      <div style={{ fontSize: 13.5, color: '#1e293b', lineHeight: 1.55 }}>“{post.text}”</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Inline Reclassify Form when clicked */}
              {reclassifyOpen && (
                <form
                  onSubmit={handleConfirmReclassify}
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: '#1b3668' }}>แก้ไขหมวดหมู่ประเด็น</div>
                  <select
                    className="select"
                    value={reclassifyTarget}
                    onChange={(e) => setReclassifyTarget(e.target.value)}
                  >
                    {TOPIC_RECLASSIFY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <input
                    className="input"
                    value={reclassifyNote}
                    onChange={(e) => setReclassifyNote(e.target.value)}
                    placeholder="เหตุผลเพิ่มเติม (ถ้ามี)"
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button type="button" className="btn btn-sm" onClick={() => setReclassifyOpen(false)}>
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      className="btn btn-sm"
                      style={{ background: '#1b3668', borderColor: '#1b3668', color: '#fff' }}
                    >
                      บันทึกการแก้หมวดหมู่
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Drawer Footer Buttons */}
            <div
              style={{
                padding: '14px 22px',
                borderTop: '1px solid #e2e8f0',
                background: '#f8fafc',
                display: 'flex',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setReclassifyTarget(selectedTopic.name);
                  setReclassifyOpen((v) => !v);
                }}
              >
                <Tag size={15} />
                แก้หมวดหมู่
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: '#1b3668', borderColor: '#1b3668', color: '#ffffff', fontWeight: 600 }}
                onClick={() => {
                  setAllPostsFilter('all');
                  setAllPostsOpen(true);
                }}
              >
                <ListFilter size={15} />
                ดูโพสต์ทั้งหมด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* All Posts Modal */}
      {allPostsOpen && selectedTopic && (
        <div className="backdrop" onClick={() => setAllPostsOpen(false)}>
          <div
            className="modal"
            style={{ maxWidth: 680 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18 }}>โพสต์ทั้งหมด — ประเด็น “{selectedTopic.name}”</h3>
                <div style={{ fontSize: 12.5, color: '#64748b' }}>
                  ตัวอย่างโพสต์สาธารณะ (ข้อมูลจำลอง) · กรองตามอารมณ์ได้
                </div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setAllPostsOpen(false)} aria-label="ปิด">
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
              {(
                [
                  { id: 'all', label: `ทั้งหมด (${selectedTopic.posts.length})` },
                  { id: 'positive', label: 'เชิงบวก (สีเขียว)' },
                  { id: 'neutral', label: 'เป็นกลาง (สีเทา)' },
                  { id: 'negative', label: 'เชิงลบ (สีแดง)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAllPostsFilter(tab.id)}
                  className="btn btn-sm"
                  style={
                    allPostsFilter === tab.id
                      ? { background: '#1b3668', borderColor: '#1b3668', color: '#fff' }
                      : undefined
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {selectedTopic.posts
                .filter((p) => allPostsFilter === 'all' || p.sentiment === allPostsFilter)
                .map((post) => (
                  <div
                    key={post.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: '1px solid #e2e8f0',
                      background: '#fcfcfd',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: 12.5, color: '#64748b' }}>
                        <strong>{post.platform}</strong> · {post.line} · {post.date}
                      </span>
                      <SentimentBadge type={post.sentiment} />
                    </div>
                    <div style={{ fontSize: 14, color: '#1e293b', marginBottom: 8 }}>“{post.text}”</div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {post.matchedKeywords.map((kw) => (
                        <span key={kw} className="badge badge-internal" style={{ fontSize: 11 }}>
                          คำที่พบ: “{kw}”
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
