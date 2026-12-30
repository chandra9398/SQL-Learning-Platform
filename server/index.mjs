import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { getCertDb, persistDb, queryAll, queryOne, runSql } from './db.mjs';
import { QUESTION_BANK, REQUIRED_LESSON_SLUGS, TOPICS } from './questionBank.mjs';
import { gradePracticalQuery, previewPracticalQuery } from './sqlGrader.mjs';

const app = express();
app.disable('x-powered-by');

let readyPromise = null;

/**
 * Lazy, single-flight database initialization safe for serverless cold starts.
 * Resets cached promise on failure so a transient error can recover on retry.
 */
export function ensureReady() {
  if (!readyPromise) {
    readyPromise = getCertDb().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / server-to-server requests (no Origin header)
      if (!origin) return callback(null, true);
      if (allowedOrigins.length === 0) return callback(null, true);
      if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy.'));
    },
    credentials: false,
  }),
);
app.use(express.json({ limit: '1mb' }));

app.use((req, res, next) => {
  const started = Date.now();
  res.on('finish', () => {
    if (req.path.startsWith('/api/')) {
      console.log(`${new Date().toISOString()} ${req.method} ${req.path} ${res.statusCode} ${Date.now() - started}ms`);
    }
  });
  next();
});

const EXAM_TITLE = 'SQL Professional Certificate';
const ISSUER_NAME = 'Structured Queries';
const EXAM_DURATION_MINUTES = 60;
const PASSING_PERCENTAGE = 75;
const MCQ_COUNT_PER_EXAM = 35; // 35 × 2 = 70 marks
const PRACTICAL_COUNT_PER_EXAM = 5; // 5 × 6 = 30 marks
const TOTAL_EXAM_QUESTIONS = MCQ_COUNT_PER_EXAM + PRACTICAL_COUNT_PER_EXAM; // 40
const MAX_MARKS = 100;

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeCertId() {
  return `SQ-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

function makeVerificationCode() {
  const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

async function getOrCreateUser(req, existingDb = null) {
  const db = existingDb ?? (await ensureReady());
  const headerToken = typeof req.headers['x-user-token'] === 'string' ? req.headers['x-user-token'].trim() : '';
  if (headerToken) {
    const existing = await queryOne(db, 'SELECT * FROM Users WHERE token = ?', [headerToken]);
    if (existing) return existing;
  }
  const now = new Date().toISOString();
  const id = `usr_${crypto.randomUUID()}`;
  const token = headerToken && headerToken.length >= 16 ? headerToken : crypto.randomBytes(24).toString('hex');
  await runSql(
    db,
    'INSERT INTO Users (id, token, completed_lessons_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    [id, token, '[]', now, now],
  );
  await persistDb();
  return queryOne(db, 'SELECT * FROM Users WHERE id = ?', [id]);
}

async function loadQuestionsMap(db, questionIds) {
  const uniqueIds = [...new Set(questionIds)];
  if (uniqueIds.length === 0) return new Map();
  const placeholders = uniqueIds.map(() => '?').join(', ');
  const rows = await queryAll(
    db,
    `SELECT * FROM ExamQuestions WHERE id IN (${placeholders})`,
    uniqueIds,
  );
  return new Map(rows.map((r) => [r.id, r]));
}

function parseCompletedLessons(user) {
  try {
    const arr = JSON.parse(user?.completed_lessons_json ?? '[]');
    if (!Array.isArray(arr)) return [];
    const allowed = new Set(REQUIRED_LESSON_SLUGS);
    return [...new Set(arr.filter((s) => allowed.has(s)))];
  } catch {
    return [];
  }
}

function buildSanitizedQuestion(row, optionOrder, answerRow) {
  const originalOptions = row.options_json ? JSON.parse(row.options_json) : null;
  const shuffledOptions = originalOptions
    ? optionOrder.map((origIdx) => originalOptions[origIdx])
    : null;

  let selectedDisplayIndex = null;
  if (
    answerRow?.selected_option_index !== null &&
    answerRow?.selected_option_index !== undefined &&
    optionOrder
  ) {
    const found = optionOrder.indexOf(Number(answerRow.selected_option_index));
    if (found >= 0) selectedDisplayIndex = found;
  }

  return {
    id: row.id,
    topic: row.topic,
    questionType: row.question_type,
    marks: Number(row.marks),
    prompt: row.prompt,
    sqlSnippet: row.sql_snippet,
    tablePreview: row.table_preview,
    options: shuffledOptions,
    optionIndices: optionOrder ?? null,
    selectedOptionIndex: selectedDisplayIndex,
    submittedSql: answerRow?.submitted_sql ?? '',
    flagged: Boolean(answerRow?.flagged),
  };
}

async function finalizeAttempt(db, attemptId, forceExpired = false) {
  const attempt = await queryOne(db, 'SELECT * FROM ExamAttempts WHERE id = ?', [attemptId]);
  if (!attempt) return null;
  if (attempt.status !== 'in_progress') {
    return attempt;
  }

  const questionOrder = JSON.parse(attempt.question_order_json);
  const answerRows = await queryAll(db, 'SELECT * FROM ExamAnswers WHERE attempt_id = ?', [attemptId]);
  const answerMap = new Map(answerRows.map((a) => [a.question_id, a]));
  const questionMap = await loadQuestionsMap(db, questionOrder);

  const now = new Date();
  const nowIso = now.toISOString();
  const startedMs = new Date(attempt.started_at).getTime();
  const maxSeconds = EXAM_DURATION_MINUTES * 60;
  const timeConsumedSeconds = Math.min(
    maxSeconds,
    Math.max(1, Math.round((now.getTime() - startedMs) / 1000)),
  );

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let scoreMarks = 0;

  const topicStats = {};
  for (const topic of TOPICS) {
    topicStats[topic] = {
      topic,
      totalQuestions: 0,
      correct: 0,
      maxMarks: 0,
      scoreMarks: 0,
    };
  }

  for (const qId of questionOrder) {
    const q = questionMap.get(qId);
    if (!q) continue;
    const ans = answerMap.get(qId);

    if (!topicStats[q.topic]) {
      topicStats[q.topic] = { topic: q.topic, totalQuestions: 0, correct: 0, maxMarks: 0, scoreMarks: 0 };
    }
    topicStats[q.topic].totalQuestions++;
    topicStats[q.topic].maxMarks += Number(q.marks);

    let isCorrect = 0;
    let marksAwarded = 0;
    let feedback = {};

    if (q.question_type === 'practical') {
      const submittedSql = (ans?.submitted_sql ?? '').trim();
      if (!submittedSql) {
        unansweredCount++;
        feedback = { status: 'unanswered', explanation: q.explanation };
      } else {
        const graded = await gradePracticalQuery(
          submittedSql,
          q.expected_sql,
          Boolean(q.order_sensitive),
        );
        if (graded.passed) {
          isCorrect = 1;
          marksAwarded = Number(q.marks);
          correctCount++;
          scoreMarks += marksAwarded;
        } else {
          incorrectCount++;
        }
        feedback = {
          status: graded.passed ? 'correct' : 'incorrect',
          testCaseA: graded.testCaseA,
          testCaseB: graded.testCaseB,
          explanation: q.explanation,
        };
      }
    } else {
      const chosen = ans?.selected_option_index;
      if (chosen === null || chosen === undefined) {
        unansweredCount++;
        feedback = { status: 'unanswered', explanation: q.explanation };
      } else if (Number(chosen) === Number(q.correct_option_index)) {
        isCorrect = 1;
        marksAwarded = Number(q.marks);
        correctCount++;
        scoreMarks += marksAwarded;
        feedback = { status: 'correct', explanation: q.explanation };
      } else {
        incorrectCount++;
        feedback = { status: 'incorrect', explanation: q.explanation };
      }
    }

    topicStats[q.topic].correct += isCorrect;
    topicStats[q.topic].scoreMarks += marksAwarded;

    const feedbackJson = JSON.stringify(feedback);
    if (ans) {
      await runSql(
        db,
        `UPDATE ExamAnswers
         SET is_correct = ?, marks_awarded = ?, grading_feedback_json = ?, updated_at = ?
         WHERE id = ?`,
        [isCorrect, marksAwarded, feedbackJson, nowIso, ans.id],
      );
    } else {
      await runSql(
        db,
        `INSERT INTO ExamAnswers
         (id, attempt_id, question_id, selected_option_index, submitted_sql, flagged, is_correct, marks_awarded, grading_feedback_json, updated_at)
         VALUES (?, ?, ?, NULL, NULL, 0, ?, ?, ?, ?)`,
        [`ans_${crypto.randomUUID()}`, attemptId, qId, isCorrect, marksAwarded, feedbackJson, nowIso],
      );
    }
  }

  const maxMarks = Number(attempt.max_marks);
  const percentage = Number(((scoreMarks / maxMarks) * 100).toFixed(1));
  const passed = percentage >= PASSING_PERCENTAGE ? 1 : 0;

  const topicReport = Object.values(topicStats)
    .filter((t) => t.totalQuestions > 0)
    .map((t) => ({
      ...t,
      percentage: Number(((t.scoreMarks / t.maxMarks) * 100).toFixed(1)),
    }));

  const finalStatus = forceExpired ? 'expired' : 'submitted';

  await runSql(
    db,
    `UPDATE ExamAttempts
     SET submitted_at = ?, status = ?, correct_count = ?, incorrect_count = ?,
         unanswered_count = ?, score_marks = ?, percentage = ?, passed = ?,
         time_consumed_seconds = ?, topic_report_json = ?
     WHERE id = ?`,
    [
      nowIso,
      finalStatus,
      correctCount,
      incorrectCount,
      unansweredCount,
      scoreMarks,
      percentage,
      passed,
      timeConsumedSeconds,
      JSON.stringify(topicReport),
      attemptId,
    ],
  );

  // Issue personalized certificate ONLY when candidate passes (>= 75%)
  if (passed === 1) {
    const existingCert = await queryOne(db, 'SELECT * FROM Certificates WHERE attempt_id = ?', [attemptId]);
    if (!existingCert) {
      const certId = makeCertId();
      const verificationCode = makeVerificationCode();
      const issueDate = nowIso.slice(0, 10);
      await runSql(
        db,
        `INSERT INTO Certificates
         (id, attempt_id, user_id, candidate_name, certification_title, score_marks, max_marks,
          percentage, issue_date, issuer_name, verification_code, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'valid', ?)`,
        [
          certId,
          attemptId,
          attempt.user_id,
          attempt.candidate_name_snapshot,
          EXAM_TITLE,
          scoreMarks,
          maxMarks,
          percentage,
          issueDate,
          ISSUER_NAME,
          verificationCode,
          nowIso,
        ],
      );
      await runSql(
        db,
        `INSERT INTO CertificateVerification (id, certificate_id, verification_code, checked_at, result_status)
         VALUES (?, ?, ?, ?, 'issued')`,
        [`ver_${crypto.randomUUID()}`, certId, verificationCode, nowIso],
      );
    }
  }

  await persistDb();
  return queryOne(db, 'SELECT * FROM ExamAttempts WHERE id = ?', [attemptId]);
}

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
  const db = await ensureReady();
  res.json({
    ok: true,
    dbReady: true,
    dialect: db.dialect,
    issuer: ISSUER_NAME,
    bankSize: QUESTION_BANK.length,
    uptimeSeconds: Math.round(process.uptime()),
  });
});

// ── Sync user & completed lessons ────────────────────────────────────────────
app.post('/api/users/sync', async (req, res) => {
  const db = await ensureReady();
  const user = await getOrCreateUser(req, db);
  const incoming = Array.isArray(req.body?.completedLessonSlugs)
    ? req.body.completedLessonSlugs
    : [];
  const allowed = new Set(REQUIRED_LESSON_SLUGS);
  const merged = [...new Set([...parseCompletedLessons(user), ...incoming.filter((s) => allowed.has(s))])];
  await runSql(
    db,
    'UPDATE Users SET completed_lessons_json = ?, updated_at = ? WHERE id = ?',
    [JSON.stringify(merged), new Date().toISOString(), user.id],
  );
  await persistDb();
  res.json({
    token: user.token,
    completedLessonSlugs: merged,
    requiredCount: REQUIRED_LESSON_SLUGS.length,
    completionPercentage: Math.round((merged.length / REQUIRED_LESSON_SLUGS.length) * 100),
    eligible: merged.length >= REQUIRED_LESSON_SLUGS.length,
  });
});

// ── Certification dashboard status ───────────────────────────────────────────
app.get('/api/certification/status', async (req, res) => {
  const db = await ensureReady();
  const user = await getOrCreateUser(req, db);
  const completed = parseCompletedLessons(user);
  const remaining = REQUIRED_LESSON_SLUGS.filter((slug) => !completed.includes(slug));
  const profile = await queryOne(
    db,
    'SELECT * FROM CandidateProfiles WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1',
    [user.id],
  );
  const attempts = await queryAll(
    db,
    'SELECT id, status, score_marks, percentage, passed, started_at FROM ExamAttempts WHERE user_id = ? ORDER BY started_at DESC',
    [user.id],
  );
  const latestCert = await queryOne(
    db,
    'SELECT id, candidate_name, issue_date, percentage FROM Certificates WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
    [user.id],
  );

  res.json({
    userToken: user.token,
    certificationTitle: EXAM_TITLE,
    issuerName: ISSUER_NAME,
    totalRequiredLessons: REQUIRED_LESSON_SLUGS.length,
    completedLessonsCount: completed.length,
    remainingLessonSlugs: remaining,
    completionPercentage: Math.round((completed.length / REQUIRED_LESSON_SLUGS.length) * 100),
    eligible: remaining.length === 0,
    examConfig: {
      totalQuestions: TOTAL_EXAM_QUESTIONS,
      mcqCount: MCQ_COUNT_PER_EXAM,
      practicalCount: PRACTICAL_COUNT_PER_EXAM,
      durationMinutes: EXAM_DURATION_MINUTES,
      passingPercentage: PASSING_PERCENTAGE,
      maxMarks: MAX_MARKS,
      negativeMarking: false,
      topics: TOPICS,
    },
    candidateProfile: profile
      ? {
          id: profile.id,
          fullName: profile.full_name,
          email: profile.email,
          phone: profile.phone ?? '',
          country: profile.country,
          organization: profile.organization ?? '',
          certificateDisplayName: profile.certificate_display_name,
        }
      : null,
    activeAttemptId: attempts.find((a) => a.status === 'in_progress')?.id ?? null,
    attemptsCount: attempts.length,
    latestCertificate: latestCert ?? null,
  });
});

// ── Save candidate profile ───────────────────────────────────────────────────
app.post('/api/candidates', async (req, res) => {
  const db = await ensureReady();
  const user = await getOrCreateUser(req, db);
  const {
    fullName = '',
    email = '',
    phone = '',
    country = '',
    organization = '',
    certificateDisplayName = '',
  } = req.body ?? {};

  const trimmedName = String(fullName).trim();
  const trimmedEmail = String(email).trim();
  const trimmedCountry = String(country).trim();
  const displayName = String(certificateDisplayName || trimmedName).trim();

  if (trimmedName.length < 2) {
    return res.status(400).json({ error: 'Full Name must be at least 2 characters.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  if (trimmedCountry.length < 2) {
    return res.status(400).json({ error: 'Country is required.' });
  }
  if (displayName.length < 2) {
    return res.status(400).json({ error: 'Certificate Display Name is required.' });
  }

  const now = new Date().toISOString();
  const existing = await queryOne(db, 'SELECT * FROM CandidateProfiles WHERE user_id = ?', [user.id]);
  let profileId;
  if (existing) {
    profileId = existing.id;
    await runSql(
      db,
      `UPDATE CandidateProfiles
       SET full_name = ?, email = ?, phone = ?, country = ?, organization = ?,
           certificate_display_name = ?, updated_at = ?
       WHERE id = ?`,
      [
        trimmedName,
        trimmedEmail,
        String(phone).trim() || null,
        trimmedCountry,
        String(organization).trim() || null,
        displayName,
        now,
        profileId,
      ],
    );
  } else {
    profileId = `cand_${crypto.randomUUID()}`;
    await runSql(
      db,
      `INSERT INTO CandidateProfiles
       (id, user_id, full_name, email, phone, country, organization, certificate_display_name, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        profileId,
        user.id,
        trimmedName,
        trimmedEmail,
        String(phone).trim() || null,
        trimmedCountry,
        String(organization).trim() || null,
        displayName,
        now,
        now,
      ],
    );
  }
  await persistDb();

  return res.json({
    id: profileId,
    fullName: trimmedName,
    email: trimmedEmail,
    phone: String(phone).trim(),
    country: trimmedCountry,
    organization: String(organization).trim(),
    certificateDisplayName: displayName,
    examDate: now.slice(0, 10),
  });
});

