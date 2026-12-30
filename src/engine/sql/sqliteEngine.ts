import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { ECOMMERCE_SEED_SQL } from '@/data/datasets/seed';
import type { SqlQueryResult } from '@/types';

let sqlModulePromise: Promise<SqlJsStatic> | null = null;
let mainDb: Database | null = null;
let playgroundDb: Database | null = null;

async function getSqlModule(): Promise<SqlJsStatic> {
  if (!sqlModulePromise) {
    sqlModulePromise = initSqlJs({
      locateFile: () => '/sql-wasm.wasm',
    });
  }
  return sqlModulePromise;
}

export async function ensureMainDb(): Promise<Database> {
  if (mainDb) return mainDb;
  const SQL = await getSqlModule();
  const db = new SQL.Database();
  db.exec(ECOMMERCE_SEED_SQL);
  mainDb = db;
  return mainDb;
}

export async function ensurePlaygroundDb(): Promise<Database> {
  if (playgroundDb) return playgroundDb;
  const SQL = await getSqlModule();
  const db = new SQL.Database();
  db.exec(ECOMMERCE_SEED_SQL);
  playgroundDb = db;
  return playgroundDb;
}

export async function resetPlaygroundDb(): Promise<Database> {
  const SQL = await getSqlModule();
  if (playgroundDb) {
    playgroundDb.close();
  }
  const db = new SQL.Database();
  db.exec(ECOMMERCE_SEED_SQL);
  playgroundDb = db;
  return playgroundDb;
}

function execResultToQueryResult(
  db: Database,
  sql: string,
  startMs: number,
  includePlan: boolean,
): SqlQueryResult {
  const results = db.exec(sql);
  const executionMs = Math.max(0.1, Number((performance.now() - startMs).toFixed(2)));
  const last = results.length > 0 ? results[results.length - 1] : null;

  let plan: { id: number; parent: number; detail: string }[] | undefined;
  if (includePlan) {
    try {
      const cleaned = sql.trim().replace(/;+\s*$/, '');
      if (/^(SELECT|WITH)\b/i.test(cleaned)) {
        const planRes = db.exec(`EXPLAIN QUERY PLAN ${cleaned}`);
        if (planRes.length > 0) {
          plan = planRes[0].values.map((row) => ({
            id: Number(row[0]),
            parent: Number(row[1]),
            detail: String(row[3] ?? row[2] ?? ''),
          }));
        }
      }
    } catch {
      plan = undefined;
    }
  }

  if (!last) {
    const changes = db.getRowsModified();
    return {
      columns: ['status', 'rows_affected'],
      rows: [['OK', changes]],
      rowCount: changes,
      executionMs,
      plan,
    };
  }

  return {
    columns: last.columns,
    rows: last.values.map((r) => r.map((v) => (v instanceof Uint8Array ? `<blob ${v.length}B>` : v))),
    rowCount: last.values.length,
    executionMs,
    plan,
  };
}

/**
 * Safely runs a read-only lesson query against an isolated DB copy.
 * If `setupSql` is provided, executes inside a fresh ephemeral SQLite database
 * so writes/transactions never pollute the canonical dataset.
 */
export async function runLessonQuery(
  sql: string,
  setupSql?: string[],
): Promise<SqlQueryResult> {
  const startMs = performance.now();
  const isMutating = /\b(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|BEGIN|COMMIT|ROLLBACK)\b/i.test(sql);
  try {
    if ((setupSql && setupSql.length > 0) || isMutating) {
      const SQL = await getSqlModule();
      const scratch = new SQL.Database();
      try {
        scratch.exec(ECOMMERCE_SEED_SQL);
        if (setupSql) {
          for (const stmt of setupSql) {
            scratch.exec(stmt);
          }
        }
        return execResultToQueryResult(scratch, sql, startMs, true);
      } finally {
        scratch.close();
      }
    }
    const db = await ensureMainDb();
    return execResultToQueryResult(db, sql, startMs, true);
  } catch (err) {
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      executionMs: Number((performance.now() - startMs).toFixed(2)),
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Runs arbitrary user SQL inside the isolated Playground SQLite database.
 * Never touches any external or production database.
 */
export async function runPlaygroundQuery(
  sql: string,
  includePlan = true,
): Promise<SqlQueryResult> {
  const startMs = performance.now();
  const trimmed = sql.trim();
  if (!trimmed) {
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      executionMs: 0,
      error: 'Enter a SQL statement to execute.',
    };
  }
  try {
    const db = await ensurePlaygroundDb();
    return execResultToQueryResult(db, trimmed, startMs, includePlan);
  } catch (err) {
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      executionMs: Number((performance.now() - startMs).toFixed(2)),
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Runs a fresh read-only query against a clean seeded database instance
 * for challenge grading so prior playground edits cannot affect grading.
 */
export async function runChallengeQuery(sql: string): Promise<SqlQueryResult> {
  const startMs = performance.now();
  const SQL = await getSqlModule();
  const scratch = new SQL.Database();
  try {
    scratch.exec(ECOMMERCE_SEED_SQL);
    return execResultToQueryResult(scratch, sql, startMs, false);
  } catch (err) {
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      executionMs: Number((performance.now() - startMs).toFixed(2)),
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/** Reads all rows from a named table in the canonical database. */
export async function getTableRows(
  tableName: string,
): Promise<{ columns: string[]; rows: (string | number | null)[] [] }> {
  const allowed = new Set(['products', 'customers', 'orders', 'order_items', 'employees']);
  if (!allowed.has(tableName)) {
    return { columns: [], rows: [] };
  }
  const db = await ensureMainDb();
  const res = db.exec(`SELECT * FROM "${tableName}"`);
  if (!res.length) return { columns: [], rows: [] };
  return {
    columns: res[0].columns,
    rows: res[0].values.map((r) => r.map((v) => (v instanceof Uint8Array ? `<blob>` : v))),
  };
}

export async function getAllTableSnapshots(): Promise<
  Record<string, { columns: string[]; rows: (string | number | null)[][] }>
> {
  const names = ['products', 'customers', 'orders', 'order_items', 'employees'];
  const entries = await Promise.all(
    names.map(async (name) => [name, await getTableRows(name)] as const),
  );
  return Object.fromEntries(entries);
}
