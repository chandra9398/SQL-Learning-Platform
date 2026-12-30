import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, KeyRound, Link2, Play, Table2 } from 'lucide-react';
import { AppHeader } from '@/components/layout/AppHeader';
import { SchemaGraph } from '@/components/database/SchemaGraph';
import { TableSlab } from '@/components/database/TableSlab';
import {
  ECOMMERCE_SCHEMA_NAME,
  ECOMMERCE_TABLES,
  FK_COLORS,
  SCHEMA_BY_ID,
} from '@/data/schemas/ecommerce';
import { getAllTableSnapshots } from '@/engine/sql/sqliteEngine';
import { useAppStore } from '@/store/useAppStore';

export function TablePage() {
  const { t } = useTranslation('common');
  const { tableId } = useParams();
  const navigate = useNavigate();
  const setPendingPlaygroundSql = useAppStore((s) => s.setPendingPlaygroundSql);

  const numericId = Number(tableId ?? '1');
  const selectedSchema = SCHEMA_BY_ID[numericId] ?? ECOMMERCE_TABLES[0];

  const [snapshots, setSnapshots] = useState<
    Record<string, { columns: string[]; rows: (string | number | null)[][] }>
  >({});
  const [selectedColumn, setSelectedColumn] = useState<string | null>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | number | null>(null);

  useEffect(() => {
    let active = true;
    getAllTableSnapshots().then((snap) => {
      if (active) setSnapshots(snap);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setSelectedColumn(null);
    setSelectedRowId(null);
  }, [selectedSchema.id]);

  const currentData = snapshots[selectedSchema.name];

  // Find directly related records across foreign keys when a row is selected
  const relatedTables = (() => {
    if (selectedRowId === null || !currentData) return [];
    const results: { table: string; label: string; columns: string[]; rows: (string | number | null)[][] }[] = [];

    if (selectedSchema.name === 'customers' && snapshots.orders) {
      const idx = snapshots.orders.columns.indexOf('customer_id');
      const matched = snapshots.orders.rows.filter((r) => String(r[idx]) === String(selectedRowId));
      results.push({ table: 'orders', label: `orders where customer_id = ${selectedRowId}`, columns: snapshots.orders.columns, rows: matched });
    }
    if (selectedSchema.name === 'orders') {
      const row = currentData.rows.find((r) => String(r[0]) === String(selectedRowId));
      if (row && snapshots.customers) {
        const custId = row[currentData.columns.indexOf('customer_id')];
        const matched = snapshots.customers.rows.filter((r) => String(r[0]) === String(custId));
        results.push({ table: 'customers', label: `customers where id = ${custId}`, columns: snapshots.customers.columns, rows: matched });
      }
      if (snapshots.order_items) {
        const oiIdx = snapshots.order_items.columns.indexOf('order_id');
        const matched = snapshots.order_items.rows.filter((r) => String(r[oiIdx]) === String(selectedRowId));
        results.push({ table: 'order_items', label: `order_items where order_id = ${selectedRowId}`, columns: snapshots.order_items.columns, rows: matched });
      }
    }
    if (selectedSchema.name === 'products' && snapshots.order_items) {
      const pIdx = snapshots.order_items.columns.indexOf('product_id');
      const matched = snapshots.order_items.rows.filter((r) => String(r[pIdx]) === String(selectedRowId));
      results.push({ table: 'order_items', label: `order_items where product_id = ${selectedRowId}`, columns: snapshots.order_items.columns, rows: matched });
    }
    if (selectedSchema.name === 'order_items') {
      const row = currentData.rows.find((r) => String(r[0]) === String(selectedRowId));
      if (row && snapshots.orders && snapshots.products) {
        const oid = row[currentData.columns.indexOf('order_id')];
        const pid = row[currentData.columns.indexOf('product_id')];
        results.push({ table: 'orders', label: `orders where id = ${oid}`, columns: snapshots.orders.columns, rows: snapshots.orders.rows.filter((r) => String(r[0]) === String(oid)) });
        results.push({ table: 'products', label: `products where id = ${pid}`, columns: snapshots.products.columns, rows: snapshots.products.rows.filter((r) => String(r[0]) === String(pid)) });
      }
    }
    if (selectedSchema.name === 'employees' && snapshots.employees) {
      const mIdx = snapshots.employees.columns.indexOf('manager_id');
      const reports = snapshots.employees.rows.filter((r) => String(r[mIdx]) === String(selectedRowId));
      results.push({ table: 'employees', label: `direct reports (manager_id = ${selectedRowId})`, columns: snapshots.employees.columns, rows: reports });
    }
    return results;
  })();

  return (
    <div className="app-shell--page">
      <AppHeader />

      <div style={{ maxWidth: 1320, width: '100%', margin: '6px auto 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Header Bar */}
        <div
          className="sq-card"
          style={{
            padding: '16px 20px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)' }}>
              {t('tables.databaseLabel')} · <span style={{ fontFamily: 'var(--mono)', color: 'var(--accent-2)' }}>{ECOMMERCE_SCHEMA_NAME}</span>
            </div>
            <h1 style={{ margin: '3px 0 4px', fontSize: 22, fontWeight: 700, letterSpacing: '-0.03em' }}>
              {t('tables.title')}
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-2)' }}>
              {t('tables.subtitle')}
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Link to="/lessons/tables-rows-columns/1" className="sq-btn sq-btn--primary sq-btn--sm" style={{ textDecoration: 'none' }}>
              {t('tables.animatedLesson')} <ArrowRight size={14} />
            </Link>
            <button
              type="button"
              className="sq-btn sq-btn--sm"
              onClick={() => {
                setPendingPlaygroundSql(`SELECT *\nFROM ${selectedSchema.name};`);
                navigate('/practice');
              }}
            >
              <Play size={13} /> {t('tables.queryTable', { table: selectedSchema.name })}
            </button>
          </div>
        </div>

        {/* Table Switcher Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {ECOMMERCE_TABLES.map((tbl) => {
            const active = tbl.id === selectedSchema.id;
            return (
              <Link
                key={tbl.id}
                to={`/tables/${tbl.id}`}
                className={`sq-step-pill ${active ? 'is-active' : ''}`}
                style={{ textDecoration: 'none', height: 36, padding: '0 14px' }}
              >
                <span style={{ fontFamily: 'var(--mono)', opacity: 0.65 }}>{tbl.id}</span>
                <Table2 size={14} />
                <span style={{ fontFamily: 'var(--mono)' }}>{tbl.name}</span>
                <span
                  style={{
                    fontFamily: 'var(--mono)',
                    fontSize: 10.5,
                    opacity: 0.75,
                  }}
                >
                  ({tbl.rowCount})
                </span>
              </Link>
            );
          })}
        </div>

        {/* Interactive ER Diagram */}
        <section className="sq-card" style={{ padding: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, padding: '0 2px' }}>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>{t('tables.schemaGraph')}</div>
            <div style={{ display: 'flex', gap: 12, fontSize: 11.5, color: 'var(--muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <KeyRound size={12} style={{ color: 'var(--c-ink)' }} /> {t('tables.primaryKey')}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Link2 size={12} style={{ color: FK_COLORS[0] }} /> {t('tables.foreignKey')}
              </span>
            </div>
          </div>
          <SchemaGraph
            selectedTableId={selectedSchema.id}
            onSelectTable={(id) => navigate(`/tables/${id}`)}
          />
        </section>

        {/* Selected Table Inspector + Records */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          {/* Columns Schema Spec */}
          <section className="sq-card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--mono)', fontSize: 18, fontWeight: 700 }}>
                {selectedSchema.name}
              </h2>
              <span className="sq-count-badge">{selectedSchema.rowCount} rows</span>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--ink-2)' }}>
              {selectedSchema.description}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {selectedSchema.columns.map((col) => {
                const active = selectedColumn === col.name;
                return (
                  <button
                    key={col.name}
                    type="button"
                    onClick={() => setSelectedColumn(active ? null : col.name)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                      padding: '9px 11px',
                      borderRadius: 10,
                      border: `1.5px solid ${active ? 'var(--accent)' : 'var(--line)'}`,
                      background: active ? 'var(--accent-soft)' : 'var(--surface-2)',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 700 }}>
                        {col.primaryKey && <KeyRound size={12} style={{ color: 'var(--c-ink)' }} />}
                        {col.foreignKey && (
                          <Link2 size={12} style={{ color: FK_COLORS[col.foreignKey.colorIndex % FK_COLORS.length] }} />
                        )}
                        {col.name}
                      </span>
                      <div style={{ display: 'inline-flex', gap: 5 }}>
                        {col.primaryKey && <span className="sq-tag sq-tag--change">PK</span>}
                        {col.foreignKey && (
                          <span
                            className="sq-tag"
                            style={{
                              background: 'var(--surface)',
                              color: FK_COLORS[col.foreignKey.colorIndex % FK_COLORS.length],
                              border: `1px solid ${FK_COLORS[col.foreignKey.colorIndex % FK_COLORS.length]}`,
                            }}
                          >
                            FK → {col.foreignKey.table}.{col.foreignKey.column}
                          </span>
                        )}
                        <span className="sq-kbd">{col.type}</span>
                      </div>
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--ink-2)' }}>{col.description}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Interactive Sample Records */}
          <section className="sq-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 4 }}>
                {t('tables.sampleRecords')}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                {selectedRowId !== null
                  ? t('tables.focusedRow', { id: selectedRowId })
                  : t('tables.clickRowHint')}
              </div>
            </div>

            {currentData && (
              <TableSlab
                tableName={selectedSchema.name}
                columns={currentData.columns}
                rows={currentData.rows}
                selectedColumn={selectedColumn}
                onSelectColumn={(col) => setSelectedColumn(selectedColumn === col ? null : col)}
                selectedRowId={selectedRowId}
                onSelectRow={(id) => setSelectedRowId(selectedRowId === id ? null : id)}
                exactColumnNames
              />
            )}

            {selectedRowId !== null && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 6, borderTop: '1px solid var(--line)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--accent-2)' }}>
                  {t('tables.relatedRecords')}
                </div>
                {relatedTables.map((rel) => (
                  <div key={rel.label} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--ink-2)' }}>
                      {rel.label} ({rel.rows.length} match{rel.rows.length === 1 ? '' : 'es'})
                    </div>
                    {rel.rows.length > 0 ? (
                      <TableSlab tableName={rel.table} columns={rel.columns} rows={rel.rows} compact />
                    ) : (
                      <div style={{ padding: '10px 12px', borderRadius: 9, background: 'var(--surface-2)', fontSize: 12, color: 'var(--muted)' }}>
                        No linked rows found.
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
