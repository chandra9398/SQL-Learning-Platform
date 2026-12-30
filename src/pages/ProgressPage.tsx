import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Award, CheckCircle2, RotateCcw } from 'lucide-react';
import { AppHeader } from '@/components/layout/AppHeader';
import { CHAPTERS } from '@/data/chapters';
import { SQL_CHALLENGES } from '@/data/challenges';
import { ALL_LESSONS, LESSON_BY_SLUG, TOTAL_STEPS } from '@/data/lessons';
import { useAppStore } from '@/store/useAppStore';

export function ProgressPage() {
  const { t } = useTranslation(['common', 'lessons']);
  const completedLessons = useAppStore((s) => s.completedLessons);
  const completedSteps = useAppStore((s) => s.completedSteps);
  const solvedChallenges = useAppStore((s) => s.solvedChallenges);
  const resetProgress = useAppStore((s) => s.resetProgress);
  const pushToast = useAppStore((s) => s.pushToast);

  const lessonsDone = Object.values(completedLessons).filter(Boolean).length;
  const stepsDone = Object.values(completedSteps).filter(Boolean).length;
  const challengesDone = Object.values(solvedChallenges).filter(Boolean).length;
  const overallPct = Math.round((lessonsDone / ALL_LESSONS.length) * 100);

  return (
    <div className="app-shell--page">
      <AppHeader />

      <div style={{ maxWidth: 1120, width: '100%', margin: '6px auto 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <section
          className="sq-card"
          style={{
            padding: '20px 22px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: '-0.03em' }}>
              {t('common:progress.title')}
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-2)' }}>
              {t('common:progress.subtitle')}
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Link to="/certification" className="sq-btn sq-btn--primary sq-btn--sm" style={{ textDecoration: 'none' }}>
              <Award size={14} /> {t('common:progress.certificationBtn')}
            </Link>
            <button
              type="button"
              className="sq-btn sq-btn--sm"
              onClick={() => {
                resetProgress();
                pushToast(t('common:progress.resetToast'), 'ok');
              }}
            >
              <RotateCcw size={13} /> {t('common:progress.resetAll')}
            </button>
          </div>
        </section>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <StatBox label={t('common:progress.courseCompletion')} value={`${overallPct}%`} sub={t('common:progress.lessonsOf', { done: lessonsDone, total: ALL_LESSONS.length })} tone="a" />
          <StatBox label={t('common:progress.stepsVisited')} value={`${stepsDone}`} sub={t('common:progress.stepsOf', { total: TOTAL_STEPS })} tone="b" />
          <StatBox label={t('common:progress.challengesSolved')} value={`${challengesDone}`} sub={t('common:progress.challengesOf', { total: SQL_CHALLENGES.length })} tone="c" />
        </div>

        <section className="sq-card" style={{ padding: 18 }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700 }}>{t('common:progress.chapterBreakdown')}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {CHAPTERS.map((ch) => {
              const done = ch.lessonSlugs.filter((s) => completedLessons[s]).length;
              const pct = Math.round((done / ch.lessonSlugs.length) * 100);
              return (
                <div
                  key={ch.id}
                  style={{
                    padding: 13,
                    borderRadius: 11,
                    border: '1px solid var(--line)',
                    background: 'var(--surface-2)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="sq-cp-num">{ch.number}</span>
                      <span style={{ fontSize: 14, fontWeight: 700 }}>
                        {t(`lessons:chapters.${ch.id}.title`, { defaultValue: ch.title })}
                      </span>
                    </div>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700, color: 'var(--ink-2)' }}>
                      {done}/{ch.lessonSlugs.length} ({pct}%)
                    </span>
                  </div>
                  <div style={{ height: 7, borderRadius: 99, background: 'var(--surface-3)', overflow: 'hidden', marginBottom: 9 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: pct === 100 ? 'var(--ok)' : 'var(--accent)', transition: 'width 0.3s ease' }} />
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {ch.lessonSlugs.map((slug) => {
                      const lesson = LESSON_BY_SLUG[slug];
                      const isDone = Boolean(completedLessons[slug]);
                      return (
                        <Link
                          key={slug}
                          to={`/lessons/${slug}/1`}
                          className={`sq-step-pill ${isDone ? 'is-done' : ''}`}
                          style={{ textDecoration: 'none' }}
                        >
                          {isDone ? <CheckCircle2 size={12} /> : <ArrowRight size={11} />}
                          {t(`lessons:lessons.${slug}.title`, { defaultValue: lesson?.title ?? slug })}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function StatBox({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  tone: 'a' | 'b' | 'c';
}) {
  return (
    <div className={`sq-card sq-slab--table tone-${tone}`} style={{ padding: '16px 18px' }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--muted)' }}>
        {label}
      </div>
      <div style={{ fontFamily: 'var(--mono)', fontSize: 30, fontWeight: 700, margin: '4px 0 2px', color: 'var(--ink)' }}>
        {value}
      </div>
      <div style={{ fontSize: 12.5, color: 'var(--ink-2)' }}>{sub}</div>
    </div>
  );
}
