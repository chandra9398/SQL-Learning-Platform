import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Copy, Search } from 'lucide-react';
import { AppHeader } from '@/components/layout/AppHeader';
import { CHEATSHEETS } from '@/data/cheatsheets';
import { useAppStore } from '@/store/useAppStore';

export function CheatsheetsPage() {
  const { t } = useTranslation(['common', 'lessons']);
  const [filter, setFilter] = useState('');
  const pushToast = useAppStore((s) => s.pushToast);

  const q = filter.trim().toLowerCase();
  const sections = CHEATSHEETS.map((s) => ({
    ...s,
    items: s.items.filter(
      (item) =>
        !q ||
        s.title.toLowerCase().includes(q) ||
        item.syntax.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.example.toLowerCase().includes(q),
    ),
  })).filter((s) => s.items.length > 0);

  return (
    <div className="app-shell--page">
      <AppHeader />

      <div style={{ maxWidth: 1200, width: '100%', margin: '6px auto 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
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
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: '-0.03em' }}>
              {t('common:cheatsheets.title')}
            </h1>
            <p style={{ margin: '3px 0 0', fontSize: 13.5, color: 'var(--ink-2)' }}>
              {t('common:cheatsheets.subtitle')}
            </p>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              height: 38,
              padding: '0 12px',
              borderRadius: 10,
              border: '1px solid var(--line-2)',
              background: 'var(--surface-2)',
              minWidth: 240,
            }}
          >
            <Search size={14} style={{ color: 'var(--muted)' }} />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={t('common:cheatsheets.filterPlaceholder')}
              style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: 13, flex: 1 }}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 14 }}>
          {sections.map((section) => (
            <section key={section.chapterId} className="sq-card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span className="sq-cp-num">0{section.chapterId}</span>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                  {t(`lessons:chapters.${section.chapterId}.title`, { defaultValue: section.title })}
                </h2>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--muted)' }}>{section.summary}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {section.items.map((item) => (
                  <div
                    key={item.syntax}
                    style={{
                      padding: '10px 11px',
                      borderRadius: 10,
                      border: '1px solid var(--line)',
                      background: 'var(--surface-2)',
                    }}
                  >
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700, color: 'var(--accent-2)' }}>
                      {item.syntax}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-2)', margin: '3px 0 6px' }}>
                      {item.description}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '6px 8px',
                        borderRadius: 7,
                        background: 'var(--code-bg)',
                        color: 'var(--code-ink)',
                        fontFamily: 'var(--mono)',
                        fontSize: 11,
                      }}
                    >
                      <span className="sq-code-scroll" style={{ overflowX: 'auto', whiteSpace: 'nowrap', paddingBottom: 2 }}>
                        {item.example}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(item.example);
                          pushToast(t('common:cheatsheets.copiedToast'), 'ok');
                        }}
                        aria-label="Copy example SQL"
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--code-ink)',
                          cursor: 'pointer',
                          padding: 2,
                          flexShrink: 0,
                        }}
                      >
                        <Copy size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
