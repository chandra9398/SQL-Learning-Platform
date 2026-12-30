import pg from 'pg';
import { QUESTION_BANK } from './questionBank.mjs';

const { Pool } = pg;

export const POSTGRES_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS Users (
  id TEXT PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  completed_lessons_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS CandidateProfiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  country TEXT NOT NULL,
  organization TEXT,
  certificate_display_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES Users(id)
);

CREATE TABLE IF NOT EXISTS ExamQuestions (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL,
  question_type TEXT NOT NULL,
  marks INTEGER NOT NULL,
  prompt TEXT NOT NULL,
  sql_snippet TEXT,
  table_preview TEXT,
  options_json TEXT,
  correct_option_index INTEGER,
  expected_sql TEXT,
  order_sensitive INTEGER NOT NULL DEFAULT 0,
  explanation TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ExamAttempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  candidate_profile_id TEXT NOT NULL,
  candidate_name_snapshot TEXT NOT NULL,
  exam_title TEXT NOT NULL,
  question_order_json TEXT NOT NULL,
  option_orders_json TEXT NOT NULL,
  started_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  submitted_at TEXT,
  status TEXT NOT NULL CHECK (status IN ('in_progress', 'submitted', 'expired')),
  total_questions INTEGER NOT NULL,
  correct_count INTEGER,
  incorrect_count INTEGER,
  unanswered_count INTEGER,
  max_marks INTEGER NOT NULL,
  score_marks INTEGER,
  percentage DOUBLE PRECISION,
  passed INTEGER,
  time_consumed_seconds INTEGER,
  topic_report_json TEXT,
  FOREIGN KEY (user_id) REFERENCES Users(id),
  FOREIGN KEY (candidate_profile_id) REFERENCES CandidateProfiles(id)
);

CREATE TABLE IF NOT EXISTS ExamAnswers (
  id TEXT PRIMARY KEY,
  attempt_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  selected_option_index INTEGER,
  submitted_sql TEXT,
  flagged INTEGER NOT NULL DEFAULT 0,
  is_correct INTEGER,
  marks_awarded INTEGER,
  grading_feedback_json TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE (attempt_id, question_id),
  FOREIGN KEY (attempt_id) REFERENCES ExamAttempts(id),
  FOREIGN KEY (question_id) REFERENCES ExamQuestions(id)
);

CREATE TABLE IF NOT EXISTS Certificates (
  id TEXT PRIMARY KEY,
  attempt_id TEXT UNIQUE NOT NULL,
  user_id TEXT NOT NULL,
  candidate_name TEXT NOT NULL,
  certification_title TEXT NOT NULL,
  score_marks INTEGER NOT NULL,
  max_marks INTEGER NOT NULL,
  percentage DOUBLE PRECISION NOT NULL,
  issue_date TEXT NOT NULL,
  issuer_name TEXT NOT NULL,
  verification_code TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('valid', 'revoked')),
  created_at TEXT NOT NULL,
  FOREIGN KEY (attempt_id) REFERENCES ExamAttempts(id),
  FOREIGN KEY (user_id) REFERENCES Users(id)
);

