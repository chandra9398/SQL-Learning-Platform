import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Eye, HelpCircle, Play } from 'lucide-react';
import { AppHeader } from '@/components/layout/AppHeader';
import { SqlPlaygroundEditor } from '@/components/sql-editor/SqlPlaygroundEditor';
import { SQL_CHALLENGES } from '@/data/challenges';
import { runChallengeQuery } from '@/engine/sql/sqliteEngine';
import { compareQueryResults } from '@/engine/sql/validator';
import { useAppStore } from '@/store/useAppStore';
import type { SqlQueryResult } from '@/types';

export function ChallengesPage() {
  const { t } = useTranslation('common');
  const solved = useAppStore((s) => s.solvedChallenges);
  const markSolved = useAppStore((s) => s.markChallengeSolved);
  const pushToast = useAppStore((s) => s.pushToast);

  const [activeId, setActiveId] = useState(SQL_CHALLENGES[0].id);
  const challenge = SQL_CHALLENGES.find((c) => c.id === activeId) ?? SQL_CHALLENGES[0];

  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ passed: boolean; message: string } | null>(null);
  const [actualResult, setActualResult] = useState<SqlQueryResult | null>(null);

  const sql = drafts[challenge.id] ?? challenge.starterSql;

  const selectChallenge = (id: string) => {
    setActiveId(id);
    setShowHint(false);
    setFeedback(null);
    setActualResult(null);
  };

  const checkAnswer = async () => {
    const [actual, expected] = await Promise.all([
      runChallengeQuery(sql),
      runChallengeQuery(challenge.expectedSql),
    ]);
    setActualResult(actual);
    const outcome = compareQueryResults(actual, expected, challenge.orderSensitive);
    setFeedback(outcome);
    if (outcome.passed) {
      markSolved(challenge.id);
      pushToast(t('challenges.solvedToast', { title: challenge.title }), 'ok');
    }
  };

  const solvedCount = SQL_CHALLENGES.filter((c) => solved[c.id]).length;

  return (
    <div className="app-shell--page">
      <AppHeader />

      <div className="sq-challenges-grid" style={{ maxWidth: 1280, width: '100%', margin: '6px auto 0' }}>
        <aside className="sq-card" style={{ padding: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{t('challenges.title')}</h1>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <a href="#challenge-editor" className="sq-btn sq-btn--sm sq-mobile-jump" style={{ height: 26, fontSize: 11, textDecoration: 'none' }}>
                {t('challenges.editorJump')} ↓
              </a>
              <span className="sq-count-badge">
                {solvedCount}/{SQL_CHALLENGES.length}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {SQL_CHALLENGES.map((c) => {
              const active = c.id === challenge.id;
              const isSolved = Boolean(solved[c.id]);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectChallenge(c.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '9px 11px',
                    borderRadius: 10,
                    border: `1.5px solid ${active ? 'var(--accent)' : 'var(--line)'}`,
                    background: active ? 'var(--accent-soft)' : 'var(--surface-2)',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>
                    {isSolved && <CheckCircle2 size={14} style={{ color: 'var(--ok)', flexShrink: 0 }} />}
                    {c.title}
                  </span>
                  <span className="sq-tag" style={{ background: c.difficulty === 'Hard' ? 'var(--warn-soft)' : c.difficulty === 'Medium' ? 'var(--c-soft)' : 'var(--ok-soft)', color: c.difficulty === 'Hard' ? 'var(--warn)' : c.difficulty === 'Medium' ? 'var(--c-ink)' : 'var(--ok)' }}>
                    {c.difficulty}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <main id="challenge-editor" style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <section className="sq-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 6 }}>
              <span className="sq-step-no">Chapter {challenge.chapterId} · {challenge.difficulty}</span>
              {solved[challenge.id] && <span className="sq-tag sq-tag--result">SOLVED</span>}
            </div>
            <h2 style={{ margin: '0 0 8px', fontSize: 21, fontWeight: 700, letterSpacing: '-0.025em' }}>
              {challenge.title}
            </h2>
            <p style={{ margin: '0 0 14px', fontSize: 14, color: 'var(--ink-2)' }}>
              {challenge.prompt}
            </p>

            <SqlPlaygroundEditor
              value={sql}
              onChange={(val) => setDrafts((d) => ({ ...d, [challenge.id]: val }))}
              onRun={checkAnswer}
              height={190}
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              <button type="button" className="sq-btn sq-btn--primary sq-btn--sm" onClick={checkAnswer}>
                <Play size={13} /> {t('challenges.runCheck')}
              </button>
              <button type="button" className="sq-btn sq-btn--sm" onClick={() => setShowHint((h) => !h)}>
                <HelpCircle size={13} /> {showHint ? t('challenges.hideHint') : t('challenges.showHint')}
              </button>
              <button
                type="button"
                className="sq-btn sq-btn--sm"
                onClick={() => setDrafts((d) => ({ ...d, [challenge.id]: challenge.solutionSql }))}
              >
                <Eye size={13} /> {t('challenges.revealSolution')}
              </button>
            </div>

            {showHint && (
              <div style={{ marginTop: 10, padding: '9px 12px', borderRadius: 9, background: 'var(--c-soft)', color: 'var(--c-ink)', fontSize: 13 }}>
                Hint: {challenge.hint}
              </div>
            )}

            {feedback && (
              <div
                style={{
                  marginTop: 10,
                  padding: '10px 12px',
                  borderRadius: 9,
                  background: feedback.passed ? 'var(--ok-soft)' : 'var(--warn-soft)',
                  color: feedback.passed ? 'var(--ok)' : 'var(--warn)',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {feedback.message}
              </div>
            )}
          </section>

          {actualResult && !actualResult.error && actualResult.columns.length > 0 && (
            <section className="sq-card" style={{ overflow: 'hidden' }}>
              <div className="sq-card-head">
                <span>Your Output</span>
                <span className="sq-count-badge">{actualResult.rowCount} rows</span>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--mono)', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--line)' }}>
                      {actualResult.columns.map((col) => (
                        <th key={col} style={{ textAlign: 'left', padding: '8px 12px', fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)' }}>
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {actualResult.rows.map((r, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--line)' }}>
                        {r.map((v, j) => (
                          <td key={j} style={{ padding: '7px 12px', color: v === null ? 'var(--null)' : 'var(--ink)' }}>
                            {v === null ? 'NULL' : String(v)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
