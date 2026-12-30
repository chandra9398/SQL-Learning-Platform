import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import QRCode from 'qrcode';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  Copy,
  Database,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Linkedin,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import { AppHeader } from '@/components/layout/AppHeader';
import { fetchCertificate } from '@/api/certificationApi';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import type { CertificateData } from '@/types/certification';
import type { LocaleCode } from '@/types';

type CertLangMode = LocaleCode | 'en-te';

const FONT_STACK_BY_CERT_LANG: Record<CertLangMode, string> = {
  en: '"Inter Variable", Inter, system-ui, sans-serif',
  te: '"Noto Sans Telugu", "Inter Variable", sans-serif',
  hi: '"Noto Sans Devanagari", "Inter Variable", sans-serif',
  ta: '"Noto Sans Tamil", "Inter Variable", sans-serif',
  kn: '"Noto Sans Kannada", "Inter Variable", sans-serif',
  ml: '"Noto Sans Malayalam", "Inter Variable", sans-serif',
  'en-te': '"Inter Variable", "Noto Sans Telugu", sans-serif',
};

export function CertificatePage() {
  const { t, i18n } = useTranslation('certificates');
  const { certificateId = '' } = useParams();
  const appLocale = useAppStore((s) => s.locale);
  const pushToast = useAppStore((s) => s.pushToast);

  const [certLang, setCertLang] = useState<CertLangMode>(appLocale);
  const [cert, setCert] = useState<CertificateData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [exporting, setExporting] = useState<'pdf' | 'png' | null>(null);
  const [linkedInOpen, setLinkedInOpen] = useState(false);

  const certRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const verifyUrl = `${window.location.origin}/verify/${certificateId}`;

  useEffect(() => {
    setCertLang(appLocale);
  }, [appLocale]);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      setScale(w > 0 ? Math.min(1, w / 1123) : 1);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cert]);

  useEffect(() => {
    let active = true;
    fetchCertificate(certificateId)
      .then(async (data) => {
        if (!active) return;
        setCert(data);
        const qr = await QRCode.toDataURL(`${window.location.origin}/verify/${data.id}`, {
          width: 240,
          margin: 1,
          color: { dark: '#14243e', light: '#fdfbf5' },
        });
        if (active) setQrDataUrl(qr);
      })
      .catch((err) => active && setError(err instanceof Error ? err.message : 'Certificate not found.'));
    return () => {
      active = false;
    };
  }, [certificateId]);

  const isBilingual = certLang === 'en-te';
  const tc = (key: string, lang: LocaleCode) =>
    i18n.getFixedT(lang, 'certificates')(key);
  const primaryLang: LocaleCode = isBilingual ? 'en' : certLang;

  const waitFonts = async () => {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  };

  const handleDownloadPng = async () => {
    if (!certRef.current || !cert) return;
    setExporting('png');
    try {
      await waitFonts();
      const dataUrl = await toPng(certRef.current, {
        cacheBust: true,
        pixelRatio: 2.5,
        backgroundColor: '#fdfbf5',
        width: 1123,
        height: 794,
        style: { transform: 'none' },
      });
      const link = document.createElement('a');
      link.download = `${cert.id}-${certLang}-SQL-Professional-Certificate.png`;
      link.href = dataUrl;
      link.click();
      pushToast(t('toasts.pngSuccess'), 'ok');
    } catch {
      pushToast(t('toasts.pngError'), 'warn');
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!certRef.current || !cert) return;
    setExporting('pdf');
    try {
      await waitFonts();
      const dataUrl = await toPng(certRef.current, {
        cacheBust: true,
        pixelRatio: 2.5,
        backgroundColor: '#fdfbf5',
        width: 1123,
        height: 794,
        style: { transform: 'none' },
      });
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, 297, 210, undefined, 'FAST');
      pdf.save(`${cert.id}-${certLang}-SQL-Professional-Certificate.pdf`);
      pushToast(t('toasts.pdfSuccess'), 'ok');
    } catch {
      pushToast(t('toasts.pdfError'), 'warn');
    } finally {
      setExporting(null);
    }
  };

  const handleCopyVerify = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      pushToast(t('toasts.copiedLink'), 'ok');
    } catch {
      pushToast(verifyUrl, 'default');
    }
  };

  const handleShare = async () => {
    if (!cert) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${cert.candidateName} — ${cert.certificationTitle}`,
          text: `Verify my ${cert.certificationTitle} (${cert.percentage}%) issued by ${cert.issuerName}.`,
          url: verifyUrl,
        });
        return;
      } catch {
        // Fallback below
      }
    }
    handleCopyVerify();
  };

  return (
    <div className="app-shell--page">
      <div className="no-print">
        <AppHeader />
      </div>

      <div style={{ maxWidth: 1160, width: '100%', margin: '10px auto 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && (
          <div className="sq-card" style={{ padding: 24, color: 'var(--warn)', background: 'var(--warn-soft)' }}>
            {error}
          </div>
        )}

        {!cert && !error && (
          <div className="sq-card" style={{ padding: 28, textAlign: 'center', color: 'var(--muted)' }}>
            Loading certificate…
          </div>
        )}

        {cert && (
          <>
            {/* Action Toolbar */}
            <div
              className="sq-card no-print"
              style={{
                padding: '12px 16px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--ink-2)' }}>
                  <span>{t('actions.languageLabel')}:</span>
                  <select
                    value={certLang}
                    onChange={(e) => setCertLang(e.target.value as CertLangMode)}
                    aria-label={t('actions.languageLabel')}
                    style={{
                      height: 32,
                      lineHeight: '30px',
                      padding: '0 10px',
                      borderRadius: 8,
                      border: '1px solid var(--line-2)',
                      background: 'var(--surface-2)',
                      color: 'var(--ink)',
                      fontSize: 12,
                      fontWeight: 600,
                      verticalAlign: 'middle',
                    }}
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.native} ({l.name})
                      </option>
                    ))}
                    <option value="en-te">{t('actions.bilingualEnTe')}</option>
                  </select>
                </label>

                <button
                  type="button"
                  className="sq-btn sq-btn--sm sq-btn--primary"
                  onClick={handleDownloadPdf}
                  disabled={exporting !== null}
                >
                  <Download size={14} /> {exporting === 'pdf' ? t('actions.renderingPdf') : t('actions.downloadPdf')}
                </button>
                <button
                  type="button"
                  className="sq-btn sq-btn--sm"
                  onClick={handleDownloadPng}
                  disabled={exporting !== null}
                >
                  <ImageIcon size={14} /> {exporting === 'png' ? t('actions.renderingPng') : t('actions.downloadPng')}
                </button>
                <button type="button" className="sq-btn sq-btn--sm" onClick={() => window.print()}>
                  <Printer size={14} /> {t('actions.print')}
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" className="sq-btn sq-btn--sm" onClick={handleCopyVerify}>
                  <Copy size={13} /> {t('actions.copyVerifyLink')}
                </button>
                <button type="button" className="sq-btn sq-btn--sm" onClick={handleShare}>
                  <Share2 size={13} /> {t('actions.share')}
                </button>
                <button type="button" className="sq-btn sq-btn--sm" onClick={() => setLinkedInOpen(true)}>
                  <Linkedin size={13} /> {t('actions.addToLinkedIn')}
                </button>
                <Link to={`/verify/${cert.id}`} className="sq-btn sq-btn--sm" style={{ textDecoration: 'none' }}>
                  <ExternalLink size={13} /> {t('actions.verifyPage')}
                </Link>
              </div>
            </div>

            {/* Responsive Landscape A4 Certificate Wrapper */}
            <div
              ref={frameRef}
              className="sq-cert-frame"
              style={{
                width: '100%',
                height: Math.round(794 * scale),
                overflow: 'hidden',
                display: 'flex',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <div
                style={{
                  width: 1123,
                  height: 794,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top center',
                  flexShrink: 0,
                }}
              >
                <div
                  ref={certRef}
                  className="sq-certificate-a4"
                  style={{
                    width: 1123,
                    height: 794,
                    margin: '0 auto',
                    background: '#fdfbf5',
                    color: '#14243e',
                    position: 'relative',
                    padding: 28,
                    boxShadow: '0 22px 60px -24px rgba(20, 36, 62, 0.35)',
                    fontFamily: FONT_STACK_BY_CERT_LANG[certLang],
                    flexShrink: 0,
                  }}
                >
                  {/* Outer Navy Border */}
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      border: '6px solid #14243e',
                      padding: 10,
                      position: 'relative',
                    }}
                  >
                    {/* Inner Gold Border */}
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        border: '2px solid #b8923a',
                        padding: isBilingual ? '28px 50px 24px' : '36px 56px 30px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        position: 'relative',
                        background: 'radial-gradient(circle at 50% 0%, rgba(184,146,58,0.06), transparent 60%)',
                      }}
                    >
                      <CornerOrnament pos={{ top: 8, left: 8 }} />
                      <CornerOrnament pos={{ top: 8, right: 8 }} />
                      <CornerOrnament pos={{ bottom: 8, left: 8 }} />
                      <CornerOrnament pos={{ bottom: 8, right: 8 }} />

                      {/* Top Emblem & Titles */}
                      <div style={{ textAlign: 'center' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 10,
                            padding: '8px 20px',
                            borderRadius: 99,
                            background: '#14243e',
                            color: '#fdfbf5',
                            marginBottom: isBilingual ? 12 : 16,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <Database size={16} style={{ color: '#d8b45c', flexShrink: 0 }} />
                          <span style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                            {cert.issuerName}
                          </span>
                        </div>

                        <div
                          style={{
                            fontSize: primaryLang === 'en' ? 13.5 : 16,
                            fontWeight: 700,
                            letterSpacing: primaryLang === 'en' ? '0.3em' : '0.04em',
                            color: '#9c7824',
                            textTransform: primaryLang === 'en' ? 'uppercase' : 'none',
                            marginBottom: 4,
                          }}
                        >
                          {tc('certificateOfAchievement', primaryLang)}
                        </div>
                        {isBilingual && (
                          <div className="font-te" style={{ fontSize: 16, fontWeight: 700, color: '#9c7824', marginBottom: 6 }}>
                            {tc('certificateOfAchievement', 'te')}
                          </div>
                        )}

                        <h1
                          style={{
                            margin: 0,
                            fontSize: isBilingual ? 36 : primaryLang === 'en' ? 40 : 34,
                            fontWeight: 800,
                            letterSpacing: primaryLang === 'en' ? '-0.02em' : '0',
                            color: '#14243e',
                            lineHeight: 1.2,
                          }}
                        >
                          {tc('title', primaryLang)}
                        </h1>
                        {isBilingual && (
                          <div className="font-te" style={{ fontSize: 22, fontWeight: 700, color: '#14243e', marginTop: 4 }}>
                            {tc('title', 'te')}
                          </div>
                        )}
                      </div>

                      {/* Recipient & Body */}
                      <div style={{ textAlign: 'center', margin: '6px 0' }}>
                        <div style={{ fontSize: 15, color: '#4c596e', fontStyle: primaryLang === 'en' ? 'italic' : 'normal', marginBottom: 8 }}>
                          {tc('certifyThat', primaryLang)}
                          {isBilingual && (
                            <span className="font-te" style={{ marginLeft: 8, fontStyle: 'normal' }}>
                              / {tc('certifyThat', 'te')}
                            </span>
                          )}
                        </div>

                        <div
                          style={{
                            display: 'inline-block',
                            padding: '0 36px 6px',
                            borderBottom: '2.5px solid #b8923a',
                            fontSize: isBilingual ? 42 : 46,
                            fontWeight: 700,
                            letterSpacing: '-0.02em',
                            color: '#14243e',
                            minWidth: 400,
                          }}
                        >
                          {cert.candidateName}
                        </div>

                        <p
                          style={{
                            maxWidth: 820,
                            margin: isBilingual ? '12px auto 0' : '16px auto 0',
                            fontSize: isBilingual ? 13.5 : 15,
                            lineHeight: 1.6,
                            color: '#2e3c52',
                          }}
                        >
                          {tc('body', primaryLang)}
                        </p>
                        {isBilingual && (
                          <p
                            className="font-te"
                            style={{
                              maxWidth: 820,
                              margin: '6px auto 0',
                              fontSize: 13,
                              lineHeight: 1.6,
                              color: '#3f4f66',
                            }}
                          >
                            {tc('body', 'te')}
                          </p>
                        )}

                        {/* Score Strip */}
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 18,
                            marginTop: isBilingual ? 12 : 18,
                            padding: '9px 22px',
                            borderRadius: 10,
                            border: '1px solid #d7c38f',
                            background: 'rgba(184,146,58,0.08)',
                            fontSize: isBilingual ? 12.2 : 13,
                            color: '#14243e',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span style={{ whiteSpace: 'nowrap' }}>
                            {tc('scoreLabel', primaryLang)}{isBilingual ? ` / ${tc('scoreLabel', 'te')}` : ''}:{' '}
                            <strong style={{ fontFamily: 'var(--mono)' }}>{cert.scoreMarks}/{cert.maxMarks}</strong>
                          </span>
                          <span style={{ color: '#b8923a' }}>|</span>
                          <span style={{ whiteSpace: 'nowrap' }}>
                            {tc('percentageLabel', primaryLang)}{isBilingual ? ` / ${tc('percentageLabel', 'te')}` : ''}:{' '}
                            <strong style={{ fontFamily: 'var(--mono)' }}>{cert.percentage}%</strong>
                          </span>
                          <span style={{ color: '#b8923a' }}>|</span>
                          <span style={{ whiteSpace: 'nowrap' }}>
                            {tc('issuedLabel', primaryLang)}{isBilingual ? ` / ${tc('issuedLabel', 'te')}` : ''}:{' '}
                            <strong style={{ fontFamily: 'var(--mono)' }}>{cert.issueDate}</strong>
                          </span>
                        </div>
                      </div>

                      {/* Footer: Signature, QR, IDs */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr auto 1fr',
                          alignItems: 'end',
                          gap: 20,
                          paddingTop: 8,
                        }}
                      >
                        <div style={{ textAlign: 'left' }}>
                          <div
                            style={{
                              fontFamily: 'Georgia, serif',
                              fontStyle: 'italic',
                              fontSize: 21,
                              color: '#14243e',
                              paddingBottom: 4,
                              borderBottom: '1.5px solid #14243e',
                              width: 240,
                            }}
                          >
                            Structured Queries
                          </div>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#14243e', marginTop: 5 }}>
                            {tc('authorizedSignature', primaryLang)}
                            {isBilingual && <span className="font-te"> · {tc('authorizedSignature', 'te')}</span>}
                          </div>
                          <div style={{ fontSize: 10.5, color: '#5c697d' }}>
                            {tc('boardName', primaryLang)}
                          </div>
                        </div>

                        <div style={{ textAlign: 'center' }}>
                          {qrDataUrl && (
                            <div
                              style={{
                                padding: 5,
                                background: '#fdfbf5',
                                border: '1.5px solid #b8923a',
                                borderRadius: 8,
                                display: 'inline-block',
                              }}
                            >
                              <img src={qrDataUrl} alt={`QR code verifying ${cert.id}`} width={88} height={88} style={{ display: 'block' }} />
                            </div>
                          )}
                          <div style={{ fontSize: 9.5, fontWeight: 700, color: '#5c697d', marginTop: 3 }}>
                            {tc('scanToVerify', primaryLang)}
                          </div>
                        </div>

                        <div style={{ textAlign: 'right', fontSize: 11, color: '#2e3c52', lineHeight: 1.7 }}>
                          <div>
                            {tc('certificateIdLabel', primaryLang)}: <strong style={{ fontFamily: 'var(--mono)', color: '#14243e' }}>{cert.id}</strong>
                          </div>
                          <div>
                            {tc('verificationCodeLabel', primaryLang)}: <strong style={{ fontFamily: 'var(--mono)', color: '#14243e' }}>{cert.verificationCode}</strong>
                          </div>
                          <div style={{ fontSize: 9.5, color: '#6b7688', marginTop: 3 }}>
                            {tc('disclaimer', primaryLang)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add to LinkedIn Modal */}
      {linkedInOpen && cert && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print"
          onClick={() => setLinkedInOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 90,
            background: 'rgba(20, 19, 17, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div className="sq-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500, width: '100%', padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{t('linkedin.title')}</h2>
              <button type="button" className="sq-hud-btn" onClick={() => setLinkedInOpen(false)} aria-label="Close modal">
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--ink-2)' }}>{t('linkedin.instructions')}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5 }}>
              <CopyRow label={t('linkedin.name')} value={cert.certificationTitle} onCopy={(l) => pushToast(t('toasts.copiedField', { label: l }), 'ok')} />
              <CopyRow label={t('linkedin.issuer')} value={cert.issuerName} onCopy={(l) => pushToast(t('toasts.copiedField', { label: l }), 'ok')} />
              <CopyRow label={t('linkedin.issueDate')} value={cert.issueDate} onCopy={(l) => pushToast(t('toasts.copiedField', { label: l }), 'ok')} />
              <CopyRow label={t('linkedin.credentialId')} value={cert.id} onCopy={(l) => pushToast(t('toasts.copiedField', { label: l }), 'ok')} />
              <CopyRow label={t('linkedin.credentialUrl')} value={verifyUrl} onCopy={(l) => pushToast(t('toasts.copiedField', { label: l }), 'ok')} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CornerOrnament({ pos }: { pos: React.CSSProperties }) {
  return (
    <div style={{ position: 'absolute', width: 14, height: 14, border: '2px solid #b8923a', ...pos }} />
  );
}

function CopyRow({
  label,
  value,
  onCopy,
}: {
  label: string;
  value: string;
  onCopy: (label: string) => void;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        padding: '7px 10px',
        borderRadius: 8,
        background: 'var(--surface-2)',
        border: '1px solid var(--line)',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--muted)' }}>{label}</div>
        <div style={{ fontFamily: 'var(--mono)', fontSize: 11.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {value}
        </div>
      </div>
      <button
        type="button"
        className="sq-hud-btn"
        onClick={() => {
          navigator.clipboard?.writeText(value);
          onCopy(label);
        }}
        aria-label={`Copy ${label}`}
      >
        <Copy size={13} />
      </button>
    </div>
  );
}
