import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Award, CheckCircle2, History, RotateCcw, XCircle } from 'lucide-react';
import { AppHeader } from '@/components/layout/AppHeader';
import { fetchExamResults } from '@/api/certificationApi';
import type { ExamResultsResponse } from '@/types/certification';

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

export function ExamResultPage() {
  const { t } = useTranslation('exams');
  const { attemptId = '' } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<ExamResultsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchExamResults(attemptId)
      .then((res) => active && setData(res))
      .catch((err) => active && setError(err instanceof Error ? err.message : 'Could not load results.'));
    return () => {
      active = false;
    };
  }, [attemptId]);

  const weakTopics = data?.topicReport.filter((t) => t.percentage < 75) ?? [];

  return (
    <div className="app-shell--page">
      <AppHeader />

      <div style={{ maxWidth: 1120, width: '100%', margin: '8px auto 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {error && (
          <div className="sq-card" style={{ padding: 20, color: 'var(--warn)', background: 'var(--warn-soft)' }}>
            {error}
          </div>
        )}

        {!data && !error && (
          <div className="sq-card" style={{ padding: 28, textAlign: 'center', color: 'var(--muted)' }}>
            {t('results.loading')}
          </div>
        )}

        {data && (
          <>
            {/* Pass / Fail Banner */}
            <section
              className="sq-card"
              style={{
                padding: '24px 26px',
                border: `2px solid ${data.passed ? 'var(--ok)' : 'var(--warn)'}`,
                background: data.passed ? 'var(--ok-soft)' : 'var(--warn-soft)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: data.passed ? 'var(--ok)' : 'var(--warn)' }}>
                  {data.passed ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                  {data.passed ? t('results.passBanner') : t('results.failBanner')}
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-2)', marginTop: 6 }}>
                  {t('results.heading')}
                </div>
                <h1 style={{ margin: '2px 0 4px', fontSize: 28, fontWeight: 700, color: 'var(--ink)' }}>
                  {data.percentage}% — {t('results.marksOf', { score: data.scoreMarks, max: data.maxMarks })}
                </h1>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-2)' }}>
                  {t('results.candidateMeta', { name: data.candidateName, time: formatDuration(data.timeConsumedSeconds) })}
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {data.passed && data.certificate ? (
                  <Link
                    to={`/certification/certificate/${data.certificate.id}`}
                    className="sq-btn sq-btn--primary"
                    style={{ textDecoration: 'none', background: 'var(--ok)', borderColor: 'var(--ok)' }}
                  >
                    <Award size={16} /> {t('results.viewCert')}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="sq-btn sq-btn--primary"
                    onClick={() => navigate('/certification/register')}
                  >
                    <RotateCcw size={15} /> {t('results.retake')}
                  </button>
                )}
                <Link to="/certification/history" className="sq-btn" style={{ textDecoration: 'none', background: 'var(--surface)' }}>
                  <History size={15} /> {t('results.history')}
                </Link>
              </div>
            </section>

            {/* Summary KPIs */}
            <div className="sq-kpi-6">
              <MiniStat label={t('results.totalQuestions')} value={String(data.totalQuestions)} />
              <MiniStat label={t('results.correct')} value={String(data.correctCount)} color="var(--ok)" />
              <MiniStat label={t('results.incorrect')} value={String(data.incorrectCount)} color="var(--warn)" />
              <MiniStat label={t('results.unanswered')} value={String(data.unansweredCount)} color="var(--muted)" />
              <MiniStat label={t('results.timeConsumed')} value={formatDuration(data.timeConsumedSeconds)} />
              <MiniStat label={t('results.status')} value={data.passed ? t('results.pass') : t('results.fail')} color={data.passed ? 'var(--ok)' : 'var(--warn)'} />
            </div>

            {/* Topic-wise Performance Chart */}
            <section className="sq-card" style={{ padding: 20 }}>
              <h2 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 700 }}>
                {t('results.topicReport')}
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                {data.topicReport.map((tr) => {
                  const strong = tr.percentage >= 75;
                  return (
                    <div key={tr.topic}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                        <span>{t(`topics.${tr.topic}`, { defaultValue: tr.topic })}</span>
                        <span style={{ fontFamily: 'var(--mono)', color: strong ? 'var(--ok)' : 'var(--warn)' }}>
                          {tr.scoreMarks}/{tr.maxMarks} ({tr.percentage}%)
                        </span>
                      </div>
                      <div style={{ height: 11, borderRadius: 99, background: 'var(--surface-3)', overflow: 'hidden' }}>
                        <div
                          className="anim-bar-grow"
                          style={{
                            height: '100%',
                            width: `${Math.max(2, tr.percentage)}%`,
                            borderRadius: 99,
                            background: strong ? 'var(--ok)' : tr.percentage >= 50 ? 'var(--c)' : 'var(--warn)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {weakTopics.length > 0 && (
                <div style={{ marginTop: 16, padding: 12, borderRadius: 10, background: 'var(--c-soft)', color: 'var(--c-ink)', fontSize: 13 }}>
                  <strong>{t('results.improveLabel')}</strong>{' '}
                  {t('results.improveBody', {
                    topics: weakTopics.map((wt) => t(`topics.${wt.topic}`, { defaultValue: wt.topic })).join(', '),
                  })}
                </div>
              )}
            </section>

            {/* Practical SQL Breakdown */}
            <section className="sq-card" style={{ padding: 20 }}>
              <h2 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 700 }}>
                {t('results.practicalBreakdown')}
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {data.breakdown
                  .filter((b) => b.questionType === 'practical')
                  .map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        border: `1.5px solid ${item.isCorrect ? 'var(--ok)' : 'var(--warn)'}`,
                        background: 'var(--surface-2)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, fontSize: 13.5 }}>
                          Q{item.number} · {t(`topics.${item.topic}`, { defaultValue: item.topic })} ({t('exam.practicalTag')})
                        </span>
                        <span className={`sq-tag ${item.isCorrect ? 'sq-tag--result' : 'sq-tag--warn'}`}>
                          {item.marksAwarded}/{item.marks} {t('exam.marks')}
                        </span>
                      </div>
                      <p style={{ margin: '0 0 6px', fontSize: 12.5, color: 'var(--ink-2)' }}>
                        {t(`questions.${item.id}.prompt`, { defaultValue: item.prompt })}
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 11.5, fontFamily: 'var(--mono)' }}>
                        <span>{t('results.datasetA')} <strong style={{ color: item.testCaseA?.pass ? 'var(--ok)' : 'var(--warn)' }}>{item.testCaseA?.pass ? 'PASS' : item.testCaseA?.reason ?? '—'}</strong></span>
                        <span>{t('results.datasetB')} <strong style={{ color: item.testCaseB?.pass ? 'var(--ok)' : 'var(--warn)' }}>{item.testCaseB?.pass ? 'PASS' : item.testCaseB?.reason ?? '—'}</strong></span>
                      </div>
                      <div style={{ marginTop: 6, fontSize: 12, color: 'var(--muted)' }}>
                        {t('results.explanation')} {t(`questions.${item.id}.explanation`, { defaultValue: item.explanation })}
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="sq-card" style={{ padding: '12px 14px' }}>
      <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--muted)' }}>
        {label}
      </div>
      <div style={{ fontFamily: 'var(--mono)', fontSize: 22, fontWeight: 700, color: color ?? 'var(--ink)', marginTop: 2 }}>
        {value}
      </div>
    </div>
  );
}
