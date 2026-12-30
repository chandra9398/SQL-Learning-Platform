import { ArrowRight, CheckCircle2, Search, ShoppingBag, Star } from 'lucide-react';
import { isResultRowRelated, type ProvenanceToken } from '@/engine/visualization/provenance';
import { QueryPlanViz } from '@/components/database/QueryPlanViz';
import type { LessonStep, SqlQueryResult } from '@/types';

interface AppPreviewSlabProps {
  step: LessonStep;
  result: SqlQueryResult | null;
  hover: ProvenanceToken | null;
  onHoverRow: (token: ProvenanceToken | null) => void;
  registerRowEl?: (key: string, el: HTMLDivElement | null) => void;
}

export function AppPreviewSlab({
  step,
  result,
  hover,
  onHoverRow,
  registerRowEl,
}: AppPreviewSlabProps) {
  const { appPreview } = step;

  const getField = (row: (string | number | null)[], candidates: string[]) => {
    if (!result) return null;
    for (const c of candidates) {
      const idx = result.columns.indexOf(c);
      if (idx >= 0) return row[idx];
    }
    return null;
  };

  return (
    <div className="sq-slab sq-slab--ui" style={{ width: 292, minHeight: 330, display: 'flex', flexDirection: 'column' }}>
      {/* Browser chrome */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 10px',
          borderBottom: '1px solid var(--line)',
          background: 'var(--surface-2)',
        }}
      >
        <div style={{ display: 'flex', gap: 4 }}>
          <span style={{ width: 8, height: 8, borderRadius: 99, background: '#e56358' }} />
          <span style={{ width: 8, height: 8, borderRadius: 99, background: '#e8b33c' }} />
          <span style={{ width: 8, height: 8, borderRadius: 99, background: '#4fae68' }} />
        </div>
        <div
          style={{
            flex: 1,
            padding: '2px 8px',
            borderRadius: 6,
            border: '1px solid var(--line)',
            background: 'var(--surface)',
            fontFamily: 'var(--mono)',
            fontSize: 10.5,
            color: 'var(--muted)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {appPreview.url}
        </div>
      </div>

      <div style={{ padding: 12, flex: 1, display: 'flex', flexDirection: 'column', gap: 9 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 14, fontWeight: 700, color: 'var(--ink)' }}>
              <ShoppingBag size={14} style={{ color: 'var(--accent)' }} />
              {appPreview.heading}
            </div>
            {appPreview.subtitle && (
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>{appPreview.subtitle}</div>
            )}
          </div>
        </div>

        {/* Empty / Skeleton mode */}
        {appPreview.mode === 'empty' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10 }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--muted)',
                textAlign: 'center',
                padding: '6px 8px',
                borderRadius: 8,
                background: 'var(--surface-2)',
                border: '1px dashed var(--line-2)',
              }}
            >
              {appPreview.emptyText ?? 'Waiting for data…'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  style={{
                    height: 62,
                    borderRadius: 9,
                    border: '1px solid var(--line)',
                    background: 'var(--surface-2)',
                    padding: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ width: '65%', height: 8, borderRadius: 4, background: 'var(--surface-3)' }} />
                  <div style={{ width: '40%', height: 8, borderRadius: 4, background: 'var(--surface-3)' }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Query Plan mode */}
        {appPreview.mode === 'plan' && step.queryPlan && (
          <QueryPlanViz items={step.queryPlan} />
        )}

        {/* Transaction mode */}
        {appPreview.mode === 'transaction' && step.transaction && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 6 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 11,
                borderRadius: 10,
                background:
                  step.transaction.phase === 'commit'
                    ? 'var(--ok-soft)'
                    : step.transaction.phase === 'rollback'
                      ? 'var(--c-soft)'
                      : 'var(--surface-2)',
                border: '1px solid var(--line)',
              }}
            >
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase' }}>
                  {step.transaction.fromAccount.name}
                </div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: 19, fontWeight: 700 }}>
                  ${step.transaction.fromAccount.balance}
                </div>
              </div>
              <ArrowRight size={16} style={{ color: 'var(--muted)' }} />
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase' }}>
                  {step.transaction.toAccount.name}
                </div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: 19, fontWeight: 700 }}>
                  ${step.transaction.toAccount.balance}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--ink-2)' }}>
              <CheckCircle2 size={14} style={{ color: step.transaction.phase === 'commit' ? 'var(--ok)' : 'var(--accent)' }} />
              {step.transaction.statusText}
            </div>
          </div>
        )}

        {/* Product Grid */}
        {(appPreview.mode === 'products' || appPreview.mode === 'search') && result && !result.error && (
          <>
            {appPreview.mode === 'search' && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 8px',
                  borderRadius: 7,
                  border: '1px solid var(--line-2)',
                  background: 'var(--surface-2)',
                  fontSize: 11.5,
                  color: 'var(--ink-2)',
                }}
              >
                <Search size={12} style={{ color: 'var(--muted)' }} />
                <span>{appPreview.heading}</span>
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
              {result.rows.slice(0, 8).map((row, idx) => {
                const name = getField(row, ['name', 'product']) ?? `Row ${idx + 1}`;
                const price = getField(row, ['sale_price', 'price', 'unit_price_usd', 'total_amount']);
                const category = getField(row, ['category', 'status', 'stock_state']);
                const rating = getField(row, ['rating']);
                const isRel = isResultRowRelated(hover, idx, row, result.columns, step);
                return (
                  <div
                    key={idx}
                    ref={(el) => registerRowEl?.(`app:${idx}`, el)}
                    onMouseEnter={() => onHoverRow({ source: 'app', keyValue: row[0] ?? idx, resultIndex: idx })}
                    onMouseLeave={() => onHoverRow(null)}
                    style={{
                      padding: '8px 9px',
                      borderRadius: 9,
                      border: `1.5px solid ${isRel ? 'var(--accent)' : 'var(--line)'}`,
                      background: isRel ? 'var(--accent-soft)' : 'var(--surface-2)',
                      cursor: 'pointer',
                      transition: 'border-color 0.14s ease, background 0.14s ease, transform 0.14s ease',
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {String(name)}
                    </div>
                    {category !== null && (
                      <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 1 }}>{String(category)}</div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 5 }}>
                      {price !== null ? (
                        <span style={{ fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 700, color: 'var(--accent-2)' }}>
                          ${String(price)}
                        </span>
                      ) : <span />}
                      {rating !== null && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: 10, fontWeight: 600, color: 'var(--c-ink)' }}>
                          <Star size={10} fill="currentColor" /> {String(rating)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {result.rows.length === 0 && (
              <div style={{ padding: '20px 8px', textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>
                No matching items to display.
              </div>
            )}
          </>
        )}

        {/* Orders / Customers / Receipt / Org / Metrics Lists */}
        {['orders', 'customers', 'order_items', 'org', 'metrics'].includes(appPreview.mode) &&
          result &&
          !result.error && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {result.rows.slice(0, 8).map((row, idx) => {
                const isRel = isResultRowRelated(hover, idx, row, result.columns, step);
                const title =
                  getField(row, ['customer_name', 'customer', 'employee', 'name', 'category', 'city', 'month', 'label', 'id', 'order_id']) ??
                  row[0];
                const rightVal =
                  appPreview.metricLabel && result.columns.includes(appPreview.metricLabel)
                    ? getField(row, [appPreview.metricLabel])
                    : getField(row, ['line_total', 'total_amount', 'total_spent', 'spent', 'revenue', 'order_count', 'depth']);
                const sub =
                  getField(row, ['product', 'role', 'city', 'order_date', 'status', 'email', 'path', 'tier']) ??
                  getField(row, ['order_id']);
                const status = getField(row, ['status']);
                return (
                  <div
                    key={idx}
                    ref={(el) => registerRowEl?.(`app:${idx}`, el)}
                    onMouseEnter={() => onHoverRow({ source: 'app', keyValue: row[0] ?? idx, resultIndex: idx })}
                    onMouseLeave={() => onHoverRow(null)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '7px 9px',
                      borderRadius: 9,
                      border: `1.5px solid ${isRel ? 'var(--accent)' : 'var(--line)'}`,
                      background: isRel ? 'var(--accent-soft)' : 'var(--surface-2)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {title === null ? 'NULL' : String(title)}
                      </div>
                      {sub !== null && (
                        <div style={{ fontSize: 10, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {String(sub)}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                      {status !== null && (
                        <span
                          style={{
                            fontSize: 9.5,
                            fontWeight: 700,
                            padding: '2px 5px',
                            borderRadius: 5,
                            background:
                              status === 'shipped'
                                ? 'var(--ok-soft)'
                                : status === 'cancelled'
                                  ? 'var(--warn-soft)'
                                  : status === 'pending'
                                    ? 'var(--c-soft)'
                                    : 'var(--b-soft)',
                            color:
                              status === 'shipped'
                                ? 'var(--ok)'
                                : status === 'cancelled'
                                  ? 'var(--warn)'
                                  : status === 'pending'
                                    ? 'var(--c-ink)'
                                    : 'var(--b-ink)',
                          }}
                        >
                          {String(status)}
                        </span>
                      )}
                      {rightVal !== null && rightVal !== status && (
                        <span style={{ fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 700, color: 'var(--ink)' }}>
                          {typeof rightVal === 'number' &&
                          /(total|amount|spent|revenue|price|value)/i.test(
                            appPreview.metricLabel ?? 'total_amount',
                          )
                            ? `$${rightVal}`
                            : String(rightVal)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
              {result.rows.length === 0 && (
                <div style={{ padding: '18px 8px', textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>
                  No records returned.
                </div>
              )}
            </div>
          )}
      </div>
    </div>
  );
}
