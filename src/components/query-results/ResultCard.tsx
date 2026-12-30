import { useTranslation } from 'react-i18next';
import { isResultRowRelated, type ProvenanceToken } from '@/engine/visualization/provenance';
import type { LessonStep, SqlQueryResult } from '@/types';

interface ResultCardProps {
  step: LessonStep;
  result: SqlQueryResult | null;
  hover: ProvenanceToken | null;
  onHoverRow: (token: ProvenanceToken | null) => void;
}

export function ResultCard({ step, result, hover, onHoverRow }: ResultCardProps) {
  const { t } = useTranslation('common');

  const hasTable =
    result && !result.error && result.columns.length > 0 && result.rows.length > 0;
  const cols = hasTable ? result.columns : [];
  const gridTemplateColumns = cols
    .map((col) => {
      if (col === 'id' || col === 'rn' || col === 'depth') return '40px';
      if (col === 'order_date') return '88px';
      if (col === 'email') return '132px';
      if (col === 'name' || col === 'category' || col === 'city' || col === 'status') return 'minmax(74px, 1fr)';
      return `minmax(${Math.max(66, Math.min(112, col.length * 7.8 + 14))}px, 1fr)`;
    })
    .join(' ');

  return (
    <section className="sq-card" aria-label={t('stepCard.resultSet')}>
      <div className="sq-card-head">
        <span>{t('stepCard.resultSet')}</span>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {result && !result.error && (
            <span style={{ fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--muted)' }}>
              {result.executionMs} ms
            </span>
          )}
          <span className="sq-count-badge">
            {result && !result.error
              ? `${result.rowCount} ${t('common.rows')}`
              : result?.error
                ? t('common.error')
                : t('stepCard.noQuery')}
          </span>
        </div>
      </div>

      <div style={{ padding: '10px 12px', maxHeight: 215, overflowY: 'auto', scrollbarWidth: 'thin' }}>
        {!result ? (
          <div style={{ fontSize: 12.5, color: 'var(--muted)', padding: '10px 2px' }}>
            {step.resultEmptyNote ?? t('stepCard.noQueryStep')}
          </div>
        ) : result.error ? (
          <div
            style={{
              padding: '8px 10px',
              borderRadius: 8,
              background: 'var(--warn-soft)',
              color: 'var(--warn)',
              fontFamily: 'var(--mono)',
              fontSize: 11.5,
            }}
          >
            {result.error}
          </div>
        ) : result.rows.length === 0 ? (
          <div style={{ fontSize: 12.5, color: 'var(--muted)', padding: '8px 2px' }}>
            {t('stepCard.zeroRowsClean')}
          </div>
        ) : (
          <div style={{ overflowX: 'auto', scrollbarWidth: 'thin' }}>
            <div style={{ minWidth: 'max-content', paddingRight: 10 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns,
                gap: 6,
                padding: '0 8px 6px',
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                color: 'var(--muted)',
              }}
            >
              {cols.map((col) => (
                <span key={col} style={{ whiteSpace: 'nowrap' }}>
                  {col}
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {result.rows.map((row, rIdx) => {
                const isRel = isResultRowRelated(hover, rIdx, row, result.columns, step);
                return (
                  <div
                    key={`${step.id}-${rIdx}`}
                    className={`sq-rr ${isRel ? 'is-rel' : ''}`}
                    style={{ gridTemplateColumns }}
                    onMouseEnter={() =>
                      onHoverRow({
                        source: 'result',
                        keyValue: row[0] ?? rIdx,
                        resultIndex: rIdx,
                      })
                    }
                    onMouseLeave={() => onHoverRow(null)}
                  >
                    {row.map((val, cIdx) => (
                      <span
                        key={cIdx}
                        style={{
                          whiteSpace: 'nowrap',
                          color: val === null ? 'var(--null)' : 'inherit',
                          fontStyle: val === null ? 'italic' : 'normal',
                        }}
                      >
                        {val === null ? 'NULL' : String(val)}
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
