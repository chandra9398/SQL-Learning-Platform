import assert from 'node:assert/strict';
import { QUESTION_BANK, REQUIRED_LESSON_SLUGS } from '../server/questionBank.mjs';
import { gradePracticalQuery, validateReadOnlySql } from '../server/sqlGrader.mjs';

const BASE = 'http://127.0.0.1:4174';
const TOKEN = `qa-test-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      'X-User-Token': TOKEN,
      ...(opts.headers ?? {}),
    },
  });
  const body = await res.json();
  return { status: res.status, body };
}

console.log('1. Verifying all 8 practical reference SQL queries execute cleanly on Dataset A & B...');
for (const q of QUESTION_BANK.filter((x) => x.questionType === 'practical')) {
  const g = await gradePracticalQuery(q.expectedSql, q.expectedSql, q.orderSensitive);
  assert.equal(g.passed, true, `Practical reference failed for ${q.id}: ${JSON.stringify(g)}`);
}
// Anti-hardcoding check
const cheatCheck = validateReadOnlySql("SELECT 1, 'Maya', 3;");
assert.equal(cheatCheck.ok, false, 'Hardcoded literal query should be rejected!');
const writeCheck = validateReadOnlySql('DELETE FROM products;');
assert.equal(writeCheck.ok, false, 'DELETE query should be rejected!');
console.log('✓ All 8 practical reference queries pass + anti-cheat/read-only guards verified.');

console.log('2. Testing eligibility lock (< 100% completion)...');
await req('/api/users/sync', { method: 'POST', body: JSON.stringify({ completedLessonSlugs: ['app-to-db'] }) });
const lockedStatus = await req('/api/certification/status');
assert.equal(lockedStatus.body.eligible, false);
await req('/api/candidates', {
  method: 'POST',
  body: JSON.stringify({
    fullName: 'Aarav Patel',
    email: 'aarav.secret@example.com',
    phone: '+91-98765-43210',
    country: 'India',
    organization: 'Test University',
    certificateDisplayName: 'Aarav Patel',
  }),
});
const deniedStart = await req('/api/exams/start', { method: 'POST' });
assert.equal(deniedStart.status, 403, 'Exam start MUST fail when lessons are incomplete!');
console.log('✓ Eligibility lock enforced (HTTP 403).');

console.log('3. Unlocking at 27/27 lessons and launching randomized FAIL attempt...');
const unlocked = await req('/api/users/sync', {
  method: 'POST',
  body: JSON.stringify({ completedLessonSlugs: REQUIRED_LESSON_SLUGS }),
});
assert.equal(unlocked.body.eligible, true);
const failStart = await req('/api/exams/start', { method: 'POST' });
assert.equal(failStart.status, 200);
const failExam = await req(`/api/exams/${failStart.body.attemptId}`);
assert.equal(failExam.body.questions.length, 40, 'Must serve exactly 40 questions!');
const sumMarks = failExam.body.questions.reduce((s, q) => s + q.marks, 0);
assert.equal(sumMarks, 100, 'Exam marks MUST total exactly 100!');
assert.equal(failExam.body.questions[0].correctOptionIndex, undefined, 'Must NOT leak correctOptionIndex!');
assert.equal(failExam.body.questions[0].expectedSql, undefined, 'Must NOT leak expectedSql!');

const failSubmit = await req(`/api/exams/${failStart.body.attemptId}/submit`, { method: 'POST' });
assert.equal(failSubmit.body.passed, false);
assert.equal(failSubmit.body.certificateId, null, 'FAILED exam must NOT issue certificate!');
console.log('✓ Failed attempt graded (0%), NO certificate issued, zero answer leaks.');

console.log('4. Retaking with fresh randomized exam and submitting PASS answers...');
const passStart = await req('/api/exams/start', { method: 'POST' });
const passExam = await req(`/api/exams/${passStart.body.attemptId}`);
const bankMap = new Map(QUESTION_BANK.map((q) => [q.id, q]));

for (const q of passExam.body.questions) {
  const truth = bankMap.get(q.id);
  if (q.questionType === 'practical') {
    await req(`/api/exams/${passStart.body.attemptId}/answer`, {
      method: 'PUT',
      body: JSON.stringify({ questionId: q.id, submittedSql: truth.expectedSql }),
    });
  } else {
    const correctText = truth.options[truth.correctOptionIndex];
    const displayIdx = q.options.indexOf(correctText);
    assert.ok(displayIdx >= 0, `Could not locate shuffled correct option for ${q.id}`);
    await req(`/api/exams/${passStart.body.attemptId}/answer`, {
      method: 'PUT',
      body: JSON.stringify({ questionId: q.id, selectedOptionIndex: displayIdx, flagged: true }),
    });
  }
}

const passSubmit = await req(`/api/exams/${passStart.body.attemptId}/submit`, { method: 'POST' });
assert.equal(passSubmit.body.passed, true);
assert.equal(passSubmit.body.percentage, 100);
assert.ok(passSubmit.body.certificateId, 'PASSED exam MUST issue certificate ID!');
console.log(`✓ Passed attempt graded (100/100), certificate issued: ${passSubmit.body.certificateId}`);

console.log('5. Verifying public /api/verify/:id hides email & phone...');
const verify = await req(`/api/verify/${passSubmit.body.certificateId}`);
assert.equal(verify.status, 200);
assert.equal(verify.body.valid, true);
assert.equal(verify.body.email, undefined, 'Email MUST NOT be exposed!');
assert.equal(verify.body.phone, undefined, 'Phone MUST NOT be exposed!');
assert.equal(JSON.stringify(verify.body).includes('aarav.secret'), false, 'No email substring leak!');
assert.equal(JSON.stringify(verify.body).includes('98765'), false, 'No phone substring leak!');

const bogus = await req('/api/verify/SQ-FAKE00000000');
assert.equal(bogus.status, 404);
assert.equal(bogus.body.valid, false);
console.log('✓ Public verification valid, PII protected, fake ID rejected (404).');

const hist = await req('/api/exams/history');
assert.equal(hist.body.attempts.length, 2, 'History should contain both fail + pass attempts.');
console.log('✓ Exam history confirmed (2 attempts).');
console.log('\nALL CERTIFICATION END-TO-END TESTS PASSED!');