// ── Start randomized 40-question examination ─────────────────────────────────
app.post('/api/exams/start', async (req, res) => {
  const db = await ensureReady();
  const user = await getOrCreateUser(req, db);
  const completed = parseCompletedLessons(user);
  if (completed.length < REQUIRED_LESSON_SLUGS.length) {
    return res.status(403).json({
      error: `Complete all ${REQUIRED_LESSON_SLUGS.length} required lessons before starting the exam (${completed.length}/${REQUIRED_LESSON_SLUGS.length} completed).`,
    });
  }

  const profile = await queryOne(
    db,
    'SELECT * FROM CandidateProfiles WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1',
    [user.id],
  );
  if (!profile) {
    return res.status(400).json({ error: 'Submit candidate information before starting the exam.' });
  }

  const mcqs = await queryAll(db, "SELECT id, options_json FROM ExamQuestions WHERE question_type != 'practical'");
  const practicals = await queryAll(db, "SELECT id FROM ExamQuestions WHERE question_type = 'practical'");

  const selectedMcqs = shuffle(mcqs).slice(0, MCQ_COUNT_PER_EXAM);
  const selectedPracticals = shuffle(practicals).slice(0, PRACTICAL_COUNT_PER_EXAM);

  const combined = shuffle([...selectedMcqs, ...selectedPracticals]);
  const questionOrder = combined.map((q) => q.id);

  const optionOrders = {};
  for (const q of selectedMcqs) {
    const opts = JSON.parse(q.options_json ?? '[]');
    optionOrders[q.id] = shuffle(opts.map((_, idx) => idx));
  }

  const attemptId = `att_${crypto.randomBytes(6).toString('hex')}`;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + EXAM_DURATION_MINUTES * 60 * 1000);

  await runSql(
    db,
    `INSERT INTO ExamAttempts
     (id, user_id, candidate_profile_id, candidate_name_snapshot, exam_title,
      question_order_json, option_orders_json, started_at, expires_at, status,
      total_questions, max_marks)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'in_progress', ?, ?)`,
    [
      attemptId,
      user.id,
      profile.id,
      profile.certificate_display_name,
      EXAM_TITLE,
      JSON.stringify(questionOrder),
      JSON.stringify(optionOrders),
      now.toISOString(),
      expiresAt.toISOString(),
      questionOrder.length,
      MAX_MARKS,
    ],
  );
  await persistDb();

  return res.json({
    attemptId,
    candidateName: profile.certificate_display_name,
    startedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    totalQuestions: questionOrder.length,
    maxMarks: MAX_MARKS,
  });
});

