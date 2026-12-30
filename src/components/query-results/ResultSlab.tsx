import { isResultRowRelated, type ProvenanceToken } from '@/engine/visualization/provenance';
import { QueryPlanViz } from '@/components/database/QueryPlanViz';
import type { LessonStep, SqlQueryResult } from '@/types';

interface ResultSlabProps {
  step: LessonStep;
  result: SqlQueryResult | null;
  hover: ProvenanceToken | null;
  onHoverRow: (token: ProvenanceToken | null) => void;
  registerRowEl?: (key: string, el: HTMLDivElement | null) => void;
}

export function ResultSlab({
  step,
  result,
  hover,
  onHoverRow,
  registerRowEl,
}: ResultSlabProps) {
  if (step.queryPlan && step.queryPlan.length > 0) {
    return (
      <div className="sq-slab sq-slab--result" style={{ minWidth: 310, maxWidth: 360, padding: 12 }}>
        <div className="sq-tb-head" style={{ padding: '0 2px 10px', height: 'auto', marginBottom: 10 }}>
          <span className="sq-tb-name" style={{ fontSize: 13 }}>EXPLAIN QUERY PLAN</span>
          <span className="sq-tb-count">{step.queryPlan.length} step(s)</span>
        </div>
        <QueryPlanViz items={step.queryPlan} />
      </div>
    );
  }

  if (step.transaction) {
    const tx = step.transaction;
    return (
      <div className="sq-slab sq-slab--result" style={{ minWidth: 290, maxWidth: 340, padding: 14 }}>
        <div className="sq-tb-head" style={{ padding: '0 0 10px', height: 'auto', marginBottom: 12 }}>
          <span className="sq-tb-name" style={{ fontSize: 13 }}>Transaction state</span>
          <span
            className="sq-tag"
            style={{
              background:
                tx.phase === 'commit'
                  ? 'var(--ok-soft)'
                  : tx.phase === 'rollback'
                    ? 'var(--c-soft)'
                    : 'var(--accent-soft)',
              color:
                tx.phase === 'commit'
                  ? 'var(--ok)'
                  : tx.phase === 'rollback'
                    ? 'var(--c-ink)'
                    : 'var(--accent-2)',
            }}
          >
            {tx.phase.toUpperCase()}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {[tx.fromAccount, tx.toAccount].map((acct) => (
            <div
              key={acct.name}
              style={{
                padding: 10,
                borderRadius: 10,
                border: '1.5px solid var(--edge)',
                background: 'var(--surface-2)',
              }}
            >
              <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase' }}>
                {acct.name}
              </div>
              <div style={{ fontFamily: 'var(--mono)', fontSize: 22, fontWeight: 700, marginTop: 4 }}>
                ${acct.balance}
              </div>
            </div>
          ))}
        </div>
        <div
          style={{
            marginTop: 10,
            padding: '7px 10px',
            borderRadius: 8,
            background: 'var(--surface-2)',
            fontSize: 11.5,
            fontWeight: 600,
            color: 'var(--ink-2)',
          }}
        >
          {tx.statusText}
        </div>
      </div>
    );
  }

  const hasRows = result && !result.error && result.columns.length > 0 && result.rows.length > 0;
  const maxVisibleCols = 6;
  const cols = hasRows ? result.columns.slice(0, maxVisibleCols) : [];
  const rows = hasRows ? result.rows.slice(0, 12) : [];
  const gridTemplateColumns = cols
    .map((c) => (c === 'id' ? '34px' : 'minmax(50px, 1fr)'))
    .join(' ');

  return (
    <div className="sq-slab sq-slab--result" style={{ minWidth: 300, maxWidth: 420 }}>
      <div className="sq-tb-head">
        <span className="sq-tb-name" style={{ fontSize: 13.5 }}>result</span>
        <span className="sq-tb-count">
          {result && !result.error
            ? `${result.rowCount} ${result.rowCount === 1 ? 'row' : 'rows'}`
            : 'empty'}
        </span>
      </div>

      {!hasRows ? (
        <div
          style={{
            padding: '28px 16px',
            textAlign: 'center',
            fontSize: 12.5,
            color: 'var(--muted)',
          }}
        >
          {result?.error ? (
            <span style={{ color: 'var(--warn)', fontWeight: 600 }}>{result.error}</span>
          ) : result && result.rows.length === 0 && step.executeSql ? (
            <span style={{ fontWeight: 600 }}>0 matching rows returned.</span>
          ) : (
            <span>{step.resultEmptyNote ?? 'Waiting for a SELECT query…'}</span>
          )}
        </div>
      ) : (
        <div style={{ padding: '4px 8px 9px', overflowX: 'auto' }}>
          <div className="sq-tb-cols" style={{ gridTemplateColumns }}>
            {cols.map((c) => (
              <span key={c} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {c}
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {rows.map((row, rIdx) => {
              const isRel = isResultRowRelated(hover, rIdx, row, result.columns, step);
              return (
                <div
                  key={rIdx}
                  ref={(el) => registerRowEl?.(`res:${rIdx}`, el)}
                  className={`sq-row ${isRel ? 'is-rel' : ''}`}
                  style={{
                    gridTemplateColumns,
                    padding: 2,
                    gap: 2,
                    border: isRel ? '1.5px solid var(--accent)' : '1.5px solid var(--edge)',
                    background: 'var(--face)',
                    boxShadow: '2px 2px 0 var(--edge)',
                  }}
                  onMouseEnter={() =>
                    onHoverRow({
                      source: 'result',
                      keyValue: row[0] ?? rIdx,
                      resultIndex: rIdx,
                    })
                  }
                  onMouseLeave={() => onHoverRow(null)}
                >
                  {cols.map((col, cIdx) => {
                    const val = row[cIdx];
                    const tone = step.resultSegmentTones?.[col];
                    const bg =
                      val === null
                        ? 'var(--surface-3)'
                        : tone === 'a'
                          ? 'var(--a-soft)'
                          : tone === 'b'
                            ? 'var(--b-soft)'
                            : tone === 'c'
                              ? 'var(--c-soft)'
                              : 'var(--surface-2)';
                    const color =
                      val === null
                        ? 'var(--null)'
                        : tone === 'a'
                          ? 'var(--a-ink)'
                          : tone === 'b'
                            ? 'var(--b-ink)'
                            : tone === 'c'
                              ? 'var(--c-ink)'
                              : 'var(--ink)';
                    return (
                      <span
                        key={col}
                        className="sq-row-cell"
                        style={{
                          padding: '2px 5px',
                          borderRadius: 4,
                          background: bg,
                          color,
                          fontStyle: val === null ? 'italic' : 'normal',
                          fontSize: 11,
                        }}
                      >
                        {val === null ? 'NULL' : String(val)}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>
          {result.rows.length > 12 && (
            <div style={{ marginTop: 6, textAlign: 'center', fontSize: 10.5, color: 'var(--muted)' }}>
              Showing first 12 of {result.rows.length} rows
            </div>
          )}
        </div>
      )}
    </div>
  );
}
