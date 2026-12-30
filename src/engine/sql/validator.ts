import type { SqlQueryResult } from '@/types';

export interface ValidationOutcome {
  passed: boolean;
  message: string;
}

function normalizeValue(val: string | number | null): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') {
    return Number.isInteger(val) ? String(val) : val.toFixed(2);
  }
  return String(val).trim().toLowerCase();
}

function rowKey(row: (string | number | null)[]): string {
  return row.map(normalizeValue).join(' | ');
}

export function compareQueryResults(
  actual: SqlQueryResult,
  expected: SqlQueryResult,
  orderSensitive = false,
): ValidationOutcome {
  if (actual.error) {
    return { passed: false, message: `SQL error: ${actual.error}` };
  }
  if (expected.error) {
    return { passed: false, message: `Internal expected-query error: ${expected.error}` };
  }
  if (actual.columns.length !== expected.columns.length) {
    return {
      passed: false,
      message: `Expected ${expected.columns.length} column(s), but your query returned ${actual.columns.length}.`,
    };
  }
  if (actual.rows.length !== expected.rows.length) {
    return {
      passed: false,
      message: `Expected ${expected.rows.length} row(s), but your query returned ${actual.rows.length}.`,
    };
  }

  const actualKeys = actual.rows.map(rowKey);
  const expectedKeys = expected.rows.map(rowKey);

  if (orderSensitive) {
    for (let i = 0; i < expectedKeys.length; i++) {
      if (actualKeys[i] !== expectedKeys[i]) {
        return {
          passed: false,
          message: `Row order or values differ at row ${i + 1}. Check your ORDER BY and conditions.`,
        };
      }
    }
  } else {
    const aSorted = [...actualKeys].sort();
    const eSorted = [...expectedKeys].sort();
    for (let i = 0; i < eSorted.length; i++) {
      if (aSorted[i] !== eSorted[i]) {
        return {
          passed: false,
          message: 'Row values do not match the expected result set. Inspect your filters, joins, or aggregations.',
        };
      }
    }
  }

  return {
    passed: true,
    message: `Exact match! Returned ${actual.rows.length} row(s) in ${actual.executionMs} ms.`,
  };
}
