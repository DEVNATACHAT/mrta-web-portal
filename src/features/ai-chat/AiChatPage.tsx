import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Plus,
  Search,
  ShieldCheck,
  Square,
  ArrowUp,
  Trash2,
  MessageSquare,
  PanelLeft,
  Copy,
  Check,
  ArrowUpRight,
  ArrowDown,
  X,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { useDemoStore, generateDemoAiResponse, SUGGESTED_PROMPTS } from '../../mocks/mockStore';
import { Forbidden403 } from '../../shared/ui/Forbidden403';
import { useToast } from '../../shared/ui/Toast';
import { cfg } from '../../shared/config';
import { mrtaApi } from '../../shared/api/registry';
import type { Classification } from '../../shared/types/api';

function renderInlineFormatting(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} style={{ color: 'var(--ink-black)', fontWeight: 600 }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={i}>{part.slice(1, -1)}</code>;
    }
    return <span key={i}>{part}</span>;
  });
}

function FormattedAnswer({ content, streaming }: { content: string; streaming?: boolean }) {
  if (!content && streaming) return null;

  const lines = content.split('\n');
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyPrefix}`}>
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineFormatting(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(`empty-${idx}`);
      return;
    }
    if (trimmed.startsWith('• ') || trimmed.startsWith('- ')) {
      listItems.push(trimmed.slice(2));
      return;
    }
    flushList(`p-${idx}`);
    blocks.push(<p key={`p-${idx}`}>{renderInlineFormatting(trimmed)}</p>);
  });
  flushList('end');

  return (
    <div className="chat-ai-prose">
      {blocks}
      {streaming && <span className="stream-cursor" />}
    </div>
  );
}

export function AiChatPage() {
  const { sessionId } = useParams<{ sessionId?: string }>();
  const navigate = useNavigate();
  const { me } = useAuth();
  const {
    sessions,
    quota,
    settings,
    createAiSession,
    deleteAiSession,
    appendAiMessage,
    updateAiMessage,
    consumeAiQuota,
    addAuditLog,
  } = useDemoStore();
  const { pushToast } = useToast();

  const [sessionSearch, setSessionSearch] = useState('');
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const streamTimerRef = useRef<number | null>(null);
  const abortCtrlRef = useRef<AbortController | null>(null);
  const activeStreamMsgRef = useRef<{ sessionId: string; msgId: string } | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isNearBottomRef = useRef(true);
  const scrollRafRef = useRef<number | null>(null);

  const activeSession = sessions.find((s) => s.id === sessionId) ?? sessions[0];
  const lastMsgContent = activeSession?.messages[activeSession.messages.length - 1]?.content ?? '';

  const scrollToBottom = (smooth = false) => {
    const el = messagesContainerRef.current;
    if (!el) return;
    if (smooth) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    } else {
      const prevBehavior = el.style.scrollBehavior;
      el.style.scrollBehavior = 'auto';
      el.scrollTop = el.scrollHeight;
      el.style.scrollBehavior = prevBehavior;
    }
  };

  // Auto-follow streaming tokens smoothly via rAF without fighting manual scroll
  useEffect(() => {
    if (!isNearBottomRef.current) return;
    if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollToBottom(!isStreaming);
    });
    return () => {
      if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    };
  }, [activeSession?.id, activeSession?.messages.length, lastMsgContent, isStreaming]);

  // Auto-grow textarea height smoothly (1 to 5 rows)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [input]);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
      abortCtrlRef.current?.abort();
    };
  }, []);

  const handleScroll = () => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = distanceFromBottom < 80;
    isNearBottomRef.current = near;
    setShowScrollBottom(!near && el.scrollHeight > el.clientHeight + 120);
  };

  const handleToggleSidebar = () => {
    if (window.innerWidth <= 820) {
      setMobileSidebarOpen((v) => !v);
    } else {
      setDesktopSidebarOpen((v) => !v);
    }
  };

  if (!me.permissions.ai_enabled) {
    return (
      <div className="page-content">
        <Forbidden403
          title="ผู้ช่วย AI ไม่เปิดใช้งานสำหรับบทบาทผู้ใช้งานทั่วไป (403)"
          detail="บัญชีผู้ใช้งานทั่วไปไม่มีสิทธิ์ใช้งานผู้ช่วย AI กรุณาสลับบทบาทที่เมนูมุมขวาบนหากต้องการทดสอบ"
        />
      </div>
    );
  }

  const quotaExhausted = quota.used >= quota.limit;

  const stopStreaming = () => {
    if (streamTimerRef.current) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    if (abortCtrlRef.current) {
      abortCtrlRef.current.abort();
      abortCtrlRef.current = null;
    }
    if (activeStreamMsgRef.current) {
      const { sessionId: sid, msgId } = activeStreamMsgRef.current;
      updateAiMessage(sid, msgId, { status: 'cancelled' });
      activeStreamMsgRef.current = null;
    }
    setIsStreaming(false);
    setStatusText('');
    pushToast('หยุดการสร้างคำตอบแล้ว', 'info');
  };

  const sendMessage = (text: string) => {
    const clean = text.trim();
    if (!clean || isStreaming || quotaExhausted) return;

    let targetSession = activeSession;
    if (!targetSession) {
      targetSession = createAiSession(clean.slice(0, 36));
      navigate(`/ai/${targetSession.id}`);
    }
    const sid = targetSession.id;

    isNearBottomRef.current = true;
    setShowScrollBottom(false);

    appendAiMessage(sid, {
      id: `u-${Date.now()}`,
      role: 'user',
      content: clean,
      created_at: 'ตอนนี้',
    });

    setInput('');
    consumeAiQuota();

    const aiMsgId = `a-${Date.now() + 1}`;

    if (cfg.apiMode === 'http') {
      appendAiMessage(sid, {
        id: aiMsgId,
        role: 'assistant',
        content: '',
        created_at: 'ตอนนี้',
        sources: [],
        status: 'streaming',
        model: 'mrta-api-service',
      });
      setIsStreaming(true);
      setStatusText('กำลังค้นข้อมูลตามสิทธิ์...');
      activeStreamMsgRef.current = { sessionId: sid, msgId: aiMsgId };
      const ctrl = new AbortController();
      abortCtrlRef.current = ctrl;

      void (async () => {
        try {
          const remoteSess = await mrtaApi.ai.createSession(clean.slice(0, 60));
          let acc = '';
          await mrtaApi.ai.sendMessageStream(
            remoteSess.id,
            { content: clean },
            {
              onMeta: (m) => updateAiMessage(sid, aiMsgId, { model: m.model }),
              onStatus: (st) => setStatusText(st.text),
              onSources: (srcs) => {
                setStatusText('กำลังเรียบเรียงคำตอบ...');
                updateAiMessage(sid, aiMsgId, {
                  sources: srcs.map((s) => ({
                    dataset_id: s.dataset_id,
                    title: s.title,
                    classification: s.classification as Classification,
                    snippet: s.snippet ?? '',
                  })),
                });
              },
              onToken: (t) => {
                setStatusText('');
                acc += t.text;
                updateAiMessage(sid, aiMsgId, { content: acc });
              },
              onDone: () => {
                updateAiMessage(sid, aiMsgId, { status: 'completed' });
              },
              onError: (e) => {
                updateAiMessage(sid, aiMsgId, {
                  content: acc || e.problem.detail || e.problem.title,
                  status: 'error',
                });
              },
            },
            { signal: ctrl.signal }
          );
        } catch (err) {
          if ((err as Error)?.name !== 'AbortError') {
            const detail = err instanceof Error ? err.message : 'ไม่ทราบสาเหตุ';
            updateAiMessage(sid, aiMsgId, {
              content: `เชื่อมต่อ AI API ไม่สำเร็จ (${detail}) กรุณาลองใหม่อีกครั้ง`,
              status: 'error',
            });
            pushToast('เชื่อมต่อ AI API ไม่สำเร็จ', 'error');
          }
        } finally {
          abortCtrlRef.current = null;
          activeStreamMsgRef.current = null;
          setIsStreaming(false);
          setStatusText('');
        }
      })();
      return;
    }

    const { answer, sources } = generateDemoAiResponse(clean, me);

    appendAiMessage(sid, {
      id: aiMsgId,
      role: 'assistant',
      content: '',
      created_at: 'ตอนนี้',
      sources,
      status: 'streaming',
      model: 'ollama/gpt-oss:20b',
    });

    addAuditLog({
      actor: me.name,
      action: 'ai.message',
      resource: `session ${sid.slice(-8)}`,
      resource_type: 'ai',
      result: 'สำเร็จ',
      result_code: 200,
      details: { question_length: clean.length, sources_count: sources.length, secret_filtered: true },
    });

    setIsStreaming(true);
    setStatusText('กำลังเรียบเรียงคำตอบ...');
    activeStreamMsgRef.current = { sessionId: sid, msgId: aiMsgId };

    let cursor = 0;
    const chunkSize = 6;
    streamTimerRef.current = window.setInterval(() => {
      cursor += chunkSize;
      if (cursor >= answer.length) {
        if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
        streamTimerRef.current = null;
        activeStreamMsgRef.current = null;
        updateAiMessage(sid, aiMsgId, { content: answer, status: 'completed' });
        setIsStreaming(false);
        setStatusText('');
      } else {
        setStatusText('');
        updateAiMessage(sid, aiMsgId, { content: answer.slice(0, cursor) });
      }
    }, 18);
  };

  const handleNewChat = () => {
    if (isStreaming) stopStreaming();
    const s = createAiSession('แชตใหม่');
    navigate(`/ai/${s.id}`);
    setMobileSidebarOpen(false);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(sessionSearch.trim().toLowerCase())
  );

  return (
    <div className={`ai-layout ${!desktopSidebarOpen ? 'sidebar-collapsed' : ''}`}>
      {/* Mobile Sidebar Backdrop */}
      <div
        className={`ai-sidebar-backdrop ${mobileSidebarOpen ? 'open' : ''}`}
        onClick={() => setMobileSidebarOpen(false)}
      />

      {/* Left Session List */}
      <aside className={`ai-sidebar ${mobileSidebarOpen ? 'mobile-open' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1, height: 36 }} onClick={handleNewChat}>
            <Plus size={15} /> แชตใหม่
          </button>
          {mobileSidebarOpen && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="ปิดรายการแชต"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div style={{ position: 'relative', marginBottom: 12 }}>
          <Search
            size={14}
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 32, height: 34, fontSize: 13 }}
            value={sessionSearch}
            onChange={(e) => setSessionSearch(e.target.value)}
            placeholder="ค้นหาประวัติแชต"
          />
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {(['วันนี้', '7 วันที่ผ่านมา', 'ก่อนหน้านี้'] as const).map((grp) => {
            const items = filteredSessions.filter((s) => s.group === grp);
            if (items.length === 0) return null;
            return (
              <div key={grp} style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', padding: '0 8px 5px' }}>
                  {grp}
                </div>
                {items.map((s) => {
                  const active = activeSession?.id === s.id;
                  return (
                    <div
                      key={s.id}
                      className={`ai-session-item ${active ? 'active' : ''}`}
                      onClick={() => {
                        if (isStreaming) stopStreaming();
                        navigate(`/ai/${s.id}`);
                        setMobileSidebarOpen(false);
                      }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                        {s.title}
                      </span>
                      {sessions.length > 1 && (
                        <button
                          type="button"
                          className="ai-session-del"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteAiSession(s.id);
                          }}
                          title="ลบแชต"
                          aria-label="ลบแชต"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, fontSize: 11.5, color: 'var(--text-faint)' }}>
          เก็บประวัติแชต {settings.chatRetentionDays} วัน (PDPA)
        </div>
      </aside>

      {/* Main Chat Area */}
      <div className="ai-main">
        {/* Minimal Single-Row Header */}
        <div className="ai-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <button
              type="button"
              className="icon-btn"
              onClick={handleToggleSidebar}
              aria-label="เปิดหรือซ่อนประวัติแชต"
              title="ประวัติแชต"
            >
              <PanelLeft size={17} />
            </button>
            <strong
              style={{
                fontSize: 14.5,
                fontWeight: 600,
                color: 'var(--ink-black)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {activeSession?.title ?? 'ผู้ช่วย AI รฟม.'}
            </strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                borderRadius: 999,
                background: '#f8fafc',
                border: '1px solid var(--border)',
                fontSize: 12,
                color: 'var(--text-muted)',
              }}
              title="ตอบเฉพาะข้อมูลที่คุณมีสิทธิ์ ไม่นำข้อมูลลับมากมาประมวลผล"
            >
              <ShieldCheck size={13} color="#15803d" />
              <span>ข้อมูลตามสิทธิ์</span>
            </span>

            {!desktopSidebarOpen && (
              <button type="button" className="btn btn-sm" onClick={handleNewChat}>
                <Plus size={14} /> แชตใหม่
              </button>
            )}
          </div>
        </div>

        {/* Messages Stream */}
        <div ref={messagesContainerRef} onScroll={handleScroll} className="ai-messages" aria-live="polite">
          <div className="ai-messages-inner">
            {(!activeSession || activeSession.messages.length === 0) && (
              <div style={{ maxWidth: 640, margin: '44px auto 16px', width: '100%' }}>
                <div style={{ textAlign: 'center', marginBottom: 26 }}>
                  <h2 style={{ margin: '0 0 8px', fontSize: 23, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--ink-black)' }}>
                    ถามข้อมูลองค์กรกับผู้ช่วย AI รฟม.
                  </h2>
                  <p style={{ color: 'var(--text-muted)', margin: '0 auto', maxWidth: 460, fontSize: 14 }}>
                    พิมพ์คำถามหรือเลือกตัวอย่างด้านล่าง ระบบจะตอบจากข้อมูลองค์กรที่มีตามสิทธิ์ของคุณ
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 10 }}>
                  {SUGGESTED_PROMPTS.map((sp) => {
                    const isSecurityTest = sp.tag.includes('ข้อมูลลับ') || sp.tag.includes('ส่วนบุคคล');
                    return (
                      <button
                        key={sp.label}
                        type="button"
                        onClick={() => sendMessage(sp.prompt)}
                        className={`ai-prompt-card ${isSecurityTest ? 'accent-red' : ''}`}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <span
                            className="badge"
                            style={
                              isSecurityTest
                                ? { background: 'var(--accent-red-soft)', color: 'var(--accent-red)', borderColor: 'var(--accent-red-border)' }
                                : { background: 'var(--primary-soft)', color: 'var(--primary)', borderColor: 'var(--primary-border)' }
                            }
                          >
                            {sp.tag}
                          </span>
                          <ArrowUpRight size={14} color={isSecurityTest ? '#c81e2b' : '#64748b'} />
                        </div>
                        <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink-black)', lineHeight: 1.45 }}>
                          {sp.prompt}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeSession?.messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="chat-bubble-user chat-msg-enter">
                  {m.content}
                </div>
              ) : (
                <div key={m.id} className="chat-bubble-ai chat-msg-enter">
                  <div className="chat-ai-avatar" aria-hidden="true">
                    <MessageSquare size={14} />
                  </div>

                  <div className="chat-ai-body">
                    {/* Streaming status indicator (only while loading/streaming) */}
                    {m.status === 'streaming' && !m.content && (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: 'var(--text-muted)', padding: '3px 0' }}>
                        <span className="typing-dots" aria-label="กำลังสร้างคำตอบ">
                          <span />
                          <span />
                          <span />
                        </span>
                        <span>{statusText || 'กำลังค้นและเรียบเรียงคำตอบ...'}</span>
                      </div>
                    )}

                    {/* Clean Editorial Answer First */}
                    <FormattedAnswer content={m.content} streaming={m.status === 'streaming'} />

                    {m.status === 'cancelled' && (
                      <div style={{ marginTop: 8 }}>
                        <span className="badge badge-status-pending">หยุดการสร้างคำตอบแล้ว</span>
                      </div>
                    )}

                    {/* Quiet Footer Actions */}
                    {m.status !== 'streaming' && (
                      <div className="chat-meta-row">
                        <span>{m.created_at}</span>
                        <button
                          type="button"
                          className="chat-copy-btn"
                          onClick={() => handleCopy(m.id, m.content)}
                        >
                          {copiedId === m.id ? <Check size={13} color="#15803d" /> : <Copy size={13} />}
                          {copiedId === m.id ? 'คัดลอกแล้ว' : 'คัดลอก'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        {/* Floating Scroll-to-Bottom Button */}
        {showScrollBottom && (
          <div style={{ position: 'relative', height: 0, display: 'flex', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                isNearBottomRef.current = true;
                setShowScrollBottom(false);
                scrollToBottom(true);
              }}
              style={{
                position: 'absolute',
                bottom: 12,
                borderRadius: 999,
                boxShadow: 'var(--shadow-md)',
                zIndex: 5,
              }}
            >
              <ArrowDown size={13} /> เลื่อนลงล่าสุด
            </button>
          </div>
        )}

        {/* Sleek Floating Pill Composer */}
        <div className="ai-composer-wrap">
          <div className="ai-composer-inner">
            <div className="ai-composer" style={{ background: quotaExhausted ? '#f8fafc' : '#ffffff' }}>
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                disabled={quotaExhausted}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
                placeholder={
                  quotaExhausted
                    ? `โควตาคำถามวันนี้หมดแล้ว — ใช้งานได้อีกครั้งเวลา ${quota.resets_at}`
                    : 'ถามเกี่ยวกับข้อมูล รฟม. ...'
                }
              />

              {isStreaming ? (
                <button
                  type="button"
                  className="ai-send-btn stop"
                  onClick={stopStreaming}
                  aria-label="หยุดสร้างคำตอบ"
                  title="หยุดสร้างคำตอบ"
                >
                  <Square size={14} fill="currentColor" />
                </button>
              ) : (
                <button
                  type="button"
                  className="ai-send-btn"
                  disabled={!input.trim() || quotaExhausted}
                  onClick={() => sendMessage(input)}
                  aria-label="ส่งคำถาม"
                  title="ส่งคำถาม (Enter)"
                >
                  <ArrowUp size={18} />
                </button>
              )}
            </div>

            <div className="ai-composer-footer">
              <span>ประมวลผลภายใน รฟม. · ตอบจากข้อมูลที่มีตามสิทธิ์ของคุณ</span>
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                โควตาวันนี้ <strong style={{ color: 'var(--text-secondary)' }}>{quota.used}</strong>/{quota.limit}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
