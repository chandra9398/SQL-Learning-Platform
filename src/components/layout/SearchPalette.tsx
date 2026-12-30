import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, BookOpen, CheckCircle2, Search, Table2, X } from 'lucide-react';
import { CHAPTERS } from '@/data/chapters';
import { ALL_LESSONS } from '@/data/lessons';
import { ECOMMERCE_TABLES } from '@/data/schemas/ecommerce';
import { useAppStore } from '@/store/useAppStore';

export function SearchPalette() {
  const { t } = useTranslation(['common', 'lessons']);
  const open = useAppStore((s) => s.searchOpen);
  const setOpen = useAppStore((s) => s.setSearchOpen);
  const completedLessons = useAppStore((s) => s.completedLessons);
  const lastVisited = useAppStore((s) => s.lastVisited);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const lessons = ALL_LESSONS.filter((l) => {
      if (!q) return true;
      const locTitle = t(`lessons:lessons.${l.slug}.title`, { defaultValue: l.title });
      const locSum = t(`lessons:lessons.${l.slug}.summary`, { defaultValue: l.summary });
      return (
        locTitle.toLowerCase().includes(q) ||
        l.title.toLowerCase().includes(q) ||
        locSum.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q) ||
        l.slug.toLowerCase().includes(q)
      );
    }).slice(0, q ? 12 : 8);

    const steps = q
      ? ALL_LESSONS.flatMap((l) =>
          l.steps
            .filter((s) => {
              const sTitle = t(`lessons:steps.${s.id}.title`, { defaultValue: s.title });
              return (
                sTitle.toLowerCase().includes(q) ||
                s.title.toLowerCase().includes(q) ||
                s.sql.toLowerCase().includes(q) ||
                s.prose.some((p) => p.toLowerCase().includes(q))
              );
            })
            .map((s) => ({ lesson: l, step: s })),
        ).slice(0, 8)
      : [];

    const tables = ECOMMERCE_TABLES.filter(
      (tbl) =>
        !q ||
        tbl.name.toLowerCase().includes(q) ||
        tbl.description.toLowerCase().includes(q) ||
        tbl.columns.some((c) => c.name.toLowerCase().includes(q)),
    );

    return { lessons, steps, tables };
  }, [query, t]);

  if (!open) return null;

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('common:header.searchPlaceholder')}
      onClick={() => setOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        background: 'rgba(20, 19, 17, 0.45)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '10vh 14px 14px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 600,
          borderRadius: 16,
          border: '1px solid var(--line-2)',
          background: 'var(--surface)',
          boxShadow: '0 30px 70px -20px rgba(0,0,0,0.45)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 14px',
            borderBottom: '1px solid var(--line)',
          }}
        >
          <Search size={17} style={{ color: 'var(--muted)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('common:header.searchPlaceholder')}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 15,
              color: 'var(--ink)',
            }}
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="sq-icon-btn"
            style={{ width: 30, minWidth: 30, height: 30 }}
            aria-label={t('common:drawer.close')}
          >
            <X size={15} />
          </button>
        </div>

        <div style={{ maxHeight: '62vh', overflowY: 'auto', padding: 10 }}>
          {!query && lastVisited && (
            <button
              type="button"
              onClick={() => go(`/lessons/${lastVisited.slug}/${lastVisited.step}`)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 11px',
                marginBottom: 10,
                borderRadius: 10,
                border: '1px solid var(--accent)',
                background: 'var(--accent-soft)',
                color: 'var(--accent-2)',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <span>
                {t('common:search.resumeRecent')}{' '}
                <strong style={{ fontFamily: 'var(--mono)' }}>{lastVisited.slug}</strong> (
                {t('common:search.stepLabel', { step: lastVisited.step })})
              </span>
              <ArrowRight size={15} />
            </button>
          )}

          {results.lessons.length > 0 && (
            <SectionLabel>{t('common:search.lessonsCount', { count: results.lessons.length })}</SectionLabel>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {results.lessons.map((l) => {
              const ch = CHAPTERS.find((c) => c.id === l.chapterId);
              const done = Boolean(completedLessons[l.slug]);
              const lTitle = t(`lessons:lessons.${l.slug}.title`, { defaultValue: l.title });
              const lSummary = t(`lessons:lessons.${l.slug}.summary`, { defaultValue: l.summary });
              return (
                <button
                  key={l.slug}
                  type="button"
                  onClick={() => go(`/lessons/${l.slug}/1`)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '8px 10px',
                    borderRadius: 9,
                    border: '1px solid transparent',
                    background: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    {done ? (
                      <CheckCircle2 size={15} style={{ color: 'var(--ok)', flexShrink: 0 }} />
                    ) : (
                      <BookOpen size={15} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>{lTitle}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ch?.number} · {lSummary}
                      </div>
                    </div>
                  </div>
                  <span className="sq-kbd" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                    {t('common:search.stepsCount', { count: l.steps.length })}
                  </span>
                </button>
              );
            })}
          </div>

          {results.steps.length > 0 && (
            <>
              <SectionLabel>{t('common:search.matchingSteps')}</SectionLabel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {results.steps.map(({ lesson, step }) => (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => go(`/lessons/${lesson.slug}/${step.stepNumber}`)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '7px 10px',
                      borderRadius: 9,
                      border: 'none',
                      background: 'transparent',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontSize: 13, color: 'var(--ink)' }}>
                      <strong>{t(`lessons:steps.${step.id}.title`, { defaultValue: step.title })}</strong>{' '}
                      <span style={{ color: 'var(--muted)' }}>
                        · {t(`lessons:lessons.${lesson.slug}.title`, { defaultValue: lesson.title })} (
                        {t('common:search.stepLabel', { step: step.stepNumber })})
                      </span>
                    </div>
                    <ArrowRight size={14} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                  </button>
                ))}
              </div>
            </>
          )}

          {results.tables.length > 0 && (
            <>
              <SectionLabel>{t('common:search.databaseTables')}</SectionLabel>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '2px 4px 6px' }}>
                {results.tables.map((tbl) => (
                  <button
                    key={tbl.id}
                    type="button"
                    onClick={() => go(`/tables/${tbl.id}`)}
                    className="sq-step-pill"
                  >
                    <Table2 size={13} />
                    <span style={{ fontFamily: 'var(--mono)' }}>{tbl.name}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {results.lessons.length === 0 && results.steps.length === 0 && results.tables.length === 0 && (
            <div style={{ padding: '26px 12px', textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
              {t('common:search.noMatches', { query })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        padding: '8px 10px 4px',
        fontSize: 10.5,
        fontWeight: 700,
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        color: 'var(--muted)',
      }}
    >
      {children}
    </div>
  );
}
