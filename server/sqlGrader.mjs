import initSqlJs from 'sql.js';
import { ECOMMERCE_DATASET_A, ECOMMERCE_DATASET_B } from './datasets.mjs';

let sqlStaticPromise = null;

async function getSqlStatic() {
  if (!sqlStaticPromise) {
    sqlStaticPromise = initSqlJs();
  }
  return sqlStaticPromise;
}

const FORBIDDEN_KEYWORDS =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|ATTACH|DETACH|PRAGMA|VACUUM|REPLACE|BEGIN|COMMIT|ROLLBACK)\b/i;

const KNOWN_TABLES = /\b(products|customers|orders|order_items|employees)\b/i;

export function normalizeSql(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/;+\s*$/, '');
}

export function validateReadOnlySql(raw) {
  const cleaned = normalizeSql(raw);
  if (!cleaned) return { ok: false, error: 'Query is empty.' };
  if (cleaned.includes(';')) {
    return { ok: false, error: 'Only a single SELECT/WITH query is allowed.' };
  }
  if (!/^(SELECT|WITH)\b/i.test(cleaned)) {
    return { ok: false, error: 'Query must start with SELECT or WITH.' };
  }
  if (FORBIDDEN_KEYWORDS.test(cleaned)) {
    return { ok: false, error: 'Write, DDL, and PRAGMA statements are not allowed in practical exam queries.' };
  }
  if (!KNOWN_TABLES.test(cleaned)) {
    return { ok: false, error: 'Query must read from one of the ecommerce tables (no hardcoded literal results).' };
  }
  return { ok: true, cleaned };
}

function normalizeCell(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') {
    return Number.isInteger(val) ? String(val) : val.toFixed(2);
  }
  return String(val).trim().toLowerCase();
}

function resultSignature(res, orderSensitive) {
  if (!res || res.length === 0) return { cols: 0, rows: [] };
  const rows = res[0].values.map((r) => r.map(normalizeCell).join(' | '));
  return {
    cols: res[0].columns.length,
    rows: orderSensitive ? rows : [...rows].sort(),
  };
}

function compareExecResults(actualRes, expectedRes, orderSensitive) {
  const a = resultSignature(actualRes, orderSensitive);
  const e = resultSignature(expectedRes, orderSensitive);
  if (a.cols !== e.cols) {
    return { pass: false, reason: `Expected ${e.cols} column(s), got ${a.cols}.` };
  }
  if (a.rows.length !== e.rows.length) {
    return { pass: false, reason: `Expected ${e.rows.length} row(s), got ${a.rows.length}.` };
  }
  for (let i = 0; i < e.rows.length; i++) {
    if (a.rows[i] !== e.rows[i]) {
      return {
        pass: false,
        reason: orderSensitive
          ? `Values or ordering differ at row ${i + 1}.`
          : 'Returned rows do not match expected values.',
      };
    }
  }
  return { pass: true, reason: `Matched ${e.rows.length} row(s).` };
}

async function execOnDataset(seedSql, query) {
  const SQL = await getSqlStatic();
  const db = new SQL.Database();
  try {
    db.exec(seedSql);
    return db.exec(query);
  } finally {
    db.close();
  }
}

/**
 * Safely runs a candidate's practical SQL against Dataset A for live preview
 * while the candidate is taking the exam (never reveals Dataset B or expected SQL).
 */
export async function previewPracticalQuery(userSql) {
  const check = validateReadOnlySql(userSql);
  if (!check.ok) {
    return { columns: [], rows: [], rowCount: 0, executionMs: 0, error: check.error };
  }
  const start = performance.now();
  try {
    const res = await execOnDataset(ECOMMERCE_DATASET_A, check.cleaned);
    const executionMs = Math.max(0.1, Number((performance.now() - start).toFixed(2)));
    if (!res.length) {
      return { columns: [], rows: [], rowCount: 0, executionMs };
    }
    return {
      columns: res[0].columns,
      rows: res[0].values.map((r) => r.map((v) => (v instanceof Uint8Array ? '<blob>' : v))),
      rowCount: res[0].values.length,
      executionMs,
    };
  } catch (err) {
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      executionMs: Number((performance.now() - start).toFixed(2)),
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Server-side grading for practical SQL questions against BOTH Dataset A (visible)
 * and Dataset B (hidden anti-hardcoding test case).
 */
export async function gradePracticalQuery(userSql, expectedSql, orderSensitive = false) {
  const check = validateReadOnlySql(userSql);
  if (!check.ok) {
    return {
      passed: false,
      testCaseA: { pass: false, reason: check.error },
      testCaseB: { pass: false, reason: 'Blocked before execution.' },
      earnedFraction: 0,
    };
  }

  try {
    const [actualA, expectedA, actualB, expectedB] = await Promise.all([
      execOnDataset(ECOMMERCE_DATASET_A, check.cleaned),
      execOnDataset(ECOMMERCE_DATASET_A, expectedSql),
      execOnDataset(ECOMMERCE_DATASET_B, check.cleaned),
      execOnDataset(ECOMMERCE_DATASET_B, expectedSql),
    ]);

    const tcA = compareExecResults(actualA, expectedA, orderSensitive);
    const tcB = compareExecResults(actualB, expectedB, orderSensitive);
    const passed = tcA.pass && tcB.pass;

    return {
      passed,
      testCaseA: tcA,
      testCaseB: tcB,
      earnedFraction: passed ? 1 : 0,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      passed: false,
      testCaseA: { pass: false, reason: `SQL error: ${msg}` },
      testCaseB: { pass: false, reason: `SQL error: ${msg}` },
      earnedFraction: 0,
    };
  }
}
