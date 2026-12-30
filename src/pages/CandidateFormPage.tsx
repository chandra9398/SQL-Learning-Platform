import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, CheckCircle2, Edit3, Shield } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import type { LocaleCode } from '@/types';
import { AppHeader } from '@/components/layout/AppHeader';
import {
  fetchCertificationStatus,
  saveCandidateProfile,
  startExam,
  syncCompletedLessons,
} from '@/api/certificationApi';
import { useAppStore } from '@/store/useAppStore';

export function CandidateFormPage() {
  const { t, i18n } = useTranslation('exams');
  const navigate = useNavigate();
  const completedLessons = useAppStore((s) => s.completedLessons);
  const locale = useAppStore((s) => s.locale);
  const setLocale = useAppStore((s) => s.setLocale);
  const pushToast = useAppStore((s) => s.pushToast);

  const today = new Date().toISOString().slice(0, 10);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [organization, setOrganization] = useState('');
  const [certificateDisplayName, setCertificateDisplayName] = useState('');
  const [displayEdited, setDisplayEdited] = useState(false);

  const [reviewMode, setReviewMode] = useState(false);
  const [eligible, setEligible] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const slugs = Object.entries(completedLessons)
      .filter(([, v]) => v)
      .map(([k]) => k);
    (async () => {
      try {
        await syncCompletedLessons(slugs);
        const s = await fetchCertificationStatus();
        setEligible(s.eligible);
        if (s.candidateProfile) {
          setFullName(s.candidateProfile.fullName);
          setEmail(s.candidateProfile.email);
          setPhone(s.candidateProfile.phone);
          setCountry(s.candidateProfile.country);
          setOrganization(s.candidateProfile.organization);
          setCertificateDisplayName(s.candidateProfile.certificateDisplayName);
          setDisplayEdited(true);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load eligibility status.');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) return setError('Please enter your Full Name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Please enter a valid Email Address.');
    if (country.trim().length < 2) return setError('Please enter your Country.');
    if ((certificateDisplayName || fullName).trim().length < 2) {
      return setError('Certificate Display Name is required.');
    }
    setReviewMode(true);
  };

  const handleConfirmAndStart = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await saveCandidateProfile({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        country: country.trim(),
        organization: organization.trim(),
        certificateDisplayName: (certificateDisplayName || fullName).trim(),
      });
      const started = await startExam();
      pushToast(t('form.startedToast'), 'ok');
      navigate(`/certification/exam/${started.attemptId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start examination.');
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell--page">
      <AppHeader />

      <div style={{ maxWidth: 680, width: '100%', margin: '12px auto 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Link to="/certification" className="sq-step-pill" style={{ alignSelf: 'flex-start', textDecoration: 'none' }}>
          <ArrowLeft size={13} /> {t('form.backDashboard')}
        </Link>

        {eligible === false && (
          <div className="sq-card" style={{ padding: 20, borderColor: 'var(--warn)', background: 'var(--warn-soft)', color: 'var(--warn)' }}>
            {t('form.lockedWarn')}
          </div>
        )}

        <section className="sq-card" style={{ padding: '24px 26px' }}>
          <div className="sq-step-no" style={{ marginBottom: 4 }}>
            {reviewMode ? t('form.step2Tag') : t('form.step1Tag')}
          </div>
          <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 700, letterSpacing: '-0.025em' }}>
            {reviewMode ? t('form.title2') : t('form.title1')}
          </h1>
          <p style={{ margin: '0 0 18px', fontSize: 13.5, color: 'var(--ink-2)' }}>
            {reviewMode ? t('form.sub2') : t('form.sub1')}
          </p>

          {error && (
            <div style={{ marginBottom: 14, padding: '10px 12px', borderRadius: 9, background: 'var(--warn-soft)', color: 'var(--warn)', fontSize: 13, fontWeight: 600 }}>
              {error}
            </div>
          )}

          {!reviewMode ? (
            <form onSubmit={handleReview} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <Field label={t('form.fullName')}>
                <input
                  required
                  value={fullName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFullName(val);
                    if (!displayEdited) setCertificateDisplayName(val);
                  }}
                  placeholder="e.g. Aarav Patel"
                  style={inputStyle}
                />
              </Field>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <Field label={t('form.email')}>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    style={inputStyle}
                  />
                </Field>
                <Field label={t('form.phone')}>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 0100"
                    style={inputStyle}
                  />
                </Field>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <Field label={t('form.country')}>
                  <input
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. India"
                    style={inputStyle}
                  />
                </Field>
                <Field label={t('form.organization')}>
                  <input
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Company or university"
                    style={inputStyle}
                  />
                </Field>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <Field label={t('form.examDate')}>
                  <input readOnly value={today} style={{ ...inputStyle, opacity: 0.72, fontFamily: 'var(--mono)' }} />
                </Field>
                <Field label={t('form.displayName')}>
                  <input
                    required
                    value={certificateDisplayName}
                    onChange={(e) => {
                      setDisplayEdited(true);
                      setCertificateDisplayName(e.target.value);
                    }}
                    placeholder="Exact name printed on certificate"
                    style={inputStyle}
                  />
                </Field>
              </div>

              <Field label={t('form.preferredLanguage')}>
                <select
                  value={locale}
                  onChange={(e) => {
                    const next = e.target.value as LocaleCode;
                    setLocale(next);
                    i18n.changeLanguage(next);
                  }}
                  style={inputStyle}
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.native} ({l.name})
                    </option>
                  ))}
                </select>
              </Field>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
                <button type="submit" className="sq-btn sq-btn--primary" disabled={eligible === false}>
                  {t('form.reviewBtn')} <ArrowRight size={15} />
                </button>
              </div>
            </form>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  borderRadius: 12,
                  border: '1.5px solid var(--edge)',
                  background: 'var(--surface-2)',
                  padding: 16,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 12,
                  fontSize: 13.5,
                }}
              >
                <ReviewRow label={t('form.fullName')} value={fullName} />
                <ReviewRow label={t('form.displayName')} value={certificateDisplayName || fullName} highlight />
                <ReviewRow label={t('form.email')} value={email} />
                <ReviewRow label={t('form.phone')} value={phone || '—'} />
                <ReviewRow label={t('form.country')} value={country} />
                <ReviewRow label={t('form.organization')} value={organization || '—'} />
                <ReviewRow label={t('form.examDate')} value={today} />
                <ReviewRow label={t('dashboard.passingLabel')} value={t('form.durationPass')} />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--muted)' }}>
                <Shield size={14} style={{ color: 'var(--ok)', flexShrink: 0 }} />
                {t('form.timerNotice')}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <button
                  type="button"
                  className="sq-btn"
                  onClick={() => setReviewMode(false)}
                  disabled={submitting}
                >
                  <Edit3 size={14} /> {t('form.editBtn')}
                </button>
                <button
                  type="button"
                  className="sq-btn sq-btn--primary"
                  onClick={handleConfirmAndStart}
                  disabled={submitting}
                >
                  <CheckCircle2 size={15} />
                  {submitting ? t('form.starting') : t('form.confirmStartBtn')}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  height: 40,
  padding: '0 12px',
  borderRadius: 9,
  border: '1px solid var(--line-2)',
  background: 'var(--surface-2)',
  color: 'var(--ink)',
  fontSize: 13.5,
  outline: 'none',
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, fontWeight: 600, color: 'var(--ink-2)' }}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function ReviewRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--muted)' }}>
        {label}
      </div>
      <div
        style={{
          marginTop: 2,
          fontWeight: highlight ? 700 : 600,
          color: highlight ? 'var(--accent-2)' : 'var(--ink)',
          fontSize: highlight ? 15 : 13.5,
        }}
      >
        {value}
      </div>
    </div>
  );
}
