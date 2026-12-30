import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Table2 } from 'lucide-react';
import { AppHeader } from '@/components/layout/AppHeader';

export function NotFound() {
  const { t } = useTranslation('common');
  return (
    <div className="app-shell--page">
      <AppHeader />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div className="sq-card" style={{ maxWidth: 460, padding: '28px 26px', textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700, color: 'var(--accent-2)', marginBottom: 8 }}>
            {t('notFound.code')}
          </div>
          <h1 style={{ margin: '0 0 8px', fontSize: 24, fontWeight: 700, letterSpacing: '-0.03em' }}>
            {t('notFound.title')}
          </h1>
          <p style={{ margin: '0 0 18px', fontSize: 14, color: 'var(--ink-2)' }}>
            {t('notFound.body')}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
            <Link to="/" className="sq-btn sq-btn--primary sq-btn--sm" style={{ textDecoration: 'none' }}>
              <ArrowLeft size={14} /> {t('notFound.backLearn')}
            </Link>
            <Link to="/tables/1" className="sq-btn sq-btn--sm" style={{ textDecoration: 'none' }}>
              <Table2 size={14} /> {t('notFound.inspectTables')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
