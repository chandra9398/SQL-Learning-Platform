import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcw, Settings } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

export function SettingsPopover() {
  const { t } = useTranslation('common');
  const settingsOpen = useAppStore((s) => s.settingsOpen);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const resetProgress = useAppStore((s) => s.resetProgress);
  const pushToast = useAppStore((s) => s.pushToast);
  const [confirmReset, setConfirmReset] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setSettingsOpen(false);
        setConfirmReset(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [setSettingsOpen]);

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        type="button"
        className={`sq-icon-btn ${settingsOpen ? 'is-active' : ''}`}
        onClick={() => {
          setSettingsOpen(!settingsOpen);
          setConfirmReset(false);
        }}
        aria-label={t('settings.title')}
        aria-expanded={settingsOpen}
        title={t('settings.title')}
      >
        <Settings size={15} />
      </button>

      {settingsOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            zIndex: 60,
            width: 290,
            maxWidth: 'calc(100vw - 24px)',
            borderRadius: 12,
            border: '1px solid var(--line-2)',
            background: 'var(--surface)',
            boxShadow: '0 18px 40px -16px rgba(31,29,26,0.3)',
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted)' }}>
            {t('settings.title')}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
            <span>{t('settings.textDensity')}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {(['comfortable', 'compact'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => updateSettings({ density: d })}
                  style={{
                    padding: '4px 8px',
                    borderRadius: 6,
                    border: `1px solid ${settings.density === d ? 'var(--accent)' : 'var(--line-2)'}`,
                    background: settings.density === d ? 'var(--accent-soft)' : 'var(--surface-2)',
                    color: settings.density === d ? 'var(--accent-2)' : 'var(--ink-2)',
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {t(`settings.${d}`)}
                </button>
              ))}
            </div>
          </div>

          <ToggleRow
            label={t('settings.pinSidebar')}
            checked={settings.pinSidebar}
            onChange={(v) => updateSettings({ pinSidebar: v })}
          />
          <ToggleRow
            label={t('settings.showExecutionOrder')}
            checked={settings.showExecutionOrder}
            onChange={(v) => updateSettings({ showExecutionOrder: v })}
          />
          <ToggleRow
            label={t('settings.autoFitCanvas')}
            checked={settings.cameraFollow}
            onChange={(v) => updateSettings({ cameraFollow: v })}
          />
          <ToggleRow
            label={t('settings.reduceMotion')}
            checked={settings.reducedMotion}
            onChange={(v) => updateSettings({ reducedMotion: v })}
          />

          <div
            style={{
              padding: '8px 10px',
              borderRadius: 8,
              background: 'var(--surface-2)',
              border: '1px solid var(--line)',
              fontSize: 11.5,
              color: 'var(--muted)',
              lineHeight: 1.45,
            }}
          >
            {t('settings.engineNote')}
          </div>

          <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
            {!confirmReset ? (
              <button
                type="button"
                className="sq-btn sq-btn--sm"
                style={{ width: '100%', color: 'var(--warn)', borderColor: 'var(--warn-soft)' }}
                onClick={() => setConfirmReset(true)}
              >
                <RotateCcw size={13} /> {t('settings.resetProgress')}
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="sq-btn sq-btn--sm"
                  style={{ flex: 1 }}
                  onClick={() => setConfirmReset(false)}
                >
                  {t('settings.cancel')}
                </button>
                <button
                  type="button"
                  className="sq-btn sq-btn--sm"
                  style={{
                    flex: 1,
                    background: 'var(--warn)',
                    borderColor: 'var(--warn)',
                    color: '#fff',
                  }}
                  onClick={() => {
                    resetProgress();
                    setConfirmReset(false);
                    setSettingsOpen(false);
                    pushToast(t('settings.progressCleared'), 'ok');
                  }}
                >
                  {t('settings.confirmReset')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        fontSize: 13,
        color: 'var(--ink-2)',
        cursor: 'pointer',
      }}
    >
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        style={{ accentColor: 'var(--accent)', width: 16, height: 16, cursor: 'pointer' }}
      />
    </label>
  );
}
