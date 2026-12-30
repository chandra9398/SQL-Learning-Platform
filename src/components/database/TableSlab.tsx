import { KeyRound, Link2 } from 'lucide-react';
import { FK_COLORS, SCHEMA_BY_NAME } from '@/data/schemas/ecommerce';
import { isDbRowRelated, type ProvenanceToken } from '@/engine/visualization/provenance';
import type { LessonStep, SqlQueryResult } from '@/types';

interface TableSlabProps {
  tableName: string;
  columns: string[];
  rows: (string | number | null)[][];
  step?: LessonStep;
  result?: SqlQueryResult | null;
  hover?: ProvenanceToken | null;
  onHoverRow?: (token: ProvenanceToken | null) => void;
  selectedColumn?: string | null;
  onSelectColumn?: (col: string) => void;
  selectedRowId?: string | number | null;
  onSelectRow?: (id: string | number) => void;
  compact?: boolean;
  /** Always render exact SQL column names instead of short display abbreviations. */
  exactColumnNames?: boolean;
  /** Optional ref map so FlowCanvas can measure row centers for SVG FK & hover curves. */
  registerRowEl?: (key: string, el: HTMLDivElement | null) => void;
}

export function TableSlab({
  tableName,
  columns,
  rows,
  step,
  result = null,
  hover = null,
  onHoverRow,
  selectedColumn = null,
  onSelectColumn,
  selectedRowId = null,
  onSelectRow,
  compact = false,
  exactColumnNames = false,
  registerRowEl,
}: TableSlabProps) {
  const schema = SCHEMA_BY_NAME[tableName];
  const tone = schema?.tone ?? 'a';
  const hiCols = new Set([
    ...(step?.highlightCols?.[tableName] ?? []),
    ...(selectedColumn ? [selectedColumn] : []),
  ]);
  const focusIds = new Set(
    (step?.focusRows?.[tableName] ?? []).map((v) => String(v)),
  );
  const rowStates = step?.rowStates?.[tableName] ?? {};
  const idIdx = columns.indexOf('id');

  const gridTemplateColumns = columns
    .map((col) => {
      if (col === 'id') return '40px';
      if (col === 'email') return 'minmax(110px, 1.5fr)';
      if (col === 'order_date') return '84px';
      if (col === 'price' || col === 'rating' || col === 'stock' || col === 'quantity') return '50px';
      if (col === 'customer_id' || col === 'order_id' || col === 'product_id' || col === 'manager_id') {
        return exactColumnNames ? '94px' : '66px';
      }
      if (col === 'total_amount') return exactColumnNames ? '104px' : '62px';
      if (col === 'order_date') return exactColumnNames ? '96px' : '84px';
      if (col === 'tier') return '74px';
      if (col === 'status') return '78px';
      return 'minmax(64px, 1fr)';
    })
    .join(' ');

  return (
    <div
      className={`sq-slab sq-slab--table tone-${tone}`}
      style={{ width: compact ? 'auto' : undefined, minWidth: compact ? 290 : 320 }}
    >
      <div className="sq-tb-head">
        <div className="sq-tb-name">
          <span className="sq-tb-dot" />
          <span>{tableName}</span>
        </div>
        <span className="sq-tb-count">
          {rows.length} {rows.length === 1 ? 'row' : 'rows'}
        </span>
      </div>

      <div style={{ padding: '4px 8px 9px', overflowX: 'auto' }}>
        <div className="sq-tb-cols" style={{ gridTemplateColumns, minWidth: 'max-content' }}>
          {columns.map((col) => {
            const colMeta = schema?.columns.find((c) => c.name === col);
            const active = hiCols.has(col);
            return (
              <button
                key={col}
                type="button"
                className={`sq-tb-col-btn ${active ? 'is-active' : ''}`}
                onClick={() => onSelectColumn?.(col)}
                title={
                  colMeta
                    ? `${colMeta.name}: ${colMeta.type}${colMeta.primaryKey ? ' (PRIMARY KEY)' : ''}${colMeta.foreignKey ? ` → ${colMeta.foreignKey.table}.${colMeta.foreignKey.column}` : ''}`
                    : col
                }
              >
                {colMeta?.primaryKey && (
                  <KeyRound size={10} style={{ flexShrink: 0, color: 'var(--c-ink)' }} />
                )}
                {colMeta?.foreignKey && (
                  <Link2
                    size={10}
                    style={{
                      flexShrink: 0,
                      color: FK_COLORS[colMeta.foreignKey.colorIndex % FK_COLORS.length],
                    }}
                  />
                )}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {exactColumnNames
                    ? col
                    : col === 'customer_id'
                      ? 'cust_id'
                      : col === 'total_amount'
                        ? 'total'
                        : col === 'order_date'
                          ? 'date'
                          : col === 'product_id'
                            ? 'prod_id'
                            : col === 'manager_id'
                              ? 'mgr_id'
                              : col}
                </span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 'max-content' }}>
          {rows.map((row) => {
            const rowId = (idIdx >= 0 ? row[idIdx] : row[0]) ?? '';
            const rowKey = String(rowId);
            const explicitState = rowStates[rowKey];
            const isFocus =
              focusIds.has(rowKey) ||
              (selectedRowId !== null && String(selectedRowId) === rowKey);
            const isRel =
              step && hover
                ? isDbRowRelated(hover, tableName, row, columns, step, result)
                : false;

            const stateClass =
              explicitState === 'match'
                ? 'st-match'
                : explicitState === 'dim'
                  ? 'st-dim'
                  : explicitState === 'unmatched'
                    ? 'st-unmatched'
                    : explicitState === 'warn'
                      ? 'st-warn'
                      : explicitState === 'ok'
                        ? 'st-ok'
                        : '';

            return (
              <div
                key={rowKey}
                ref={(el) => registerRowEl?.(`db:${tableName}:${rowKey}`, el)}
                className={`sq-row ${stateClass} ${isFocus ? 'is-focus' : ''} ${isRel ? 'is-rel' : ''}`}
                style={{ gridTemplateColumns }}
                onMouseEnter={() => onHoverRow?.({ source: 'db', table: tableName, keyValue: rowId })}
                onMouseLeave={() => onHoverRow?.(null)}
                onClick={() => onSelectRow?.(rowId)}
              >
                {row.map((val, cIdx) => {
                  const colName = columns[cIdx];
                  const colMeta = schema?.columns.find((c) => c.name === colName);
                  const isFk = Boolean(colMeta?.foreignKey && val !== null);
                  const isNull = val === null || val === undefined;
                  const isColHi = hiCols.has(colName);
                  const display =
                    colName === 'price' || colName === 'total_amount'
                      ? `$${val}`
                      : colName === 'email' && typeof val === 'string'
                        ? val.replace('@shop.app', '@…')
                        : String(val ?? 'NULL');

                  return (
                    <span
                      key={colName}
                      className={`sq-row-cell ${isNull ? 'is-null' : ''} ${isColHi ? 'is-col-hi' : ''}`}
                    >
                      {isFk ? (
                        <span
                          className="sq-fk-badge"
                          style={{
                            background:
                              FK_COLORS[(colMeta?.foreignKey?.colorIndex ?? 0) % FK_COLORS.length],
                          }}
                        >
                          {String(val)}
                        </span>
                      ) : (
                        display
                      )}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
