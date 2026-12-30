import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { AppHeader } from '@/components/layout/AppHeader';
import { verifyCertificatePublic } from '@/api/certificationApi';
import type { VerificationResponse } from '@/types/certification';

export function VerifyCertificatePage() {
  const { t } = useTranslation('certificates');
  const { certificateId = '' } = useParams();
  const [data, setData] = useState<VerificationResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    verifyCertificatePublic(certificateId)
      .then((res) => active && setData(res))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [certificateId]);

  return (
    <div className="app-shell--page">
      <AppHeader />

      <div style={{ maxWidth: 660, width: '100%', margin: '24px auto 0' }}>
        {loading ? (
          <div className="sq-card" style={{ padding: 32, textAlign: 'center', color: 'var(--muted)' }}>
            {t('verify.loading')}
          </div>
        ) : data?.valid ? (
          <section className="sq-card" style={{ padding: '28px 30px', border: '2px solid var(--ok)' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '5px 12px', borderRadius: 99, background: 'var(--ok-soft)', color: 'var(--ok)', fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 14 }}>
              <ShieldCheck size={16} /> {t('verify.validBadge')}
            </div>

            <h1 style={{ margin: '0 0 6px', fontSize: 26, fontWeight: 700, letterSpacing: '-0.025em' }}>
              {data.candidateName}
            </h1>
            <p style={{ margin: '0 0 20px', fontSize: 15, color: 'var(--ink-2)' }}>
              {t('verify.earnedPrefix')} <strong>{data.certificationTitle}</strong> {t('verify.issuedBy')} <strong>{data.issuerName}</strong>.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 12,
                padding: 16,
                borderRadius: 12,
                background: 'var(--surface-2)',
                border: '1px solid var(--line)',
                marginBottom: 16,
              }}
            >
              <VerifyField label={t('certificateIdLabel')} value={data.certificateId} mono />
              <VerifyField label={t('verificationCodeLabel')} value={data.verificationCode ?? '—'} mono />
              <VerifyField label={t('verify.statusLabel')} value={data.status.toUpperCase()} ok />
              <VerifyField label={t('issuedLabel')} value={data.issueDate ?? '—'} mono />
              <VerifyField label={t('verify.scoreLabel')} value={`${data.scoreMarks}/${data.maxMarks} (${data.percentage}%)`} mono />
              <VerifyField label={t('verify.issuerLabel')} value={data.issuerName ?? 'Structured Queries'} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>
              <CheckCircle2 size={14} style={{ color: 'var(--ok)', flexShrink: 0 }} />
              {t('disclaimer')}. {t('verify.privacyNote')}
            </div>
          </section>
        ) : (
          <section className="sq-card" style={{ padding: '28px 30px', border: '2px solid var(--warn)', textAlign: 'center' }}>
            <ShieldAlert size={36} style={{ color: 'var(--warn)', marginBottom: 10 }} />
            <h1 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 700 }}>{t('verify.notFoundTitle')}</h1>
            <p style={{ margin: '0 0 18px', fontSize: 14, color: 'var(--ink-2)' }}>
              {t('verify.notFoundBody', { id: certificateId })}
            </p>
            <Link to="/certification" className="sq-btn sq-btn--primary sq-btn--sm" style={{ textDecoration: 'none' }}>
              {t('verify.backDashboard')}
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}

function VerifyField({ label, value, mono, ok }: { label: string; value: string; mono?: boolean; ok?: boolean }) {
  return (
    <div>
      <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--muted)' }}>
        {label}
      </div>
      <div style={{ marginTop: 2, fontSize: 13.5, fontWeight: 700, fontFamily: mono ? 'var(--mono)' : undefined, color: ok ? 'var(--ok)' : 'var(--ink)' }}>
        {value}
      </div>
    </div>
  );
}