// ── Exam history (placed before /api/exams/:attemptId) ─────────────────────
app.get('/api/exams/history', async (req, res) => {
  const db = await ensureReady();
  const user = await getOrCreateUser(req, db);
  const rows = await queryAll(
    db,
    `SELECT a.*, c.id AS certificate_id, c.verification_code
     FROM ExamAttempts a
     LEFT JOIN Certificates c ON c.attempt_id = a.id
     WHERE a.user_id = ?
     ORDER BY a.started_at DESC`,
    [user.id],
  );

  res.json({
    attempts: rows.map((r) => ({
      id: r.id,
      examTitle: r.exam_title,
      candidateName: r.candidate_name_snapshot,
      startedAt: r.started_at,
      submittedAt: r.submitted_at,
      status: r.status,
      totalQuestions: r.total_questions,
      maxMarks: r.max_marks,
      scoreMarks: r.score_marks,
      percentage: r.percentage,
      passed: Number(r.passed) === 1,
      timeConsumedSeconds: r.time_consumed_seconds,
      certificateId: r.certificate_id ?? null,
      verificationCode: r.verification_code ?? null,
    })),
  });
});

// ── Load active attempt questions (NO answers leaked) ────────────────────────
app.get('/api/exams/:attemptId', async (req, res) => {
  const db = await ensureReady();
  const user = await getOrCreateUser(req, db);
  const attempt = await queryOne(
    db,
    'SELECT * FROM ExamAttempts WHERE id = ? AND user_id = ?',
    [req.params.attemptId, user.id],
  );
  if (!attempt) {
    return res.status(404).json({ error: 'Exam attempt not found.' });
  }

  // Auto-submit if expired
  if (attempt.status === 'in_progress' && Date.now() >= new Date(attempt.expires_at).getTime()) {
    const finalized = await finalizeAttempt(db, attempt.id, true);
    return res.json({ status: finalized.status, attemptId: finalized.id, redirectToResults: true });
  }

  if (attempt.status !== 'in_progress') {
    return res.json({ status: attempt.status, attemptId: attempt.id, redirectToResults: true });
  }

  const questionOrder = JSON.parse(attempt.question_order_json);
  const optionOrders = JSON.parse(attempt.option_orders_json);
  const answerRows = await queryAll(db, 'SELECT * FROM ExamAnswers WHERE attempt_id = ?', [attempt.id]);
  const answerMap = new Map(answerRows.map((a) => [a.question_id, a]));
  const questionMap = await loadQuestionsMap(db, questionOrder);

  const questions = questionOrder
    .map((qId) => {
      const qRow = questionMap.get(qId);
      if (!qRow) return null;
      return buildSanitizedQuestion(qRow, optionOrders[qId] ?? null, answerMap.get(qId));
    })
    .filter(Boolean);

  res.json({
    attemptId: attempt.id,
    status: attempt.status,
    examTitle: attempt.exam_title,
    candidateName: attempt.candidate_name_snapshot,
    startedAt: attempt.started_at,
    expiresAt: attempt.expires_at,
    durationMinutes: EXAM_DURATION_MINUTES,
    totalQuestions: attempt.total_questions,
    maxMarks: attempt.max_marks,
    questions,
  });
});

