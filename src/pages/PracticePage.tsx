import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { History, Play, RotateCcw, Table2 } from 'lucide-react';
import { AppHeader } from '@/components/layout/AppHeader';
import { SqlPlaygroundEditor } from '@/components/sql-editor/SqlPlaygroundEditor';
import { ECOMMERCE_TABLES } from '@/data/schemas/ecommerce';
import { resetPlaygroundDb, runPlaygroundQuery } from '@/engine/sql/sqliteEngine';
import { useAppStore } from '@/store/useAppStore';
import type { SqlQueryResult } from '@/types';

const PRESETS = [
  {
    label: 'Customer orders JOIN',
    sql: `SELECT c.name, o.id AS order_id, o.order_date, o.total_amount, o.status\nFROM customers c\nINNER JOIN orders o ON c.id = o.customer_id\nORDER BY o.total_amount DESC;`,
  },
  {
    label: 'Unsold products (LEFT JOIN)',
    sql: `SELECT p.id, p.name, p.category, p.price\nFROM products p\nLEFT JOIN order_items oi ON p.id = oi.product_id\nWHERE oi.id IS NULL;`,
  },
  {
    label: 'Category revenue (CTE)',
    sql: `WITH lines AS (\n  SELECT p.category, oi.quantity * p.price AS amount\n  FROM order_items oi\n  JOIN products p ON oi.product_id = p.id\n  JOIN orders o ON oi.order_id = o.id\n  WHERE o.status != 'cancelled'\n)\nSELECT category, SUM(amount) AS revenue\nFROM lines\nGROUP BY category\nORDER BY revenue DESC;`,
  },
  {
    label: 'Window ranking',
    sql: `SELECT category, name, price,\n  ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC) AS rank_in_cat\nFROM products\nORDER BY category, rank_in_cat;`,
  },
  {
    label: 'Recursive org chart',
    sql: `WITH RECURSIVE org AS (\n  SELECT id, name, role, 0 AS depth, name AS path\n  FROM employees WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.id, e.name, e.role, o.depth + 1, o.path || ' → ' || e.name\n  FROM employees e JOIN org o ON e.manager_id = o.id\n)\nSELECT * FROM org ORDER BY depth, id;`,
  },
];

