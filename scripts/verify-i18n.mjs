import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { QUESTION_BANK } from '../server/questionBank.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const locales = ['en', 'te', 'hi', 'ta', 'kn', 'ml'];

function readJson(locale, ns) {
  return JSON.parse(fs.readFileSync(path.join(root, 'src', 'locales', locale, `${ns}.json`), 'utf-8'));
}

function flatKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flatKeys(v, next));
    } else {
      keys.push(next);
    }
  }
  return keys.sort();
}

let failures = 0;

// 1. Key parity across all 6 languages for common, certificates, exams (UI keys)
for (const ns of ['common', 'certificates']) {
  const enKeys = flatKeys(readJson('en', ns));
  for (const loc of locales.slice(1)) {
    const locKeys = flatKeys(readJson(loc, ns));
    const missing = enKeys.filter((k) => !locKeys.includes(k));
    if (missing.length > 0) {
      failures++;
      console.error(`✗ Missing ${missing.length} key(s) in ${loc}/${ns}.json:`, missing);
    }
  }
  console.log(`✓ ${ns}.json key parity checked across 6 languages (${enKeys.length} keys each).`);
}

// 2. exams.json UI parity (excluding dynamic `questions` dict)
const enExam = readJson('en', 'exams');
const { questions: _unused, ...enExamUi } = enExam;
const enExamUiKeys = flatKeys(enExamUi);
for (const loc of locales.slice(1)) {
  const { questions: _q, ...locUi } = readJson(loc, 'exams');
  const locKeys = flatKeys(locUi);
  const missing = enExamUiKeys.filter((k) => !locKeys.includes(k));
  if (missing.length > 0) {
    failures++;
    console.error(`✗ Missing ${missing.length} UI key(s) in ${loc}/exams.json:`, missing);
  }
}
console.log(`✓ exams.json UI parity checked across 6 languages (${enExamUiKeys.length} UI keys each).`);

// 3. Verify 100% Telugu coverage of ALL 50 exam questions & options
const teQuestions = readJson('te', 'exams').questions ?? {};
let qMissing = 0;
for (const q of QUESTION_BANK) {
  const tq = teQuestions[q.id];
  if (!tq || !tq.prompt || !tq.explanation) {
    qMissing++;
    console.error(`✗ Missing Telugu prompt/explanation for question ${q.id}`);
  } else if (q.options && (!Array.isArray(tq.options) || tq.options.length !== q.options.length)) {
    qMissing++;
    console.error(`✗ Telugu option count mismatch for question ${q.id}`);
  }
}
if (qMissing > 0) failures += qMissing;
else console.log(`✓ 100% Telugu coverage verified for all ${QUESTION_BANK.length}/${QUESTION_BANK.length} exam questions & option lists.`);

// 4. Verify lessons.json chapters & lessons parity across 6 languages + 100% Telugu steps
const bundlePath = path.join(root, '.verify-lessons-i18n.mjs');
await build({
  entryPoints: [path.join(root, 'src', 'data', 'lessons', 'index.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: bundlePath,
  alias: { '@': path.join(root, 'src') },
});

try {
  const { ALL_LESSONS } = await import(`file://${bundlePath.replace(/\\/g, '/')}`);
  const enLessonKeys = flatKeys({ chapters: readJson('en', 'lessons').chapters, lessons: readJson('en', 'lessons').lessons });
  for (const loc of locales.slice(1)) {
    const lData = readJson(loc, 'lessons');
    const locKeys = flatKeys({ chapters: lData.chapters, lessons: lData.lessons });
    const missing = enLessonKeys.filter((k) => !locKeys.includes(k));
    if (missing.length > 0) {
      failures++;
      console.error(`✗ Missing ${missing.length} chapter/lesson key(s) in ${loc}/lessons.json:`, missing);
    }
  }
  console.log(`✓ lessons.json chapters & lesson titles/summaries parity verified across 6 languages (${enLessonKeys.length} keys each).`);

  const teSteps = readJson('te', 'lessons').steps ?? {};
  let totalSteps = 0;
  let missingSteps = 0;
  for (const lesson of ALL_LESSONS) {
    for (const step of lesson.steps) {
      totalSteps++;
      const ts = teSteps[step.id];
      if (!ts || !ts.title || !ts.shortLabel || !Array.isArray(ts.prose) || ts.prose.length === 0) {
        missingSteps++;
        console.error(`✗ Missing Telugu step translation for ${lesson.slug} -> ${step.id}`);
      }
    }
  }
  if (missingSteps > 0) failures += missingSteps;
  else console.log(`✓ 100% Telugu coverage verified for all ${totalSteps}/${totalSteps} guided lesson steps.`);
} finally {
  if (fs.existsSync(bundlePath)) fs.unlinkSync(bundlePath);
}

if (failures > 0) {
  console.error(`\ni18n verification failed with ${failures} issue(s).`);
  process.exit(1);
}
console.log('\nALL MULTILINGUAL I18N CHECKS PASSED!');
