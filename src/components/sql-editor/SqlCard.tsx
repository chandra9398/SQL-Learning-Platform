import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Play } from 'lucide-react';
import { tokenizeSql } from '@/engine/sql/highlighter';
import { useAppStore } from '@/store/useAppStore';
import type { LessonStep } from '@/types';

interface SqlCardProps {
  step: LessonStep;
}

const LINE_HEIGHT = 22;

export function SqlCard({ step }: SqlCardProps) {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const showOrder = useAppStore((s) => s.settings.showExecutionOrder);
  const setPendingPlaygroundSql = useAppStore((s) => s.setPendingPlaygroundSql);

  const lines = tokenizeSql(step.sql);
  const hlRange = step.highlightLines;
  const bandTop = hlRange ? 10 + (hlRange[0] - 1) * LINE_HEIGHT : 0;
  const bandHeight = hlRange ? (hlRange[1] - hlRange[0] + 1) * LINE_HEIGHT : 0;

  return (
    <section className="sq-card sq-sql-card" aria-label="SQL query">
      <div className="sq-card-head">
        <span>SQL</span>
        <button
          type="button"
          className="sq-btn sq-btn--sm"
          style={{ height: 26, fontSize: 11.5, padding: '0 8px' }}
          onClick={() => {
            setPendingPlaygroundSql(step.sql);
            navigate('/practice');
          }}
        >
          <Play size={11} />
          {t('stepCard.openInSqlLab')}
        </button>
      </div>

      <div className="sq-code">
        <div
          className="sq-hl-band"
          style={{
            top: bandTop,
            height: bandHeight,
            opacity: hlRange ? 1 : 0,
          }}
        />
        {lines.map((tokens, i) => {
          const lineNo = i + 1;
          const isOn = Boolean(hlRange && lineNo >= hlRange[0] && lineNo <= hlRange[1]);
          return (
            <div key={lineNo} className={`sq-code-ln ${isOn ? 'is-on' : ''}`}>
              <span className="sq-code-no">{lineNo}</span>
              <span>
                {tokens.length === 0 ? (
                  ' '
                ) : (
                  tokens.map((tok, j) => (
                    <span
                      key={j}
                      className={tok.type === 'plain' ? undefined : `t-${tok.type}`}
                    >
                      {tok.value}
                    </span>
                  ))
                )}
              </span>
            </div>
          );
        })}
      </div>

      {showOrder && step.clauses && step.clauses.length > 0 && (
        <div className="sq-order-bar">
          <span style={{ fontWeight: 600, marginRight: 2 }}>{t('stepCard.runsAs')}</span>
          {step.clauses.map((clause, idx) => (
            <span key={`${clause}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span
                className={`sq-clause-pill ${step.activeClause === clause ? 'is-hot' : ''}`}
              >
                {clause}
              </span>
              {idx < step.clauses!.length - 1 && (
                <ArrowRight size={10} style={{ color: 'var(--faint)' }} />
              )}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
