import { useEffect, useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import type { LocaleCode } from '@/types';

export function LanguageMenu() {
  const { t, i18n } = useTranslation('common');
  const [open, setOpen] = useState(false);
  const locale = useAppStore((s) => s.locale);
  const setLocale = useAppStore((s) => s.setLocale);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const current = SUPPORTED_LANGUAGES.find((l) => l.code === locale) ?? SUPPORTED_LANGUAGES[0];

  const handleSelect = (code: LocaleCode) => {
    setLocale(code);
    i18n.changeLanguage(code);
    setOpen(false);
  };

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        type="button"
        className={`sq-icon-btn ${open ? 'is-active' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-label={t('header.selectLanguage')}
        aria-expanded={open}
        title={t('header.selectLanguage')}
      >
        <Globe size={15} />
        <span style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>{current.short}</span>
      </button>

      {open && (
        <div
          role="menu"
          className="sq-lang-popover"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            zIndex: 70,
            width: 280,
            maxWidth: 'calc(100vw - 24px)',
            borderRadius: 12,
            border: '1px solid var(--line-2)',
            background: 'var(--surface)',
            boxShadow: '0 18px 40px -16px rgba(31,29,26,0.3)',
            padding: 10,
          }}
        >
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--muted)', padding: '2px 4px 6px' }}>
            {t('header.selectLanguage')}
          </div>
          <div
            className="sq-lang-grid"
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}
          >
            {SUPPORTED_LANGUAGES.map((loc) => {
              const active = loc.code === locale;
              return (
                <button
                  key={loc.code}
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelect(loc.code as LocaleCode)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: `1.5px solid ${active ? 'var(--accent)' : 'transparent'}`,
                    background: active ? 'var(--accent-soft)' : 'var(--surface-2)',
                    color: active ? 'var(--accent-2)' : 'var(--ink)',
                    fontSize: 12.5,
                    fontWeight: active ? 700 : 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>
                    <span className={loc.code !== 'en' ? `font-${loc.code}` : undefined}>
                      {loc.native}
                    </span>
                    <span style={{ fontSize: 10, opacity: 0.7, fontFamily: 'var(--mono)' }}>
                      {loc.short} · {loc.name}
                    </span>
                  </span>
                  {active && <Check size={13} style={{ flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>
          <div
            style={{
              marginTop: 8,
              paddingTop: 7,
              borderTop: '1px solid var(--line)',
              fontSize: 11,
              color: 'var(--muted)',
              lineHeight: 1.4,
            }}
          >
            {t('header.sqlUnchangedNote')}
          </div>
        </div>
      )}
    </div>
  );
}