CREATE TABLE IF NOT EXISTS CertificateVerification (
  id TEXT PRIMARY KEY,
  certificate_id TEXT NOT NULL,
  verification_code TEXT NOT NULL,
  checked_at TEXT NOT NULL,
  result_status TEXT NOT NULL,
  FOREIGN KEY (certificate_id) REFERENCES Certificates(id)
);
`;

const QUESTION_UPSERT_COLUMNS = [
  'id',
  'topic',
  'question_type',
  'marks',
  'prompt',
  'sql_snippet',
  'table_preview',
  'options_json',
  'correct_option_index',
  'expected_sql',
  'order_sensitive',
  'explanation',
];

export function getPostgresConnectionString() {
  for (const key of ['DATABASE_URL_POOLED', 'DATABASE_URL', 'POSTGRES_URL']) {
    const val = process.env[key]?.trim();
    if (val) return val;
  }
  return '';
}

export function resolvePostgresSslConfig(connectionString) {
  let parsed;
  try {
    parsed = new URL(connectionString);
  } catch {
    return { rejectUnauthorized: false };
  }

  const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();
  if (sslMode === 'disable') {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  const isLocal =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '[::1]';

  if (isLocal) {
    return undefined;
  }

  return { rejectUnauthorized: false };
}

export function isPragmaStatement(sql) {
  return /^\s*PRAGMA\b/i.test(String(sql));
}

export function translatePlaceholders(sql) {
  const input = String(sql);
  let out = '';
  let paramIndex = 1;
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    const next = input[i + 1];

    // Single-line comment: -- ... \n
    if (ch === '-' && next === '-') {
      out += ch + next;
      i += 2;
      while (i < input.length && input[i] !== '\n') {
        out += input[i++];
      }
      continue;
    }

    // Block comment: /* ... */
    if (ch === '/' && next === '*') {
      out += ch + next;
      i += 2;
      while (i < input.length) {
        if (input[i] === '*' && input[i + 1] === '/') {
          out += '*/';
          i += 2;
          break;
        }
        out += input[i++];
      }
      continue;
    }

    // Single-quoted SQL string literal ('...', with '' escape)
    if (ch === "'") {
      out += ch;
      i++;
      while (i < input.length) {
        out += input[i];
        if (input[i] === "'") {
          if (input[i + 1] === "'") {
            out += input[i + 1];
            i += 2;
            continue;
          }
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    // Double-quoted SQL identifier ("...", with "" escape)
    if (ch === '"') {
      out += ch;
      i++;
      while (i < input.length) {
        out += input[i];
        if (input[i] === '"') {
          if (input[i + 1] === '"') {
            out += input[i + 1];
            i += 2;
            continue;
          }
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    // Dollar-quoted SQL string literal ($tag$...$tag$)
    if (ch === '$') {
      const rest = input.slice(i);
      const match = rest.match(/^\$([A-Za-z_][A-Za-z0-9_]*)?\$/);
      if (match) {
        const tag = match[0];
        const closeIdx = input.indexOf(tag, i + tag.length);
        if (closeIdx !== -1) {
          out += input.slice(i, closeIdx + tag.length);
          i = closeIdx + tag.length;
          continue;
        }
      }
    }

    if (ch === '?') {
      out += `$${paramIndex++}`;
      i++;
      continue;
    }

    out += ch;
    i++;
  }

  return out;
}

export function normalizeSqlForPostgres(sql) {
  if (isPragmaStatement(sql)) {
    return null;
  }

  const text = String(sql);

  // Translate SQLite INSERT OR REPLACE INTO ExamQuestions (...) VALUES (...)
  const replaceMatch = text.match(
    /^\s*INSERT\s+OR\s+REPLACE\s+INTO\s+ExamQuestions\s*\(([^)]+)\)\s*VALUES\s*\(([\s\S]+?)\)\s*;?\s*$/i,
  );
  if (replaceMatch) {
    const columns = replaceMatch[1].split(',').map((c) => c.trim()).filter(Boolean);
    const values = replaceMatch[2].trim();
    const updates = columns
      .filter((col) => col.replace(/"/g, '').toLowerCase() !== 'id')
      .map((col) => `${col} = EXCLUDED.${col}`)
      .join(', ');
    const converted = `INSERT INTO ExamQuestions (${columns.join(', ')}) VALUES (${values}) ON CONFLICT (id) DO UPDATE SET ${updates}`;
    return translatePlaceholders(converted);
  }

  // Translate SQLite INSERT OR IGNORE INTO ...
  if (/^\s*INSERT\s+OR\s+IGNORE\s+INTO\b/i.test(text)) {
    let converted = text.replace(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\b/i, 'INSERT INTO');
    converted = converted.replace(/;\s*$/, '').trimEnd();
    if (!/\bON\s+CONFLICT\b/i.test(converted)) {
      converted += ' ON CONFLICT DO NOTHING';
    }
    return translatePlaceholders(converted);
  }

  return translatePlaceholders(text);
}

function buildQuestionBatchUpsert(questions) {
  const valuesSql = [];
  const params = [];
  let idx = 1;

  for (const q of questions) {
    const rowPlaceholders = [];
    for (let c = 0; c < QUESTION_UPSERT_COLUMNS.length; c++) {
      rowPlaceholders.push(`$${idx++}`);
    }
    valuesSql.push(`(${rowPlaceholders.join(', ')})`);
    params.push(
      q.id,
      q.topic,
      q.questionType,
      q.marks,
      q.prompt,
      q.sqlSnippet ?? null,
      q.tablePreview ?? null,
      q.options ? JSON.stringify(q.options) : null,
      q.correctOptionIndex ?? null,
      q.expectedSql ?? null,
      q.orderSensitive ? 1 : 0,
      q.explanation,
    );
  }

  const updateClause = QUESTION_UPSERT_COLUMNS
    .filter((col) => col !== 'id')
    .map((col) => `${col} = EXCLUDED.${col}`)
    .join(', ');

  const sql = `
    INSERT INTO ExamQuestions (${QUESTION_UPSERT_COLUMNS.join(', ')})
    VALUES ${valuesSql.join(',\n')}
    ON CONFLICT (id) DO UPDATE SET ${updateClause}
  `;

  return { sql, params };
}

function normalizeParams(params = []) {
  return params.map((value) => (value === undefined ? null : value));
}

export async function createPostgresDb(connectionString) {
  const ssl = resolvePostgresSslConfig(connectionString);
  const maxConnections = Number(process.env.PG_POOL_MAX ?? 5);

  const pool = new Pool({
    connectionString,
    ...(ssl !== undefined ? { ssl } : {}),
    max: Number.isFinite(maxConnections) && maxConnections > 0 ? maxConnections : 5,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000,
  });

  pool.on('error', (err) => {
    console.error('[DB Pool Error]', err?.message ?? 'Unexpected idle client error');
  });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(POSTGRES_SCHEMA_SQL);
    if (QUESTION_BANK.length > 0) {
      const { sql, params } = buildQuestionBatchUpsert(QUESTION_BANK);
      await client.query(sql, params);
    }
    await client.query('COMMIT');
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Ignore rollback error when connection is already broken
    }
    await pool.end().catch(() => {});
    throw err;
  } finally {
    client.release();
  }

  return { dialect: 'postgres', pool };
}

export async function pgQueryAll(pool, sql, params = []) {
  const normalized = normalizeSqlForPostgres(sql);
  if (!normalized) return [];
  const result = await pool.query(normalized, normalizeParams(params));
  return result.rows ?? [];
}

export async function pgQueryOne(pool, sql, params = []) {
  const rows = await pgQueryAll(pool, sql, params);
  return rows[0] ?? null;
}

export async function pgRunSql(pool, sql, params = []) {
  const normalized = normalizeSqlForPostgres(sql);
  if (!normalized) return;
  await pool.query(normalized, normalizeParams(params));
}
