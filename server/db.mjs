import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';
import { QUESTION_BANK } from './questionBank.mjs';
import {
  createPostgresDb,
  getPostgresConnectionString,
  pgQueryAll,
  pgQueryOne,
  pgRunSql,
} from './dbPostgres.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const defaultDataDir = path.join(dir, 'data');
const dbPath = process.env.SQLITE_DB_PATH
  ? path.resolve(process.env.SQLITE_DB_PATH)
  : path.join(defaultDataDir, 'certification.sqlite');
const dataDir = path.dirname(dbPath);

let dbHandle = null;
let initPromise = null;

const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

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
  percentage REAL,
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
  percentage REAL NOT NULL,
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

function normalizeParams(params = []) {
  return params.map((value) => (value === undefined ? null : value));
}

function getSqliteRaw(db) {
  return db?.dialect === 'sqlite' ? db.raw : db;
}

function writeSqliteFile(rawDb) {
  fs.mkdirSync(dataDir, { recursive: true });
  const data = rawDb.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
}

async function createSqliteDb() {
  const SQL = await initSqlJs();
  fs.mkdirSync(dataDir, { recursive: true });
  const rawDb = fs.existsSync(dbPath)
    ? new SQL.Database(fs.readFileSync(dbPath))
    : new SQL.Database();

  rawDb.exec(SCHEMA_SQL);

  // Sync ExamQuestions bank idempotently
  const stmt = rawDb.prepare(`
    INSERT OR REPLACE INTO ExamQuestions (
      id, topic, question_type, marks, prompt, sql_snippet, table_preview,
      options_json, correct_option_index, expected_sql, order_sensitive, explanation
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const q of QUESTION_BANK) {
    stmt.run([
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
    ]);
  }
  stmt.free();

  writeSqliteFile(rawDb);
  return { dialect: 'sqlite', raw: rawDb };
}

export async function persistDb() {
  if (!dbHandle || dbHandle.dialect === 'postgres') return;
  writeSqliteFile(dbHandle.raw);
}

export async function getCertDb() {
  if (dbHandle) return dbHandle;
  if (!initPromise) {
    const postgresUrl = getPostgresConnectionString();
    initPromise = (postgresUrl ? createPostgresDb(postgresUrl) : createSqliteDb())
      .then((handle) => {
        dbHandle = handle;
        return handle;
      })
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  return initPromise;
}

export async function queryAll(db, sql, params = []) {
  if (db?.dialect === 'postgres') {
    return pgQueryAll(db.pool, sql, params);
  }
  const stmt = getSqliteRaw(db).prepare(sql);
  stmt.bind(normalizeParams(params));
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

export async function queryOne(db, sql, params = []) {
  const rows = await queryAll(db, sql, params);
  return rows[0] ?? null;
}

export async function runSql(db, sql, params = []) {
  if (db?.dialect === 'postgres') {
    await pgRunSql(db.pool, sql, params);
    return;
  }
  const stmt = getSqliteRaw(db).prepare(sql);
  stmt.run(normalizeParams(params));
  stmt.free();
}
