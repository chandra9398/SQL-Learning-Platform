import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FileCheck2,
  History,
  ListChecks,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { AppHeader } from '@/components/layout/AppHeader';
import { fetchCertificationStatus, syncCompletedLessons } from '@/api/certificationApi';
import { LESSON_BY_SLUG } from '@/data/lessons';
import { useAppStore } from '@/store/useAppStore';
import type { CertificationStatus } from '@/types/certification';

export function CertificationDashboardPage() {
  const { t } = useTranslation(['exams', 'lessons', 'common']);
  const navigate = useNavigate();
  const completedLessons = useAppStore((s) => s.completedLessons);
  const completedSlugs = Object.entries(completedLessons)
    .filter(([, done]) => done)
    .map(([slug]) => slug);

  const [status, setStatus] = useState<CertificationStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await syncCompletedLessons(completedSlugs);
        const s = await fetchCertificationStatus();
        if (active) setStatus(s);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to reach certification server.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedSlugs.join(',')]);

  return (
    <div className="app-shell--page">
      <AppHeader />

      <div style={{ maxWidth: 1120, width: '100%', margin: '8px auto 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {loading && (
          <div className="sq-card" style={{ padding: 28, textAlign: 'center', color: 'var(--muted)' }}>
            Loading certification status…
          </div>
        )}

        {error && (
          <div className="sq-card" style={{ padding: 20, borderColor: 'var(--warn)', background: 'var(--warn-soft)', color: 'var(--warn)' }}>
            <strong>{t('exams:dashboard.apiError')}</strong> {error}
          </div>
        )}

        {status && (
          <>
            {/* Hero Banner */}
            <section
              className="sq-card"
              style={{
                padding: '24px 26px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 18,
                border: `1.5px solid ${status.eligible ? 'var(--ok)' : 'var(--line-2)'}`,
              }}
            >
              <div style={{ maxWidth: 680 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span className={`sq-tag ${status.eligible ? 'sq-tag--result' : ''}`}>
                    {status.eligible ? t('exams:dashboard.unlockedBadge') : t('exams:dashboard.lockedBadge')}
                  </span>
                  <span className="sq-tag sq-tag--pattern">{t('exams:dashboard.independentBadge')}</span>
                </div>
                <h1 style={{ margin: '0 0 6px', fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em' }}>
                  {status.certificationTitle}
                </h1>
                <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-2)', lineHeight: 1.6 }}>
                  {t('exams:dashboard.subtitle')}
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 230 }}>
                {status.activeAttemptId ? (
                  <button
                    type="button"
                    className="sq-btn sq-btn--primary"
                    onClick={() => navigate(`/certification/exam/${status.activeAttemptId}`)}
                  >
                    {t('exams:dashboard.resumeExam')} <ArrowRight size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="sq-btn sq-btn--primary"
                    disabled={!status.eligible}
                    onClick={() => navigate('/certification/register')}
                  >
                    {status.eligible ? <Award size={16} /> : <Lock size={15} />}
                    <span>{t('exams:dashboard.startExam')}</span>
                  </button>
                )}

                <div style={{ display: 'flex', gap: 8 }}>
                  <Link
                    to="/certification/history"
                    className="sq-btn sq-btn--sm"
                    style={{ flex: 1, textDecoration: 'none' }}
                  >
                    <History size={13} /> {t('exams:dashboard.history', { count: status.attemptsCount })}
                  </Link>
                  {status.latestCertificate && (
                    <Link
                      to={`/certification/certificate/${status.latestCertificate.id}`}
                      className="sq-btn sq-btn--sm"
                      style={{ flex: 1, textDecoration: 'none', color: 'var(--ok)', borderColor: 'var(--ok)' }}
                    >
                      <FileCheck2 size={13} /> {t('exams:dashboard.certificate')}
                    </Link>
                  )}
                </div>
              </div>
            </section>

            {/* Key Exam Metrics */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
              <MetricCard
                icon={<CheckCircle2 size={16} style={{ color: status.eligible ? 'var(--ok)' : 'var(--accent)' }} />}
                label={t('exams:dashboard.completionLabel')}
                value={`${status.completionPercentage}%`}
                sub={t('exams:dashboard.lessonsProgress', { done: status.completedLessonsCount, total: status.totalRequiredLessons })}
              />
              <MetricCard
                icon={<Clock size={16} style={{ color: 'var(--b)' }} />}
                label={t('exams:dashboard.durationLabel')}
                value={t('exams:dashboard.durationValue', { min: status.examConfig.durationMinutes })}
                sub={t('exams:dashboard.durationSub')}
              />
              <MetricCard
                icon={<ListChecks size={16} style={{ color: 'var(--c-ink)' }} />}
                label={t('exams:dashboard.totalQuestionsLabel')}
                value={`${status.examConfig.totalQuestions}`}
                sub={t('exams:dashboard.totalQuestionsSub', { mcq: status.examConfig.mcqCount, practical: status.examConfig.practicalCount })}
              />
              <MetricCard
                icon={<ShieldCheck size={16} style={{ color: 'var(--ok)' }} />}
                label={t('exams:dashboard.passingLabel')}
                value={`${status.examConfig.passingPercentage}%`}
                sub={t('exams:dashboard.passingSub', { max: status.examConfig.maxMarks })}
              />
            </div>

            {/* Topics Covered */}
            <section className="sq-card" style={{ padding: 20 }}>
              <h2 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700 }}>
                {t('exams:dashboard.topicsHeading')}
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
                {status.examConfig.topics.map((topic, idx) => (
                  <div
                    key={topic}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid var(--line)',
                      background: 'var(--surface-2)',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    <span className="sq-cp-num" style={{ minWidth: 22, height: 20, fontSize: 10 }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{t(`exams:topics.${topic}`, { defaultValue: topic })}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Remaining Lessons (when locked) */}
            {!status.eligible && status.remainingLessonSlugs.length > 0 && (
              <section className="sq-card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                    {t('exams:dashboard.remainingHeading', { count: status.remainingLessonSlugs.length })}
                  </h2>
                  <span className="sq-count-badge">{t('exams:dashboard.donePct', { pct: status.completionPercentage })}</span>
                </div>
                <div style={{ height: 8, borderRadius: 99, background: 'var(--surface-3)', overflow: 'hidden', marginBottom: 12 }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${status.completionPercentage}%`,
                      background: 'var(--accent)',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {status.remainingLessonSlugs.map((slug) => {
                    const lesson = LESSON_BY_SLUG[slug];
                    return (
                      <Link
                        key={slug}
                        to={`/lessons/${slug}/1`}
                        className="sq-step-pill"
                        style={{ textDecoration: 'none' }}
                      >
                        <ArrowRight size={11} />
                        {t(`lessons:lessons.${slug}.title`, { defaultValue: lesson?.title ?? slug })}
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            <div
              style={{
                padding: '12px 16px',
                borderRadius: 11,
                border: '1px solid var(--line)',
                background: 'var(--surface-2)',
                fontSize: 12,
                color: 'var(--muted)',
                lineHeight: 1.5,
              }}
            >
              <strong>{t('exams:dashboard.disclaimerTitle')}</strong>{' '}
              {t('exams:dashboard.disclaimerBody', { title: status.certificationTitle, issuer: status.issuerName })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="sq-card" style={{ padding: '14px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        {icon}
        {label}
      </div>
      <div style={{ fontFamily: 'var(--mono)', fontSize: 26, fontWeight: 700, margin: '6px 0 2px', color: 'var(--ink)' }}>
        {value}
      </div>
      <div style={{ fontSize: 12, color: 'var(--ink-2)' }}>{sub}</div>
    </div>
  );
}