// ── Auto-save candidate answer / flag ────────────────────────────────────────
app.put('/api/exams/:attemptId/answer', async (req, res) => {
  const db = await ensureReady();
  const user = await getOrCreateUser(req, db);
  const attempt = await queryOne(
    db,
    'SELECT * FROM ExamAttempts WHERE id = ? AND user_id = ?',
    [req.params.attemptId, user.id],
  );
  if (!attempt) return res.status(404).json({ error: 'Exam attempt not found.' });
  if (attempt.status !== 'in_progress') {
    return res.status(409).json({ error: 'Examination has already been submitted.' });
  }
  if (Date.now() >= new Date(attempt.expires_at).getTime()) {
    await finalizeAttempt(db, attempt.id, true);
    return res.status(409).json({ error: 'Time expired. Examination was auto-submitted.', expired: true });
  }

  const { questionId, selectedOptionIndex, submittedSql, flagged } = req.body ?? {};
  const questionOrder = JSON.parse(attempt.question_order_json);
  if (!questionOrder.includes(questionId)) {
    return res.status(400).json({ error: 'Question does not belong to this attempt.' });
  }

  const optionOrders = JSON.parse(attempt.option_orders_json);
  let originalOptionIndex = null;
  if (selectedOptionIndex !== null && selectedOptionIndex !== undefined) {
    const order = optionOrders[questionId];
    if (Array.isArray(order) && selectedOptionIndex >= 0 && selectedOptionIndex < order.length) {
      originalOptionIndex = order[selectedOptionIndex];
    }
  }

  const existing = await queryOne(
    db,
    'SELECT * FROM ExamAnswers WHERE attempt_id = ? AND question_id = ?',
    [attempt.id, questionId],
  );
  const now = new Date().toISOString();

  if (existing) {
    const sets = ['updated_at = ?'];
    const params = [now];
    if (selectedOptionIndex !== undefined) {
      sets.push('selected_option_index = ?');
      params.push(selectedOptionIndex === null ? null : originalOptionIndex);
    }
    if (submittedSql !== undefined) {
      sets.push('submitted_sql = ?');
      params.push(String(submittedSql));
    }
    if (flagged !== undefined) {
      sets.push('flagged = ?');
      params.push(flagged ? 1 : 0);
    }
    params.push(existing.id);
    await runSql(db, `UPDATE ExamAnswers SET ${sets.join(', ')} WHERE id = ?`, params);
  } else {
    await runSql(
      db,
      `INSERT INTO ExamAnswers
       (id, attempt_id, question_id, selected_option_index, submitted_sql, flagged, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        `ans_${crypto.randomUUID()}`,
        attempt.id,
        questionId,
        originalOptionIndex,
        submittedSql !== undefined ? String(submittedSql) : null,
        flagged ? 1 : 0,
        now,
      ],
    );
  }
  await persistDb();
  res.json({ ok: true, savedAt: now });
});

// ── Preview practical SQL safely against Dataset A ───────────────────────────
app.post('/api/exams/:attemptId/run-sql', async (req, res) => {
  const db = await ensureReady();
  const user = await getOrCreateUser(req, db);
  const attempt = await queryOne(
    db,
    'SELECT * FROM ExamAttempts WHERE id = ? AND user_id = ?',
    [req.params.attemptId, user.id],
  );
  if (!attempt) return res.status(404).json({ error: 'Exam attempt not found.' });
  if (attempt.status !== 'in_progress') {
    return res.status(409).json({ error: 'Attempt is closed.' });
  }
  const result = await previewPracticalQuery(String(req.body?.sql ?? ''));
  res.json(result);
});

// ── Submit & grade server-side ───────────────────────────────────────────────
app.post('/api/exams/:attemptId/submit', async (req, res) => {
  const db = await ensureReady();
  const user = await getOrCreateUser(req, db);
  const attempt = await queryOne(
    db,
    'SELECT * FROM ExamAttempts WHERE id = ? AND user_id = ?',
    [req.params.attemptId, user.id],
  );
  if (!attempt) return res.status(404).json({ error: 'Exam attempt not found.' });

  const isExpired = Date.now() >= new Date(attempt.expires_at).getTime();
  const finalized = await finalizeAttempt(db, attempt.id, isExpired);
  const cert = await queryOne(db, 'SELECT * FROM Certificates WHERE attempt_id = ?', [finalized.id]);

  res.json({
    attemptId: finalized.id,
    status: finalized.status,
    scoreMarks: finalized.score_marks,
    maxMarks: finalized.max_marks,
    percentage: finalized.percentage,
    passed: Number(finalized.passed) === 1,
    certificateId: cert?.id ?? null,
  });
});

// ── Detailed graded results ──────────────────────────────────────────────────
app.get('/api/exams/:attemptId/results', async (req, res) => {
  const db = await ensureReady();
  const user = await getOrCreateUser(req, db);
  const attempt = await queryOne(
    db,
    'SELECT * FROM ExamAttempts WHERE id = ? AND user_id = ?',
    [req.params.attemptId, user.id],
  );
  if (!attempt) return res.status(404).json({ error: 'Exam attempt not found.' });
  if (attempt.status === 'in_progress') {
    return res.status(409).json({ error: 'Exam has not been submitted yet.' });
  }

  const questionOrder = JSON.parse(attempt.question_order_json);
  const answerRows = await queryAll(db, 'SELECT * FROM ExamAnswers WHERE attempt_id = ?', [attempt.id]);
  const answerMap = new Map(answerRows.map((a) => [a.question_id, a]));
  const questionMap = await loadQuestionsMap(db, questionOrder);
  const cert = await queryOne(db, 'SELECT * FROM Certificates WHERE attempt_id = ?', [attempt.id]);

  const breakdown = questionOrder
    .map((qId, idx) => {
      const q = questionMap.get(qId);
      if (!q) return null;
      const ans = answerMap.get(qId);
      const fb = ans?.grading_feedback_json ? JSON.parse(ans.grading_feedback_json) : {};
      return {
        number: idx + 1,
        id: q.id,
        topic: q.topic,
        questionType: q.question_type,
        marks: Number(q.marks),
        marksAwarded: Number(ans?.marks_awarded ?? 0),
        isCorrect: Number(ans?.is_correct) === 1,
        prompt: q.prompt,
        status: fb.status ?? 'unanswered',
        explanation: q.explanation,
        testCaseA: fb.testCaseA ?? null,
        testCaseB: fb.testCaseB ?? null,
      };
    })
    .filter(Boolean);

  res.json({
    attemptId: attempt.id,
    examTitle: attempt.exam_title,
    candidateName: attempt.candidate_name_snapshot,
    startedAt: attempt.started_at,
    submittedAt: attempt.submitted_at,
    status: attempt.status,
    totalQuestions: attempt.total_questions,
    correctCount: attempt.correct_count,
    incorrectCount: attempt.incorrect_count,
    unansweredCount: attempt.unanswered_count,
    maxMarks: attempt.max_marks,
    scoreMarks: attempt.score_marks,
    percentage: attempt.percentage,
    passingPercentage: PASSING_PERCENTAGE,
    passed: Number(attempt.passed) === 1,
    timeConsumedSeconds: attempt.time_consumed_seconds,
    topicReport: attempt.topic_report_json ? JSON.parse(attempt.topic_report_json) : [],
    certificate: cert
      ? {
          id: cert.id,
          candidateName: cert.candidate_name,
          certificationTitle: cert.certification_title,
          scoreMarks: cert.score_marks,
          maxMarks: cert.max_marks,
          percentage: cert.percentage,
          issueDate: cert.issue_date,
          issuerName: cert.issuer_name,
          verificationCode: cert.verification_code,
          status: cert.status,
        }
      : null,
    breakdown,
  });
});

// ── Certificate record (no email/phone leaked) ───────────────────────────────
app.get('/api/certificates/:certificateId', async (req, res) => {
  const db = await ensureReady();
  const cert = await queryOne(db, 'SELECT * FROM Certificates WHERE id = ?', [req.params.certificateId]);
  if (!cert) return res.status(404).json({ error: 'Certificate not found.' });
  res.json({
    id: cert.id,
    candidateName: cert.candidate_name,
    certificationTitle: cert.certification_title,
    scoreMarks: cert.score_marks,
    maxMarks: cert.max_marks,
    percentage: cert.percentage,
    issueDate: cert.issue_date,
    issuerName: cert.issuer_name,
    verificationCode: cert.verification_code,
    status: cert.status,
  });
});

// ── Public verification route (STRICTLY NO email or phone exposed!) ──────────
app.get('/api/verify/:certificateId', async (req, res) => {
  const db = await ensureReady();
  const certId = req.params.certificateId;
  const cert = await queryOne(db, 'SELECT * FROM Certificates WHERE id = ?', [certId]);
  if (!cert) {
    return res.status(404).json({
      valid: false,
      status: 'not_found',
      certificateId: certId,
      message: 'No genuine certificate matches this Certificate ID.',
    });
  }

  await runSql(
    db,
    `INSERT INTO CertificateVerification (id, certificate_id, verification_code, checked_at, result_status)
     VALUES (?, ?, ?, ?, ?)`,
    [`ver_${crypto.randomUUID()}`, cert.id, cert.verification_code, new Date().toISOString(), cert.status],
  );
  await persistDb();

  return res.json({
    valid: cert.status === 'valid',
    status: cert.status,
    certificateId: cert.id,
    candidateName: cert.candidate_name,
    certificationTitle: cert.certification_title,
    issueDate: cert.issue_date,
    scoreMarks: cert.score_marks,
    maxMarks: cert.max_marks,
    percentage: cert.percentage,
    issuerName: cert.issuer_name,
    verificationCode: cert.verification_code,
    disclaimer:
      'Independent educational certificate issued by Structured Queries. Not government-accredited or university-affiliated.',
  });
});

// Explicit JSON 404 for unknown API routes in both standalone and serverless modes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// Serve production Vite build when run standalone (Vercel serves static files via CDN)
const serverDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(serverDir, '..', 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');
if (!process.env.VERCEL && fs.existsSync(distDir) && fs.existsSync(indexHtmlPath)) {
  const indexHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
  app.use(express.static(distDir, { dotfiles: 'allow' }));
  app.get('/{*splat}', (_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(indexHtml);
  });
}

// Global error handler (never expose internal stack traces in production)
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err?.message ?? err);
  const status = err?.message?.includes('CORS')
    ? 403
    : Number.isInteger(err?.status)
      ? err.status
      : 500;
  res.status(status).json({
    error: process.env.NODE_ENV === 'production' ? 'Request failed.' : err?.message ?? 'Internal server error.',
  });
});

const isDirectRun =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun && !process.env.VERCEL) {
  const PORT = Number(process.env.PORT ?? 4174);
  const HOST = process.env.HOST ?? '0.0.0.0';
  ensureReady()
    .then((db) => {
      app.listen(PORT, HOST, () => {
        console.log(`Certification API listening on http://${HOST}:${PORT} (dialect: ${db.dialect})`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize certification database:', err?.message ?? err);
      process.exitCode = 1;
    });
}

export { app };
export default app;
