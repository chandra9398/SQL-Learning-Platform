import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LanguageMenu } from '@/components/layout/LanguageMenu';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Flag,
  Play,
  Send,
} from 'lucide-react';
import {
  fetchExamAttempt,
  runExamSqlPreview,
  saveExamAnswer,
  submitExamAttempt,
} from '@/api/certificationApi';
import { SqlPlaygroundEditor } from '@/components/sql-editor/SqlPlaygroundEditor';
import { TableSlab } from '@/components/database/TableSlab';
import { tokenizeSql } from '@/engine/sql/highlighter';
import { getTableRows } from '@/engine/sql/sqliteEngine';
import { useAppStore } from '@/store/useAppStore';
import type { ExamQuestionClient } from '@/types/certification';
import type { SqlQueryResult } from '@/types';

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function ExamPage() {
  const { t } = useTranslation('exams');
  const { attemptId = '' } = useParams();
  const navigate = useNavigate();
  const pushToast = useAppStore((s) => s.pushToast);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [candidateName, setCandidateName] = useState('');
  const [examTitle, setExamTitle] = useState('SQL Professional Certificate');
  const [expiresAtMs, setExpiresAtMs] = useState<number>(0);
  const [remainingSec, setRemainingSec] = useState<number>(3600);
  const [questions, setQuestions] = useState<ExamQuestionClient[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [sqlPreview, setSqlPreview] = useState<SqlQueryResult | null>(null);
  const [tablePreviewData, setTablePreviewData] = useState<{
    name: string;
    columns: string[];
    rows: (string | number | null)[][];
  } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submittedOnceRef = useRef(false);
  const sqlDebounceRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchExamAttempt(attemptId);
        if (!active) return;
        if (data.redirectToResults) {
          navigate(`/certification/results/${attemptId}`, { replace: true });
          return;
        }
        setCandidateName(data.candidateName ?? '');
        setExamTitle(data.examTitle ?? 'SQL Professional Certificate');
        const exp = new Date(data.expiresAt ?? Date.now()).getTime();
        setExpiresAtMs(exp);
        setRemainingSec(Math.max(0, Math.floor((exp - Date.now()) / 1000)));
        setQuestions(data.questions ?? []);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load exam.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [attemptId, navigate]);

  const currentQuestion = questions[currentIdx];

  // Load contextual ecommerce table preview when question specifies tablePreview
  useEffect(() => {
    setSqlPreview(null);
    const tbl = currentQuestion?.tablePreview;
    if (!tbl) {
      setTablePreviewData(null);
      return;
    }
    let active = true;
    getTableRows(tbl).then((d) => {
      if (active) setTablePreviewData({ name: tbl, columns: d.columns, rows: d.rows });
    });
    return () => {
      active = false;
    };
  }, [currentQuestion?.id, currentQuestion?.tablePreview]);

  const doSubmit = useCallback(
    async (isAuto = false) => {
      if (submittedOnceRef.current) return;
      submittedOnceRef.current = true;
      setSubmitting(true);
      setConfirmOpen(false);
      try {
        await submitExamAttempt(attemptId);
        pushToast(
          isAuto ? t('exam.autoSubmittedToast') : t('exam.submittedToast'),
          'ok',
        );
        navigate(`/certification/results/${attemptId}`, { replace: true });
      } catch (err) {
        submittedOnceRef.current = false;
        setSubmitting(false);
        pushToast(err instanceof Error ? err.message : 'Submission failed.', 'warn');
      }
    },
    [attemptId, navigate, pushToast],
  );

  // Countdown timer + automatic submission at 00:00
  useEffect(() => {
    if (!expiresAtMs || loading) return;
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000));
      setRemainingSec(left);
      if (left === 0 && !submittedOnceRef.current) {
        window.clearInterval(id);
        doSubmit(true);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [expiresAtMs, loading, doSubmit]);

  const persistAnswer = async (
    questionId: string,
    patch: { selectedOptionIndex?: number | null; submittedSql?: string; flagged?: boolean },
  ) => {
    setSaveState('saving');
    try {
      await saveExamAnswer(attemptId, { questionId, ...patch });
      setSaveState('saved');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Auto-save error', 'warn');
      setSaveState('idle');
    }
  };

  const selectOption = (optIdx: number) => {
    if (!currentQuestion) return;
    setQuestions((qs) =>
      qs.map((q) => (q.id === currentQuestion.id ? { ...q, selectedOptionIndex: optIdx } : q)),
    );
    persistAnswer(currentQuestion.id, { selectedOptionIndex: optIdx });
  };

  const changeSql = (val: string) => {
    if (!currentQuestion) return;
    setQuestions((qs) =>
      qs.map((q) => (q.id === currentQuestion.id ? { ...q, submittedSql: val } : q)),
    );
    if (sqlDebounceRef.current) window.clearTimeout(sqlDebounceRef.current);
    sqlDebounceRef.current = window.setTimeout(() => {
      persistAnswer(currentQuestion.id, { submittedSql: val });
    }, 450);
  };

  const toggleFlag = () => {
    if (!currentQuestion) return;
    const next = !currentQuestion.flagged;
    setQuestions((qs) =>
      qs.map((q) => (q.id === currentQuestion.id ? { ...q, flagged: next } : q)),
    );
    persistAnswer(currentQuestion.id, { flagged: next });
  };

  const runPreview = async () => {
    if (!currentQuestion) return;
    const res = await runExamSqlPreview(attemptId, currentQuestion.submittedSql);
    setSqlPreview(res);
  };

  const isAnswered = (q: ExamQuestionClient) =>
    q.questionType === 'practical'
      ? q.submittedSql.trim().length > 0
      : q.selectedOptionIndex !== null;

  const answeredCount = questions.filter(isAnswered).length;
  const flaggedCount = questions.filter((q) => q.flagged).length;
  const unansweredCount = questions.length - answeredCount;
  const pct = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0;

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', color: 'var(--muted)' }}>
        Loading examination…
      </div>
    );
  }

  if (error || !currentQuestion) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div className="sq-card" style={{ padding: 24, maxWidth: 480, textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 8px' }}>Unable to open examination</h2>
          <p style={{ color: 'var(--warn)', margin: '0 0 16px' }}>{error ?? 'No questions loaded.'}</p>
          <button type="button" className="sq-btn sq-btn--primary" onClick={() => navigate('/certification')}>
            Back to Certification
          </button>
        </div>
      </div>
    );
  }

  const timerTone = remainingSec < 180 ? 'var(--warn)' : remainingSec < 600 ? 'var(--c-ink)' : 'var(--ink)';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
      {/* TOP PANEL */}
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '10px 18px',
          background: 'var(--surface)',
          borderBottom: '1px solid var(--line)',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--accent-2)' }}>
            {examTitle}
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--ink)' }}>
            {t('exam.candidatePrefix')} {candidateName}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <LanguageMenu />
          <div style={{ minWidth: 140 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, color: 'var(--muted)', marginBottom: 4 }}>
              <span>{t('exam.completed')}</span>
              <span style={{ fontFamily: 'var(--mono)' }}>{answeredCount}/{questions.length} ({pct}%)</span>
            </div>
            <div style={{ height: 6, borderRadius: 99, background: 'var(--surface-3)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${pct}%`, background: 'var(--ok)', transition: 'width 0.25s ease' }} />
            </div>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 10,
              border: `1.5px solid ${remainingSec < 180 ? 'var(--warn)' : 'var(--line-2)'}`,
              background: remainingSec < 180 ? 'var(--warn-soft)' : 'var(--surface-2)',
              fontFamily: 'var(--mono)',
              fontSize: 16,
              fontWeight: 700,
              color: timerTone,
            }}
          >
            <Clock size={15} />
            {formatTimer(remainingSec)}
          </div>
        </div>
      </header>

      {/* BODY: LEFT QUESTION NAVIGATOR + MAIN QUESTION PANEL */}
      <div
        className="sq-exam-layout"
        style={{
          flex: 1,
          maxWidth: 1360,
          width: '100%',
          margin: '0 auto',
          padding: 16,
          display: 'grid',
          gridTemplateColumns: '264px minmax(0, 1fr)',
          gap: 16,
          alignItems: 'start',
        }}
      >
        {/* LEFT PANEL */}
        <aside className="sq-card" style={{ padding: 14, position: 'sticky', top: 76 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 10 }}>
            {t('exam.navigator')}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
            {questions.map((q, idx) => {
              const current = idx === currentIdx;
              const answered = isAnswered(q);
              const flagged = q.flagged;
              let bg = 'var(--surface-2)';
              let border = 'var(--line-2)';
              let color = 'var(--ink-2)';
              if (answered) {
                bg = 'var(--ok-soft)';
                border = 'var(--ok)';
                color = 'var(--ok)';
              }
              if (flagged) {
                bg = 'var(--c-soft)';
                border = 'var(--c)';
                color = 'var(--c-ink)';
              }
              if (current) {
                bg = 'var(--ink)';
                border = 'var(--ink)';
                color = 'var(--bg)';
              }
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`Question ${idx + 1}${flagged ? ' (flagged)' : ''}${answered ? ' (answered)' : ''}`}
                  style={{
                    height: 34,
                    borderRadius: 8,
                    border: `1.5px solid ${border}`,
                    background: bg,
                    color,
                    fontFamily: 'var(--mono)',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 14, fontSize: 11, color: 'var(--ink-2)' }}>
            <LegendDot color="var(--ok)" label={t('exam.answered', { count: answeredCount })} />
            <LegendDot color="var(--line-2)" label={t('exam.unanswered', { count: unansweredCount })} />
            <LegendDot color="var(--c)" label={t('exam.flagged', { count: flaggedCount })} />
            <LegendDot color="var(--ink)" label={t('exam.current')} />
          </div>
          <div style={{ marginTop: 10, fontSize: 11, color: 'var(--muted)' }}>
            {saveState === 'saving' ? t('exam.saving') : saveState === 'saved' ? t('exam.saved') : t('exam.autoSave')}
          </div>
        </aside>

        {/* MAIN PANEL */}
        <main className="sq-card" style={{ padding: '22px 24px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="sq-cp-num">Q{currentIdx + 1}</span>
              <span className="sq-tag">{t(`topics.${currentQuestion.topic}`, { defaultValue: currentQuestion.topic })}</span>
              <span className={`sq-tag ${currentQuestion.questionType === 'practical' ? 'sq-tag--query' : ''}`}>
                {currentQuestion.questionType === 'practical' ? t('exam.practicalTag') : currentQuestion.questionType.toUpperCase()}
              </span>
            </div>
            <span className="sq-count-badge">
              {currentQuestion.marks} {currentQuestion.marks === 1 ? t('exam.mark') : t('exam.marks')}
            </span>
          </div>

          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, lineHeight: 1.45, color: 'var(--ink)' }}>
            {t(`questions.${currentQuestion.id}.prompt`, { defaultValue: currentQuestion.prompt })}
          </h2>

          {currentQuestion.sqlSnippet && (
            <pre
              style={{
                margin: 0,
                padding: '12px 14px',
                borderRadius: 11,
                background: 'var(--code-bg)',
                color: 'var(--code-ink)',
                fontFamily: 'var(--mono)',
                fontSize: 12.8,
                lineHeight: '22px',
                overflowX: 'auto',
              }}
            >
              {tokenizeSql(currentQuestion.sqlSnippet).map((toks, i) => (
                <div key={i}>
                  {toks.map((tok, j) => (
                    <span key={j} className={tok.type === 'plain' ? undefined : `t-${tok.type}`}>
                      {tok.value}
                    </span>
                  ))}
                </div>
              ))}
            </pre>
          )}

          {tablePreviewData && (
            <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 6 }}>
              {t('exam.tablePreview', { table: tablePreviewData.name })}
            </div>
              <div style={{ overflowX: 'auto' }}>
                <TableSlab
                  tableName={tablePreviewData.name}
                  columns={tablePreviewData.columns}
                  rows={tablePreviewData.rows}
                  compact
                  exactColumnNames
                />
              </div>
            </div>
          )}

          {/* MCQ Options */}
          {currentQuestion.questionType !== 'practical' && currentQuestion.options && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {currentQuestion.options.map((opt, idx) => {
                const origIdx = currentQuestion.optionIndices?.[idx] ?? idx;
                const localizedOptions = t(`questions.${currentQuestion.id}.options`, {
                  returnObjects: true,
                  defaultValue: [],
                });
                const displayText =
                  Array.isArray(localizedOptions) && typeof localizedOptions[origIdx] === 'string'
                    ? (localizedOptions[origIdx] as string)
                    : opt;
                const selected = currentQuestion.selectedOptionIndex === idx;
                const letter = String.fromCharCode(65 + idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectOption(idx)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 14px',
                      borderRadius: 11,
                      border: `1.5px solid ${selected ? 'var(--accent)' : 'var(--line-2)'}`,
                      background: selected ? 'var(--accent-soft)' : 'var(--surface-2)',
                      color: 'var(--ink)',
                      fontSize: 14,
                      fontWeight: selected ? 600 : 500,
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 26,
                        height: 26,
                        borderRadius: 7,
                        background: selected ? 'var(--accent)' : 'var(--surface-3)',
                        color: selected ? '#fff' : 'var(--ink-2)',
                        fontFamily: 'var(--mono)',
                        fontSize: 12,
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {letter}
                    </span>
                    <span style={{ lineHeight: 1.45 }}>{displayText}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Practical SQL Editor */}
          {currentQuestion.questionType === 'practical' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                {t('exam.practicalHint')}
              </div>
              <SqlPlaygroundEditor
                value={currentQuestion.submittedSql}
                onChange={changeSql}
                onRun={runPreview}
                height={180}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="sq-btn sq-btn--sm sq-btn--primary" onClick={runPreview}>
                  <Play size={13} /> {t('exam.runPreview')}
                </button>
              </div>
              {sqlPreview && (
                <div className="sq-card" style={{ borderColor: sqlPreview.error ? 'var(--warn)' : 'var(--line-2)' }}>
                  <div className="sq-card-head">
                    <span>{t('exam.previewOutput')}</span>
                    <span className="sq-count-badge">
                      {sqlPreview.error ? 'error' : `${sqlPreview.rowCount} rows · ${sqlPreview.executionMs} ms`}
                    </span>
                  </div>
                  {sqlPreview.error ? (
                    <div style={{ padding: 12, background: 'var(--warn-soft)', color: 'var(--warn)', fontFamily: 'var(--mono)', fontSize: 12 }}>
                      {sqlPreview.error}
                    </div>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--mono)', fontSize: 12 }}>
                        <thead>
                          <tr style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--line)' }}>
                            {sqlPreview.columns.map((c) => (
                              <th key={c} style={{ textAlign: 'left', padding: '7px 10px', fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase' }}>
                                {c}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sqlPreview.rows.map((r, i) => (
                            <tr key={i} style={{ borderBottom: '1px solid var(--line)' }}>
                              {r.map((v, j) => (
                                <td key={j} style={{ padding: '6px 10px', color: v === null ? 'var(--null)' : 'var(--ink)' }}>
                                  {v === null ? 'NULL' : String(v)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* BOTTOM PANEL */}
      <footer
        style={{
          position: 'sticky',
          bottom: 0,
          zIndex: 30,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '10px 18px',
          background: 'var(--surface)',
          borderTop: '1px solid var(--line)',
        }}
      >
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="sq-btn sq-btn--sm"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft size={14} /> {t('exam.previous')}
          </button>
          <button
            type="button"
            className={`sq-btn sq-btn--sm ${currentQuestion.flagged ? 'is-active' : ''}`}
            style={{
              background: currentQuestion.flagged ? 'var(--c-soft)' : undefined,
              borderColor: currentQuestion.flagged ? 'var(--c)' : undefined,
              color: currentQuestion.flagged ? 'var(--c-ink)' : undefined,
            }}
            onClick={toggleFlag}
          >
            <Flag size={13} /> {currentQuestion.flagged ? t('exam.flaggedBtn') : t('exam.markReview')}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="sq-btn sq-btn--sm"
            disabled={currentIdx === questions.length - 1}
            onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
          >
            {t('exam.next')} <ArrowRight size={14} />
          </button>
          <button
            type="button"
            className="sq-btn sq-btn--sm sq-btn--primary"
            disabled={submitting}
            onClick={() => setConfirmOpen(true)}
          >
            <Send size={13} /> {t('exam.submitExam')}
          </button>
        </div>
      </footer>

      {/* Submission Confirmation Modal */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 90,
            background: 'rgba(20, 19, 17, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div className="sq-card" style={{ maxWidth: 440, width: '100%', padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--c-ink)', fontWeight: 700, marginBottom: 8 }}>
              <AlertTriangle size={18} /> {t('exam.submitModalTitle')}
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 13.5, color: 'var(--ink-2)' }}>
              {t('exam.submitModalBody', { count: questions.length })}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 16, textAlign: 'center' }}>
              <StatMini label={t('exam.answered', { count: answeredCount })} value={answeredCount} color="var(--ok)" />
              <StatMini label={t('exam.unanswered', { count: unansweredCount })} value={unansweredCount} color="var(--warn)" />
              <StatMini label={t('exam.flagged', { count: flaggedCount })} value={flaggedCount} color="var(--c-ink)" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="sq-btn sq-btn--sm" onClick={() => setConfirmOpen(false)}>
                {t('exam.keepWorking')}
              </button>
              <button
                type="button"
                className="sq-btn sq-btn--sm sq-btn--primary"
                disabled={submitting}
                onClick={() => doSubmit(false)}
              >
                {submitting ? t('exam.grading') : t('exam.confirmSubmit')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
      <span style={{ width: 9, height: 9, borderRadius: 3, background: color, flexShrink: 0 }} />
      <span>{label}</span>
    </span>
  );
}

function StatMini({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ padding: '8px 6px', borderRadius: 9, background: 'var(--surface-2)', border: '1px solid var(--line)' }}>
      <div style={{ fontFamily: 'var(--mono)', fontSize: 20, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 10.5, color: 'var(--muted)', fontWeight: 600 }}>{label}</div>
    </div>
  );
}
