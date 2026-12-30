import type { QueryPlanStepConfig } from '@/types';

interface QueryPlanVizProps {
  items: QueryPlanStepConfig[];
}

export function QueryPlanViz({ items }: QueryPlanVizProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%' }}>
      {items.map((item, idx) => {
        const pct = Math.max(8, Math.round((item.rowsScanned / Math.max(1, item.totalRows)) * 100));
        return (
          <div
            key={`${item.label}-${idx}`}
            style={{
              padding: 11,
              borderRadius: 10,
              border: `1.5px solid ${item.usesIndex ? 'var(--ok)' : 'var(--warn)'}`,
              background: 'var(--face)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 700, color: 'var(--ink)' }}>
                {item.label}
              </span>
              <span
                className="sq-tag"
                style={{
                  background: item.usesIndex ? 'var(--ok-soft)' : 'var(--warn-soft)',
                  color: item.usesIndex ? 'var(--ok)' : 'var(--warn)',
                }}
              >
                {item.usesIndex ? 'INDEX' : 'SCAN'}
              </span>
            </div>
            <div
              style={{
                height: 10,
                borderRadius: 99,
                background: 'var(--surface-3)',
                overflow: 'hidden',
              }}
            >
              <div
                className="anim-bar-grow"
                style={{
                  height: '100%',
                  width: `${pct}%`,
                  borderRadius: 99,
                  background: item.usesIndex ? 'var(--ok)' : 'var(--warn)',
                }}
              />
            </div>
            <div style={{ marginTop: 5, display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)' }}>
              <span>{item.detail}</span>
              <span style={{ fontFamily: 'var(--mono)' }}>
                {item.rowsScanned} / {item.totalRows} rows
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