export function PracticePage() {
  const { t } = useTranslation('common');
  const pendingSql = useAppStore((s) => s.pendingPlaygroundSql);
  const setPendingSql = useAppStore((s) => s.setPendingPlaygroundSql);
  const pushToast = useAppStore((s) => s.pushToast);

  const [sql, setSql] = useState<string>(pendingSql ?? PRESETS[0].sql);
  const [result, setResult] = useState<SqlQueryResult | null>(null);
  const [showPlan, setShowPlan] = useState(true);
  const [history, setHistory] = useState<string[]>([]);

  const execute = async (queryText = sql) => {
    const res = await runPlaygroundQuery(queryText, true);
    setResult(res);
    if (!res.error) {
      setHistory((h) => [queryText, ...h.filter((x) => x !== queryText)].slice(0, 6));
    }
  };

  useEffect(() => {
    if (pendingSql) {
      setSql(pendingSql);
      setPendingSql(null);
      execute(pendingSql);
    } else {
      execute(PRESETS[0].sql);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="app-shell--page">
      <AppHeader />

      <div className="sq-practice-grid" style={{ maxWidth: 1320, width: '100%', margin: '6px auto 0' }}>
        {/* Schema Reference Sidebar */}
        <aside className="sq-card" style={{ padding: 14, alignSelf: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)' }}>
              {t('practice.schemaHeading')}
            </div>
            <a href="#sql-lab-editor" className="sq-btn sq-btn--sm sq-mobile-jump" style={{ height: 26, fontSize: 11, textDecoration: 'none' }}>
              {t('practice.jumpToEditor')} ↓
            </a>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {ECOMMERCE_TABLES.map((tbl) => (
              <div key={tbl.name} style={{ borderRadius: 10, border: '1px solid var(--line)', background: 'var(--surface-2)', padding: 9 }}>
                <button
                  type="button"
                  onClick={() => {
                    const q = `SELECT * FROM ${tbl.name};`;
                    setSql(q);
                    execute(q);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    border: 'none',
                    background: 'transparent',
                    padding: 0,
                    cursor: 'pointer',
                    fontFamily: 'var(--mono)',
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: 'var(--ink)',
                    marginBottom: 5,
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Table2 size={13} style={{ color: tbl.tone === 'b' ? 'var(--b)' : tbl.tone === 'c' ? 'var(--c)' : 'var(--a)' }} />
                    {tbl.name}
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--muted)' }}>{tbl.rowCount}</span>
                </button>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {tbl.columns.map((c) => (
                    <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-2)' }}>
                      <span>{c.name}</span>
                      <span style={{ color: 'var(--muted)' }}>{c.type}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Main Editor & Results */}
        <main id="sql-lab-editor" style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <section className="sq-card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
              <div>
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.025em' }}>
                  {t('practice.title')}
                </h1>
                <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--muted)' }}>
                  {t('practice.subtitle')}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="sq-btn sq-btn--sm"
                  onClick={async () => {
                    await resetPlaygroundDb();
                    pushToast(t('practice.resetSuccess'), 'ok');
                    execute('SELECT * FROM products;');
                  }}
                >
                  <RotateCcw size={13} /> {t('practice.resetDb')}
                </button>
                <button
                  type="button"
                  className="sq-btn sq-btn--primary sq-btn--sm"
                  onClick={() => execute()}
                >
                  <Play size={13} /> {t('practice.executeQuery')}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="sq-step-pill"
                  onClick={() => {
                    setSql(p.sql);
                    execute(p.sql);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <SqlPlaygroundEditor value={sql} onChange={setSql} onRun={() => execute()} height={210} />
          </section>

          {/* Query Results */}
          <section className="sq-card" style={{ overflow: 'hidden' }}>
            <div className="sq-card-head">
              <span>{t('practice.queryOutput')}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 500, color: 'var(--ink-2)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={showPlan}
                    onChange={(e) => setShowPlan(e.target.checked)}
                    style={{ accentColor: 'var(--accent)' }}
                  />
                  {t('practice.showPlan')}
                </label>
                {result && !result.error && (
                  <>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)' }}>
                      {result.executionMs} ms
                    </span>
                    <span className="sq-count-badge">{result.rowCount} rows</span>
                  </>
                )}
              </div>
            </div>

            {result?.error ? (
              <div style={{ padding: 14, background: 'var(--warn-soft)', color: 'var(--warn)', fontFamily: 'var(--mono)', fontSize: 12.5 }}>
                {result.error}
              </div>
            ) : result && result.columns.length > 0 ? (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--mono)', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--line)' }}>
                      {result.columns.map((c) => (
                        <th key={c} style={{ textAlign: 'left', padding: '9px 12px', fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--muted)' }}>
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--line)' }}>
                        {row.map((val, cIdx) => (
                          <td
                            key={cIdx}
                            style={{
                              padding: '8px 12px',
                              color: val === null ? 'var(--null)' : 'var(--ink)',
                              fontStyle: val === null ? 'italic' : 'normal',
                            }}
                          >
                            {val === null ? 'NULL' : String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ padding: 20, fontSize: 13, color: 'var(--muted)' }}>
                Run a query to inspect results.
              </div>
            )}

            {showPlan && result?.plan && result.plan.length > 0 && (
              <div style={{ padding: '12px 14px', borderTop: '1px solid var(--line)', background: 'var(--surface-2)' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 6 }}>
                  EXPLAIN QUERY PLAN
                </div>
                {result.plan.map((p) => (
                  <div key={p.id} style={{ fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--ink-2)', padding: '2px 0' }}>
                    • {p.detail}
                  </div>
                ))}
              </div>
            )}
          </section>

          {history.length > 0 && (
            <section className="sq-card" style={{ padding: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 8 }}>
                <History size={13} /> Recent Queries
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {history.map((h, i) => (
                  <button
                    key={i}
                    type="button"
                    className="sq-step-pill"
                    style={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis' }}
                    onClick={() => {
                      setSql(h);
                      execute(h);
                    }}
                  >
                    <span style={{ fontFamily: 'var(--mono)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {h.replace(/\s+/g, ' ').slice(0, 42)}…
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
