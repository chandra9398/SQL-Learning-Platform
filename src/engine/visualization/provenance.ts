import type { LessonStep, SqlQueryResult } from '@/types';

export interface ProvenanceToken {
  source: 'db' | 'result' | 'app';
  table?: string;
  keyValue: string | number;
  resultIndex?: number;
}

/**
 * Checks whether a DB row matches the active hover provenance token.
 */
export function isDbRowRelated(
  hover: ProvenanceToken | null,
  tableName: string,
  row: (string | number | null)[],
  columns: string[],
  step: LessonStep,
  result: SqlQueryResult | null,
): boolean {
  if (!hover) return false;

  const idIdx = columns.indexOf('id');
  const rowId = idIdx >= 0 ? row[idIdx] : row[0];
  if (rowId === null || rowId === undefined) return false;

  if (hover.source === 'db') {
    if (hover.table === tableName && String(hover.keyValue) === String(rowId)) return true;
    // Cross-table FK highlight on customers <-> orders <-> order_items <-> products
    if (hover.table === 'customers' && tableName === 'orders') {
      const cIdx = columns.indexOf('customer_id');
      return cIdx >= 0 && String(row[cIdx]) === String(hover.keyValue);
    }
    if (hover.table === 'orders' && tableName === 'order_items') {
      const oIdx = columns.indexOf('order_id');
      return oIdx >= 0 && String(row[oIdx]) === String(hover.keyValue);
    }
    if (hover.table === 'products' && tableName === 'order_items') {
      const pIdx = columns.indexOf('product_id');
      return pIdx >= 0 && String(row[pIdx]) === String(hover.keyValue);
    }
    return false;
  }

  // Hovering a result or app item
  if (result && hover.resultIndex !== undefined) {
    const rRow = result.rows[hover.resultIndex];
    if (!rRow) return false;
    if (step.traceColumn && step.traceColumn.table === tableName) {
      const colIdx = result.columns.indexOf(step.traceColumn.resultCol);
      const dbCol = step.traceColumn.dbCol ?? 'id';
      const dbIdx = columns.indexOf(dbCol);
      if (colIdx >= 0 && dbIdx >= 0 && rRow[colIdx] !== null) {
        return String(rRow[colIdx]) === String(row[dbIdx]);
      }
    }
    if (step.traceColumnB && step.traceColumnB.table === tableName) {
      const colIdx = result.columns.indexOf(step.traceColumnB.resultCol);
      const dbCol = step.traceColumnB.dbCol ?? 'id';
      const dbIdx = columns.indexOf(dbCol);
      if (colIdx >= 0 && dbIdx >= 0 && rRow[colIdx] !== null) {
        return String(rRow[colIdx]) === String(row[dbIdx]);
      }
    }
    // Fallback: match by first column if it shares the table's id
    if (step.tables.length === 1 && tableName === step.tables[0]) {
      const rIdIdx = result.columns.indexOf('id');
      if (rIdIdx >= 0 && rRow[rIdIdx] !== null) {
        return String(rRow[rIdIdx]) === String(rowId);
      }
    }
  }

  return false;
}

/**
 * Checks whether a result row (index `idx`) matches the active hover provenance token.
 */
export function isResultRowRelated(
  hover: ProvenanceToken | null,
  idx: number,
  row: (string | number | null)[],
  columns: string[],
  step: LessonStep,
): boolean {
  if (!hover) return false;
  if (hover.source === 'result' || hover.source === 'app') {
    return hover.resultIndex === idx;
  }
  if (hover.source === 'db') {
    if (step.traceColumn && step.traceColumn.table === hover.table) {
      const colIdx = columns.indexOf(step.traceColumn.resultCol);
      if (colIdx >= 0 && String(row[colIdx]) === String(hover.keyValue)) return true;
    }
    if (step.traceColumnB && step.traceColumnB.table === hover.table) {
      const colIdx = columns.indexOf(step.traceColumnB.resultCol);
      if (colIdx >= 0 && String(row[colIdx]) === String(hover.keyValue)) return true;
    }
    // Fallback for single-table queries returning `id`
    if (step.tables.length === 1 && hover.table === step.tables[0]) {
      const idIdx = columns.indexOf('id');
      if (idIdx >= 0 && String(row[idIdx]) === String(hover.keyValue)) return true;
    }
  }
  return false;
}
