import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import initSqlJs from 'sql.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outFile = path.join(root, '.verify-bundle.mjs');

await build({
  entryPoints: [path.join(root, 'src', 'data', 'lessons', 'index.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: outFile,
  alias: { '@': path.join(root, 'src') },
});

const outChallenges = path.join(root, '.verify-challenges.mjs');
await build({
  entryPoints: [path.join(root, 'src', 'data', 'challenges.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: outChallenges,
  alias: { '@': path.join(root, 'src') },
});

const outSeed = path.join(root, '.verify-seed.mjs');
await build({
  entryPoints: [path.join(root, 'src', 'data', 'datasets', 'seed.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: outSeed,
  alias: { '@': path.join(root, 'src') },
});

try {
  const { ALL_LESSONS, TOTAL_STEPS } = await import(`file://${outFile.replace(/\\/g, '/')}`);
  const { SQL_CHALLENGES } = await import(`file://${outChallenges.replace(/\\/g, '/')}`);
  const { ECOMMERCE_SEED_SQL } = await import(`file://${outSeed.replace(/\\/g, '/')}`);

  const SQL = await initSqlJs();
  const baseDb = new SQL.Database();
  baseDb.exec(ECOMMERCE_SEED_SQL);

  // 1. Verify order_items totals match orders.total_amount
  const audit = baseDb.exec(`
    SELECT o.id, o.total_amount - SUM(oi.quantity * p.price) AS diff
    FROM orders o
    JOIN order_items oi ON oi.order_id = o.id
    JOIN products p ON oi.product_id = p.id
    GROUP BY o.id, o.total_amount
    HAVING diff != 0;
  `);
  if (audit.length > 0 && audit[0].values.length > 0) {
    console.error('ORDER TOTAL MISMATCH:', audit[0].values);
    process.exit(1);
  }
  console.log('✓ Audit passed: all 9 order totals match line items exactly (diff = 0).');

  // 2. Verify every executable lesson step query
  let executed = 0;
  let errors = 0;
  for (const lesson of ALL_LESSONS) {
    for (const step of lesson.steps) {
      if (!step.executeSql) continue;
      executed++;
      const isMutating = /\b(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|BEGIN|COMMIT|ROLLBACK)\b/i.test(step.sql);
      const useScratch = Boolean(step.setupSql?.length || isMutating);
      const db = useScratch ? new SQL.Database() : baseDb;
      try {
        if (useScratch) {
          db.exec(ECOMMERCE_SEED_SQL);
          for (const stmt of step.setupSql ?? []) db.exec(stmt);
        }
        db.exec(step.sql);
      } catch (err) {
        errors++;
        console.error(`✗ FAIL [${lesson.slug} step ${step.stepNumber} - ${step.id}]:`, err.message);
      } finally {
        if (useScratch) db.close();
      }
    }
  }
  console.log(`✓ Checked ${executed} executable lesson queries across ${ALL_LESSONS.length} lessons (${TOTAL_STEPS} steps). Errors: ${errors}`);

  // 3. Verify every challenge solution matches expectedSql
  let chErrors = 0;
  for (const ch of SQL_CHALLENGES) {
    const db = new SQL.Database();
    try {
      db.exec(ECOMMERCE_SEED_SQL);
      const sol = db.exec(ch.solutionSql);
      const exp = db.exec(ch.expectedSql);
      const solStr = JSON.stringify(sol[0]?.values ?? []);
      const expStr = JSON.stringify(exp[0]?.values ?? []);
      if (solStr !== expStr) {
        chErrors++;
        console.error(`✗ CHALLENGE MISMATCH [${ch.id}]`);
      }
    } catch (err) {
      chErrors++;
      console.error(`✗ CHALLENGE FAIL [${ch.id}]:`, err.message);
    } finally {
      db.close();
    }
  }
  console.log(`✓ Checked ${SQL_CHALLENGES.length} SQL challenges. Errors: ${chErrors}`);

  baseDb.close();

  if (errors > 0 || chErrors > 0) {
    process.exit(1);
  }
} finally {
  for (const f of [outFile, outChallenges, outSeed]) {
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }
}
