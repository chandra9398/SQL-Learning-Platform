import { Link, useLocation } from 'react-router-dom';
import { Moon, Search, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/components/common/Logo';
import { LanguageMenu } from './LanguageMenu';
import { SettingsPopover } from './SettingsPopover';
import { ALL_LESSONS } from '@/data/lessons';
import { useAppStore } from '@/store/useAppStore';

export function AppHeader() {
  const { t } = useTranslation('common');
  const { pathname } = useLocation();
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);
  const completedLessons = useAppStore((s) => s.completedLessons);

  const doneCount = Object.values(completedLessons).filter(Boolean).length;
  const pct = Math.round((doneCount / ALL_LESSONS.length) * 100);

  const isLearn = pathname === '/' || pathname.startsWith('/lessons');
  const isTables = pathname.startsWith('/tables');
  const isPractice = pathname.startsWith('/practice');
  const isCheatsheets = pathname.startsWith('/cheatsheets');
  const isChallenges = pathname.startsWith('/challenges');
  const isProgress = pathname.startsWith('/progress') || pathname.startsWith('/certification');

  return (
    <header className="sq-top">
      <Link to="/" className="sq-brand">
        <Logo />
        <span className="sq-brand-name">
          {t('brandFirst')}
          <span className="sq-brand-chip">{t('brandAccent')}</span>
        </span>
      </Link>

      <nav className="sq-tabs" aria-label="Primary navigation">
        <Link to="/" className={`sq-tab ${isLearn ? 'is-on' : ''}`}>
          {t('nav.learn')}
        </Link>
        <Link to="/tables/1" className={`sq-tab ${isTables ? 'is-on' : ''}`}>
          {t('nav.tables')}
        </Link>
        <Link to="/practice" className={`sq-tab ${isPractice ? 'is-on' : ''}`}>
          {t('nav.practice')}
        </Link>
        <Link to="/cheatsheets" className={`sq-tab ${isCheatsheets ? 'is-on' : ''}`}>
          {t('nav.cheatsheets')}
        </Link>
        <Link to="/challenges" className={`sq-tab ${isChallenges ? 'is-on' : ''}`}>
          {t('nav.challenges')}
        </Link>
        <Link to="/progress" className={`sq-tab ${isProgress ? 'is-on' : ''}`}>
          {t('nav.progress')}
          <span
            style={{
              fontFamily: 'var(--mono)',
              fontSize: 10.5,
              padding: '1px 5px',
              borderRadius: 5,
              background: isProgress ? 'rgba(255,255,255,0.22)' : 'var(--surface-3)',
              color: isProgress ? '#fff' : 'var(--ink-2)',
              whiteSpace: 'nowrap',
            }}
          >
            {pct}%
          </span>
        </Link>
      </nav>

      <div className="sq-top-right">
        <button
          type="button"
          className="sq-search-btn"
          onClick={() => setSearchOpen(true)}
          aria-label={t('header.searchPlaceholder')}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Search size={14} />
            <span className="sq-search-label">{t('header.searchShort')}</span>
          </span>
          <span className="sq-kbd">Ctrl K</span>
        </button>

        <LanguageMenu />
        <SettingsPopover />

        <button
          type="button"
          className="sq-icon-btn"
          onClick={toggleTheme}
          aria-label={t('header.theme')}
          title={t('header.theme')}
        >
          {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
        </button>
      </div>
    </header>
  );
}
