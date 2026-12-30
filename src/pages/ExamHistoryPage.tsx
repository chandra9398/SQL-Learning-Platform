import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Award, BarChart3, RotateCcw } from 'lucide-react';
import { AppHeader } from '@/components/layout/AppHeader';
import { fetchExamHistory } from '@/api/certificationApi';
import type { ExamHistoryItem } from '@/types/certification';

export function ExamHistoryPage() {
  const { t } = useTranslation('exams');
  const [attempts, setAttempts] = useState<ExamHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchExamHistory()
      .then((res) => active && setAttempts(res.attempts))
      .catch((err) => active && setError(err instanceof Error ? err.message : 'Unable to load history.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app-shell--page">
      <AppHeader />

      <div style={{ maxWidth: 1080, width: '100%', margin: '10px auto 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <Link to="/certification" className="sq-step-pill" style={{ textDecoration: 'none' }}>
            <ArrowLeft size={13} /> {t('form.backDashboard')}
          </Link>
          <Link to="/certification/register" className="sq-btn sq-btn--primary sq-btn--sm" style={{ textDecoration: 'none' }}>
            <RotateCcw size={13} /> {t('history.newRetake')}
          </Link>
        </div>

        <section className="sq-card" style={{ padding: 20 }}>
          <h1 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 700, letterSpacing: '-0.025em' }}>
            {t('history.title')}
          </h1>
          <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--ink-2)' }}>
            {t('history.subtitle')}
          </p>

          {loading && <div style={{ color: 'var(--muted)', padding: '20px 0' }}>Loading attempts…</div>}
          {error && <div style={{ color: 'var(--warn)' }}>{error}</div>}

          {!loading && !error && attempts.length === 0 && (
            <div style={{ padding: '24px 16px', borderRadius: 10, background: 'var(--surface-2)', textAlign: 'center', color: 'var(--muted)', fontSize: 13.5 }}>
              {t('history.empty')}
            </div>
          )}

          {attempts.length > 0 && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--line)', textAlign: 'left' }}>
                    <th style={thStyle}>{t('history.date')}</th>
                    <th style={thStyle}>{t('history.candidate')}</th>
                    <th style={thStyle}>{t('history.score')}</th>
                    <th style={thStyle}>{t('history.status')}</th>
                    <th style={thStyle}>{t('history.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((a) => (
                    <tr key={a.id} style={{ borderBottom: '1px solid var(--line)' }}>
                      <td style={{ ...tdStyle, fontFamily: 'var(--mono)', fontSize: 12 }}>
                        {a.startedAt.slice(0, 10)}
                      </td>
                      <td style={{ ...tdStyle, fontWeight: 600 }}>{a.candidateName}</td>
                      <td style={{ ...tdStyle, fontFamily: 'var(--mono)' }}>
                        {a.scoreMarks !== null ? `${a.scoreMarks}/${a.maxMarks} (${a.percentage}%)` : t('history.inProgress')}
                      </td>
                      <td style={tdStyle}>
                        {a.status === 'in_progress' ? (
                          <span className="sq-tag sq-tag--pattern">{t('history.inProgress')}</span>
                        ) : a.passed ? (
                          <span className="sq-tag sq-tag--result">{t('results.pass')}</span>
                        ) : (
                          <span className="sq-tag sq-tag--warn">{t('results.fail')}</span>
                        )}
                      </td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.status === 'in_progress' ? (
                            <Link to={`/certification/exam/${a.id}`} className="sq-step-pill" style={{ textDecoration: 'none' }}>
                              {t('history.resume')}
                            </Link>
                          ) : (
                            <Link to={`/certification/results/${a.id}`} className="sq-step-pill" style={{ textDecoration: 'none' }}>
                              <BarChart3 size={12} /> {t('history.results')}
                            </Link>
                          )}
                          {a.certificateId && (
                            <Link
                              to={`/certification/certificate/${a.certificateId}`}
                              className="sq-step-pill is-done"
                              style={{ textDecoration: 'none' }}
                            >
                              <Award size={12} /> {t('history.certificate')}
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: '9px 12px',
  fontSize: 10.5,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.07em',
  color: 'var(--muted)',
};

const tdStyle: React.CSSProperties = {
  padding: '10px 12px',
  color: 'var(--ink)',
};
