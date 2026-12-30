import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FK_COLORS, SCHEMA_BY_NAME } from '@/data/schemas/ecommerce';
import { TableSlab } from '@/components/database/TableSlab';
import { BTreeViz } from '@/components/database/BTreeViz';
import { ResultSlab } from '@/components/query-results/ResultSlab';
import { AppPreviewSlab } from '@/components/application-preview/AppPreviewSlab';
import { CourseDrawer } from '@/components/layout/CourseDrawer';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useAppStore } from '@/store/useAppStore';
import type { ProvenanceToken } from '@/engine/visualization/provenance';
import type { Chapter, Lesson, LessonStep, SqlQueryResult } from '@/types';

interface FlowCanvasProps {
  chapter: Chapter;
  lesson: Lesson;
  step: LessonStep;
  tableData: Record<string, { columns: string[]; rows: (string | number | null)[][] }>;
  result: SqlQueryResult | null;
  hover: ProvenanceToken | null;
  onHoverRow: (token: ProvenanceToken | null) => void;
  replayKey: number;
  autoplaying: boolean;
  onToggleAutoplay: () => void;
  onReplay: () => void;
  resetSignal: number;
}

interface LinkLine {
  id: string;
  d: string;
  color: string;
  dashed?: boolean;
  isRel?: boolean;
}

