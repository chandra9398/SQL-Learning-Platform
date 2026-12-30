import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Award, CheckCircle2, ChevronDown, Lock, Pin, PinOff, Search, Table2, X } from 'lucide-react';
import { CHAPTERS } from '@/data/chapters';
import { ALL_LESSONS, LESSON_BY_SLUG } from '@/data/lessons';
import { useAppStore } from '@/store/useAppStore';

interface CourseDrawerProps {
  currentSlug?: string;
  pinned?: boolean;
}

export function CourseDrawer({ currentSlug, pinned = false }: CourseDrawerProps) {
  const { t } = useTranslation(['common', 'lessons']);
  const drawerOpen = useAppStore((s) => s.drawerOpen);
  const setDrawerOpen = useAppStore((s) => s.setDrawerOpen);
  const completedLessons = useAppStore((s) => s.completedLessons);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const activeChapter = useMemo(() => {
    const l = currentSlug ? LESSON_BY_SLUG[currentSlug] : undefined;
    return l?.chapterId ?? 1;
  }, [currentSlug]);

  const [openChapterId, setOpenChapterId] = useState<number>(activeChapter);
  const [filter, setFilter] = useState('');

  const doneCount = Object.values(completedLessons).filter(Boolean).length;
  const pct = Math.round((doneCount / ALL_LESSONS.length) * 100);

  const filteredChapters = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return CHAPTERS;
    return CHAPTERS.map((ch) => {
      const chTitle = t(`lessons:chapters.${ch.id}.title`, { defaultValue: ch.title });
      return {
        ...ch,
        lessonSlugs: ch.lessonSlugs.filter((slug) => {
          const l = LESSON_BY_SLUG[slug];
          const lTitle = t(`lessons:lessons.${slug}.title`, { defaultValue: l?.title ?? slug });
          const lSummary = t(`lessons:lessons.${slug}.summary`, { defaultValue: l?.summary ?? '' });
          return (
            chTitle.toLowerCase().includes(q) ||
            ch.title.toLowerCase().includes(q) ||
            lTitle.toLowerCase().includes(q) ||
            l?.title.toLowerCase().includes(q) ||
            lSummary.toLowerCase().includes(q)
          );
        }),
      };
    }).filter((ch) => ch.lessonSlugs.length > 0);
  }, [filter, t]);

  const content = (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 12px 10px',
          borderBottom: '1px solid var(--line)',
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)' }}>
            {t('common:drawer.curriculum')}
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)' }}>
            {t('common:drawer.chaptersLessons', { chapters: CHAPTERS.length, lessons: ALL_LESSONS.length })}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            className="sq-hud-btn"
            onClick={() => updateSettings({ pinSidebar: !settings.pinSidebar })}
            title={settings.pinSidebar ? t('common:drawer.unpinSidebar') : t('common:drawer.pinSidebar')}
            aria-label={settings.pinSidebar ? t('common:drawer.unpinSidebar') : t('common:drawer.pinSidebar')}
          >
            {settings.pinSidebar ? <PinOff size={15} /> : <Pin size={15} />}
          </button>
          {!pinned && (
            <button
              type="button"
              className="sq-hud-btn"
              onClick={() => setDrawerOpen(false)}
              aria-label={t('common:drawer.close')}
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <div style={{ padding: '10px 10px 6px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            height: 34,
            padding: '0 9px',
            borderRadius: 8,
            border: '1px solid var(--line-2)',
            background: 'var(--surface-2)',
          }}
        >
          <Search size={13} style={{ color: 'var(--muted)' }} />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t('common:drawer.filterLessons')}
            aria-label={t('common:drawer.filterLessons')}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 12.5,
              color: 'var(--ink)',
            }}
          />
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 8px 10px', scrollbarWidth: 'thin' }}>
        {filteredChapters.map((ch) => {
          const isOpen = filter.trim().length > 0 || openChapterId === ch.id;
          const chDone = ch.lessonSlugs.filter((s) => completedLessons[s]).length;
          const chTitle = t(`lessons:chapters.${ch.id}.title`, { defaultValue: ch.title });
          return (
            <div key={ch.id} style={{ marginBottom: 4 }}>
              <button
                type="button"
                onClick={() => setOpenChapterId(openChapterId === ch.id ? -1 : ch.id)}
                aria-expanded={isOpen}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '8px 8px',
                  borderRadius: 9,
                  border: 'none',
                  background: isOpen ? 'var(--surface-2)' : 'transparent',
                  color: 'var(--ink)',
                  fontSize: 12.5,
                  fontWeight: 700,
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                  <span
                    style={{
                      fontFamily: 'var(--mono)',
                      fontSize: 10.5,
                      color: 'var(--accent-2)',
                      background: 'var(--accent-soft)',
                      padding: '1px 5px',
                      borderRadius: 5,
                    }}
                  >
                    {ch.number}
                  </span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {chTitle}
                  </span>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--muted)' }}>
                    {chDone}/{ch.lessonSlugs.length}
                  </span>
                  <ChevronDown
                    size={14}
                    style={{
                      color: 'var(--muted)',
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease',
                    }}
                  />
                </span>
              </button>

              <div className={`sq-chap-body ${isOpen ? 'is-open' : ''}`}>
                <div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '4px 0 4px 10px' }}>
                    {ch.lessonSlugs.map((slug) => {
                      const lesson = LESSON_BY_SLUG[slug];
                      if (!lesson) return null;
                      const active = currentSlug === slug;
                      const done = Boolean(completedLessons[slug]);
                      const lessonTitle = t(`lessons:lessons.${slug}.title`, { defaultValue: lesson.title });
                      return (
                        <Link
                          key={slug}
                          to={`/lessons/${slug}/1`}
                          onClick={() => {
                            if (!pinned) setDrawerOpen(false);
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            padding: '6px 9px',
                            borderRadius: 8,
                            textDecoration: 'none',
                            fontSize: 12.5,
                            fontWeight: active ? 700 : 500,
                            background: active ? 'var(--accent-soft)' : 'transparent',
                            color: active ? 'var(--accent-2)' : 'var(--ink-2)',
                            border: `1px solid ${active ? 'var(--accent)' : 'transparent'}`,
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                            {done ? (
                              <CheckCircle2 size={13} style={{ color: 'var(--ok)', flexShrink: 0 }} />
                            ) : (
                              <span
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: 99,
                                  background: active ? 'var(--accent)' : 'var(--line-2)',
                                  flexShrink: 0,
                                  marginLeft: 3,
                                  marginRight: 4,
                                }}
                              />
                            )}
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {lessonTitle}
                            </span>
                          </span>
                          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--muted)' }}>
                            {lesson.steps.length}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Link
            to="/tables/1"
            onClick={() => {
              if (!pinned) setDrawerOpen(false);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 10px',
              borderRadius: 9,
              textDecoration: 'none',
              fontSize: 12.5,
              fontWeight: 600,
              background: 'var(--surface-2)',
              border: '1px solid var(--line)',
              color: 'var(--ink)',
            }}
          >
            <Table2 size={14} style={{ color: 'var(--b)' }} />
            <span>{t('common:drawer.schemaExplorer')}</span>
          </Link>

          <Link
            to="/certification"
            onClick={() => {
              if (!pinned) setDrawerOpen(false);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '9px 10px',
              borderRadius: 9,
              textDecoration: 'none',
              fontSize: 11.5,
              fontWeight: 700,
              letterSpacing: '0.04em',
              background: doneCount >= ALL_LESSONS.length ? 'var(--ok-soft)' : 'var(--surface-2)',
              border: `1.5px solid ${doneCount >= ALL_LESSONS.length ? 'var(--ok)' : 'var(--line-2)'}`,
              color: doneCount >= ALL_LESSONS.length ? 'var(--ok)' : 'var(--ink-2)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              {doneCount >= ALL_LESSONS.length ? <Award size={15} /> : <Lock size={13} />}
              <span>{t('common:nav.certification')}</span>
            </span>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 10 }}>
              {doneCount >= ALL_LESSONS.length ? t('common:drawer.ready') : `${pct}%`}
            </span>
          </Link>
        </div>
      </div>

      <div
        style={{
          padding: '10px 12px',
          borderTop: '1px solid var(--line)',
          background: 'var(--surface-2)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11.5,
            fontWeight: 700,
            marginBottom: 6,
            color: 'var(--ink-2)',
          }}
        >
          <span>{t('common:nav.progress')}</span>
          <span style={{ fontFamily: 'var(--mono)' }}>
            {doneCount} / {ALL_LESSONS.length} ({pct}%)
          </span>
        </div>
        <div
          style={{
            height: 7,
            borderRadius: 99,
            background: 'var(--surface-3)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${pct}%`,
              borderRadius: 99,
              background: 'var(--ok)',
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>
    </div>
  );

  if (pinned) {
    return <aside className="sq-side-pinned">{content}</aside>;
  }

  return (
    <>
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 18,
            background: 'rgba(20, 19, 17, 0.22)',
          }}
        />
      )}
      <aside className={`sq-drawer ${drawerOpen ? 'is-open' : ''}`} aria-label={t('common:drawer.curriculum')}>
        {content}
      </aside>
    </>
  );
}