export function FlowCanvas({
  chapter,
  lesson,
  step,
  tableData,
  result,
  hover,
  onHoverRow,
  replayKey,
  autoplaying,
  onToggleAutoplay,
  onReplay,
  resetSignal,
}: FlowCanvasProps) {
  const { t } = useTranslation(['common', 'lessons']);
  const drawerOpen = useAppStore((s) => s.drawerOpen);
  const setDrawerOpen = useAppStore((s) => s.setDrawerOpen);
  const pinSetting = useAppStore((s) => s.settings.pinSidebar);
  const isWideDesktop = useMediaQuery('(min-width: 1281px)');
  const pinSidebar = pinSetting && isWideDesktop;

  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 0.9 });
  const dragRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);
  const [links, setLinks] = useState<LinkLine[]>([]);

  const registerRowEl = useCallback((key: string, el: HTMLDivElement | null) => {
    rowRefs.current[key] = el;
  }, []);

  const fitCanvas = useCallback(() => {
    const vp = viewportRef.current;
    const st = stageRef.current;
    if (!vp || !st) return;
    const vpW = vp.clientWidth;
    const vpH = vp.clientHeight;
    const stW = st.offsetWidth || st.scrollWidth || 1080;
    const stH = st.offsetHeight || st.scrollHeight || 520;
    const padX = vpW < 500 ? 18 : 34;
    const padTop = 58;
    const padBottom = vpW < 500 ? 52 : 48;
    const availW = Math.max(120, vpW - padX * 2);
    const availH = Math.max(120, vpH - padTop - padBottom);
    const scale = Math.min(1, Math.max(0.28, Math.min(availW / stW, availH / stH)));
    const x = (vpW - stW * scale) / 2;
    const y = padTop + Math.max(0, (availH - stH * scale) / 2);
    setTransform({ x, y, scale: Number(scale.toFixed(3)) });
  }, []);

  useEffect(() => {
    const vp = viewportRef.current;
    const st = stageRef.current;
    const raf = window.requestAnimationFrame(fitCanvas);
    const ro = new ResizeObserver(() => fitCanvas());
    if (vp) ro.observe(vp);
    if (st) ro.observe(st);
    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [fitCanvas, step.id, resetSignal, pinSidebar, result, tableData]);

  // Measure FK link arrows between visible DB rows in stage-local coordinates
  useEffect(() => {
    const compute = () => {
      const stage = stageRef.current;
      if (!stage) return;
      const stageRect = stage.getBoundingClientRect();
      const s = transform.scale || 1;
      const lines: LinkLine[] = [];

      const relPt = (el: HTMLElement, side: 'left' | 'right') => {
        const r = el.getBoundingClientRect();
        return {
          x: ((side === 'right' ? r.right : r.left) - stageRect.left) / s,
          y: (r.top + r.height / 2 - stageRect.top) / s,
        };
      };

      if (step.showFkLinks) {
        const pairs: { child: string; fkCol: string; parent: string; colorIdx: number }[] = [
          { child: 'orders', fkCol: 'customer_id', parent: 'customers', colorIdx: 0 },
          { child: 'order_items', fkCol: 'order_id', parent: 'orders', colorIdx: 1 },
          { child: 'order_items', fkCol: 'product_id', parent: 'products', colorIdx: 2 },
        ];
        for (const pair of pairs) {
          if (!step.tables.includes(pair.child) || !step.tables.includes(pair.parent)) continue;
          const childData = tableData[pair.child];
          if (!childData) continue;
          const fkIdx = childData.columns.indexOf(pair.fkCol);
          const idIdx = childData.columns.indexOf('id');
          if (fkIdx < 0) continue;
          const color = FK_COLORS[pair.colorIdx % FK_COLORS.length];

          childData.rows.forEach((row) => {
            const cId = String(row[idIdx >= 0 ? idIdx : 0]);
            const pId = String(row[fkIdx]);
            const childEl = rowRefs.current[`db:${pair.child}:${cId}`];
            const parentEl = rowRefs.current[`db:${pair.parent}:${pId}`];
            if (!childEl || !parentEl) return;
            const cRect = childEl.getBoundingClientRect();
            const pRect = parentEl.getBoundingClientRect();
            const parentLeftOfChild = pRect.left < cRect.left;
            const a = relPt(parentEl, parentLeftOfChild ? 'right' : 'left');
            const b = relPt(childEl, parentLeftOfChild ? 'left' : 'right');
            const dx = Math.max(24, Math.abs(b.x - a.x) * 0.48);
            const c1x = parentLeftOfChild ? a.x + dx : a.x - dx;
            const c2x = parentLeftOfChild ? b.x - dx : b.x + dx;
            const isRel =
              hover?.source === 'db' &&
              ((hover.table === pair.parent && String(hover.keyValue) === pId) ||
                (hover.table === pair.child && String(hover.keyValue) === cId));
            lines.push({
              id: `fk-${pair.child}-${cId}-${pair.parent}-${pId}`,
              d: `M ${a.x} ${a.y} C ${c1x} ${a.y}, ${c2x} ${b.y}, ${b.x} ${b.y}`,
              color,
              isRel,
            });
          });
        }
      }

      // Dynamic hover trace line from result row -> app tile
      if (hover && result && !result.error) {
        const resIdx =
          hover.resultIndex !== undefined
            ? hover.resultIndex
            : result.rows.findIndex((r) => {
                if (step.traceColumn && step.traceColumn.table === hover.table) {
                  const ci = result.columns.indexOf(step.traceColumn.resultCol);
                  return ci >= 0 && String(r[ci]) === String(hover.keyValue);
                }
                if (step.traceColumnB && step.traceColumnB.table === hover.table) {
                  const ci = result.columns.indexOf(step.traceColumnB.resultCol);
                  return ci >= 0 && String(r[ci]) === String(hover.keyValue);
                }
                const idCi = result.columns.indexOf('id');
                return idCi >= 0 && String(r[idCi]) === String(hover.keyValue);
              });

        if (resIdx >= 0) {
          const resEl = rowRefs.current[`res:${resIdx}`];
          const appEl = rowRefs.current[`app:${resIdx}`];
          if (resEl && appEl) {
            const p1 = relPt(resEl, 'right');
            const p2 = relPt(appEl, 'left');
            const dx = Math.max(24, Math.abs(p2.x - p1.x) * 0.48);
            lines.push({
              id: `trace-res-app-${resIdx}`,
              d: `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`,
              color: 'var(--accent)',
              dashed: true,
              isRel: true,
            });
          }
          // DB -> result line
          const tblName = step.traceColumn?.table ?? step.tables[0];
          const dbCol = step.traceColumn?.dbCol ?? 'id';
          const resCol = step.traceColumn?.resultCol ?? 'id';
          const colIdx = result.columns.indexOf(resCol);
          const td = tableData[tblName];
          if (resEl && td && colIdx >= 0) {
            const targetVal = String(result.rows[resIdx][colIdx]);
            const dbIdx = td.columns.indexOf(dbCol);
            const dbRow = td.rows.find((r) => String(r[dbIdx >= 0 ? dbIdx : 0]) === targetVal);
            if (dbRow) {
              const dbKey = String(dbRow[td.columns.indexOf('id') >= 0 ? td.columns.indexOf('id') : 0]);
              const dbEl = rowRefs.current[`db:${tblName}:${dbKey}`];
              if (dbEl) {
                const a = relPt(dbEl, 'right');
                const b = relPt(resEl, 'left');
                const dx = Math.max(24, Math.abs(b.x - a.x) * 0.48);
                lines.push({
                  id: `trace-db-res-${resIdx}`,
                  d: `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`,
                  color: 'var(--accent)',
                  dashed: true,
                  isRel: true,
                });
              }
            }
          }
        }
      }

      setLinks(lines);
    };

    const raf = window.requestAnimationFrame(compute);
    return () => window.cancelAnimationFrame(raf);
  }, [step, tableData, result, hover, transform.scale, replayKey]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('.sq-drawer') || target.closest('.sq-hud-br')) {
      return;
    }
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: transform.x,
      originY: transform.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setTransform((prev) => ({
      ...prev,
      x: dragRef.current!.originX + (e.clientX - dragRef.current!.startX),
      y: dragRef.current!.originY + (e.clientY - dragRef.current!.startY),
    }));
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.target instanceof HTMLElement && e.target.closest('.sq-drawer')) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    setTransform((prev) => ({
      ...prev,
      scale: Number(Math.min(1.6, Math.max(0.4, prev.scale * factor)).toFixed(3)),
    }));
  };

  const calloutFor = (zone: 'db' | 'res' | 'ui') =>
    step.callouts?.find((c) => c.zone === zone);

  return (
    <div
      ref={viewportRef}
      className={`sq-canvas-viewport ${hover ? 'is-hovering' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onWheel={onWheel}
      onDoubleClick={fitCanvas}
      style={{
        backgroundPosition: `${transform.x}px ${transform.y}px`,
      }}
    >
      {/* Course Pill */}
      {!pinSidebar && (
        <button
          type="button"
          className="sq-course-pill"
          onClick={() => setDrawerOpen(!drawerOpen)}
          aria-expanded={drawerOpen}
          title="Open course curriculum"
        >
          <span className="sq-cp-num">{chapter.number}</span>
          <span className="sq-cp-ch">{t(`lessons:chapters.${chapter.id}.title`, { defaultValue: chapter.title })}</span>
          <ChevronRight size={14} style={{ color: 'var(--faint)', flexShrink: 0 }} />
          <span className="sq-cp-title">{t(`lessons:lessons.${lesson.slug}.title`, { defaultValue: lesson.title })}</span>
        </button>
      )}

      {!pinSidebar && <CourseDrawer currentSlug={lesson.slug} />}

      {/* Legend (top-right) */}
      <div className="sq-hud-tr">
        {step.tables.slice(0, 3).map((tbl) => {
          const schema = SCHEMA_BY_NAME[tbl];
          const color =
            schema?.tone === 'b'
              ? 'var(--b)'
              : schema?.tone === 'c'
                ? 'var(--c)'
                : 'var(--a)';
          return (
            <span key={tbl} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: color }} />
              <span style={{ fontFamily: 'var(--mono)' }}>{tbl}</span>
            </span>
          );
        })}
      </div>

      {/* Stage World */}
      <div
        key={`${step.id}-${replayKey}`}
        ref={stageRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          transformOrigin: '0 0',
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
          transition: dragRef.current ? 'none' : 'transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 34,
          padding: '10px 18px 20px',
          width: 'max-content',
        }}
      >
        {/* SVG Overlay for FK & provenance links */}
        <svg
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            overflow: 'visible',
            pointerEvents: 'none',
            zIndex: 5,
          }}
        >
          {links.map((lk) => (
            <path
              key={lk.id}
              d={lk.d}
              stroke={lk.color}
              strokeWidth={lk.isRel ? 2.5 : 1.5}
              strokeOpacity={lk.isRel ? 0.95 : 0.45}
              className={`sq-link ${lk.dashed ? 'sq-link--feed' : ''} ${lk.isRel ? 'is-rel sq-link--hover' : ''}`}
            />
          ))}
        </svg>

        {/* ZONE 1: DATABASE */}
        <div className="sq-zone" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <span className="sq-zone-label">{t('common:canvas.zoneDatabase')}</span>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              flexWrap: step.tables.length > 2 ? 'wrap' : 'nowrap',
              gap: 26,
              maxWidth: step.tables.length > 2 ? 700 : undefined,
            }}
          >
            {step.tables.map((tbl) => {
              const td = tableData[tbl];
              if (!td) return null;
              return (
                <TableSlab
                  key={tbl}
                  tableName={tbl}
                  columns={td.columns}
                  rows={td.rows}
                  step={step}
                  result={result}
                  hover={hover}
                  onHoverRow={onHoverRow}
                  registerRowEl={registerRowEl}
                  compact={step.tables.length > 1}
                />
              );
            })}
          </div>
          {step.btree && <BTreeViz config={step.btree} />}
          {calloutFor('db') && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <span
                className={`sq-callout ${
                  calloutFor('db')!.tone === 'ok'
                    ? 'sq-callout--ok'
                    : calloutFor('db')!.tone === 'warn'
                      ? 'sq-callout--warn'
                      : calloutFor('db')!.tone === 'c'
                        ? 'sq-callout--c'
                        : ''
                }`}
              >
                {calloutFor('db')!.text}
              </span>
            </div>
          )}
        </div>

        {/* Connector arrow DB -> RESULT */}
        <div style={{ alignSelf: 'center', margin: '0 -24px', zIndex: 2, pointerEvents: 'none' }}>
          <svg width="34" height="24" viewBox="0 0 34 24">
            <path
              d="M 2 12 L 28 12"
              stroke="var(--accent)"
              strokeWidth="2"
              className={step.executeSql ? 'sq-link--feed' : undefined}
              strokeOpacity={step.executeSql ? 0.9 : 0.35}
            />
            <polygon
              points="26,7 34,12 26,17"
              fill="var(--accent)"
              opacity={step.executeSql ? 0.9 : 0.35}
            />
          </svg>
        </div>

        {/* ZONE 2: QUERY RESULT */}
        <div className="sq-zone" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span className="sq-zone-label">{t('common:canvas.zoneResult')}</span>
          <ResultSlab
            step={step}
            result={result}
            hover={hover}
            onHoverRow={onHoverRow}
            registerRowEl={registerRowEl}
          />
          {calloutFor('res') && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <span
                className={`sq-callout ${
                  calloutFor('res')!.tone === 'ok'
                    ? 'sq-callout--ok'
                    : calloutFor('res')!.tone === 'warn'
                      ? 'sq-callout--warn'
                      : calloutFor('res')!.tone === 'c'
                        ? 'sq-callout--c'
                        : ''
                }`}
              >
                {calloutFor('res')!.text}
              </span>
            </div>
          )}
        </div>

        {/* Connector arrow RESULT -> APP */}
        <div style={{ alignSelf: 'center', margin: '0 -24px', zIndex: 2, pointerEvents: 'none' }}>
          <svg width="34" height="24" viewBox="0 0 34 24">
            <path
              d="M 2 12 L 28 12"
              stroke="var(--b)"
              strokeWidth="2"
              className={step.executeSql ? 'sq-link--feed' : undefined}
              strokeOpacity={step.executeSql ? 0.9 : 0.35}
            />
            <polygon
              points="26,7 34,12 26,17"
              fill="var(--b)"
              opacity={step.executeSql ? 0.9 : 0.35}
            />
          </svg>
        </div>

        {/* ZONE 3: APP */}
        <div className="sq-zone" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span className="sq-zone-label">{t('common:canvas.zoneApp')}</span>
          <AppPreviewSlab
            step={step}
            result={result}
            hover={hover}
            onHoverRow={onHoverRow}
            registerRowEl={registerRowEl}
          />
          {calloutFor('ui') && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <span
                className={`sq-callout ${
                  calloutFor('ui')!.tone === 'ok'
                    ? 'sq-callout--ok'
                    : calloutFor('ui')!.tone === 'warn'
                      ? 'sq-callout--warn'
                      : calloutFor('ui')!.tone === 'c'
                        ? 'sq-callout--c'
                        : ''
                }`}
              >
                {calloutFor('ui')!.text}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom-left Hint */}
      <div className="sq-hud-bl">{t('common:canvas.hintPanZoom')}</div>

      {/* Bottom-right Controls */}
      <div className="sq-hud-br">
        <button
          type="button"
          className={`sq-hud-btn ${autoplaying ? 'is-on' : ''}`}
          onClick={onToggleAutoplay}
          title={`${autoplaying ? t('common:canvas.pause') : t('common:canvas.autoplay')} (P)`}
          aria-label={autoplaying ? t('common:canvas.pause') : t('common:canvas.autoplay')}
        >
          {autoplaying ? <Pause size={14} /> : <Play size={14} />}
        </button>
        <button
          type="button"
          className="sq-hud-btn"
          onClick={onReplay}
          title={`${t('common:canvas.replay')} (R)`}
          aria-label={t('common:canvas.replay')}
        >
          <RotateCcw size={14} />
        </button>
        <span style={{ width: 1, height: 16, background: 'var(--line)', margin: '0 2px' }} />
        <button
          type="button"
          className="sq-hud-btn"
          onClick={() =>
            setTransform((p) => ({ ...p, scale: Number(Math.max(0.4, p.scale * 0.85).toFixed(3)) }))
          }
          title={t('common:canvas.zoomOut')}
          aria-label={t('common:canvas.zoomOut')}
        >
          <ZoomOut size={14} />
        </button>
        <button
          type="button"
          className="sq-hud-btn"
          onClick={fitCanvas}
          title={`${t('common:canvas.resetView')} (F)`}
          aria-label={t('common:canvas.resetView')}
        >
          <Maximize2 size={13} />
        </button>
        <button
          type="button"
          className="sq-hud-btn"
          onClick={() =>
            setTransform((p) => ({ ...p, scale: Number(Math.min(1.6, p.scale * 1.15).toFixed(3)) }))
          }
          title={t('common:canvas.zoomIn')}
          aria-label={t('common:canvas.zoomIn')}
        >
          <ZoomIn size={14} />
        </button>
      </div>
    </div>
  );
}
