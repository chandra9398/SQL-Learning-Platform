import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import i18n from '@/i18n';
import { SearchPalette } from '@/components/layout/SearchPalette';
import { ToastHost } from '@/components/common/ToastHost';
import { useAppStore } from '@/store/useAppStore';
import { Home } from '@/pages/Home';
import { LessonPage } from '@/pages/LessonPage';
import { TablePage } from '@/pages/TablePage';
import { PracticePage } from '@/pages/PracticePage';
import { ChallengesPage } from '@/pages/ChallengesPage';
import { CheatsheetsPage } from '@/pages/CheatsheetsPage';
import { ProgressPage } from '@/pages/ProgressPage';
import { CertificationDashboardPage } from '@/pages/CertificationDashboardPage';
import { CandidateFormPage } from '@/pages/CandidateFormPage';
import { ExamPage } from '@/pages/ExamPage';
import { ExamResultPage } from '@/pages/ExamResultPage';
import { CertificatePage } from '@/pages/CertificatePage';
import { ExamHistoryPage } from '@/pages/ExamHistoryPage';
import { VerifyCertificatePage } from '@/pages/VerifyCertificatePage';
import { NotFound } from '@/pages/NotFound';

export function App() {
  const theme = useAppStore((s) => s.theme);
  const locale = useAppStore((s) => s.locale);
  const density = useAppStore((s) => s.settings.density);
  const reducedMotion = useAppStore((s) => s.settings.reducedMotion);

  useEffect(() => {
    const valid = ['en', 'te', 'hi', 'ta', 'kn', 'ml'].includes(locale) ? locale : 'en';
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-density', density);
    root.setAttribute('data-reduced-motion', String(reducedMotion));
    root.setAttribute('lang', valid);
    root.setAttribute('data-lang', valid);
    if (i18n.language !== valid) {
      i18n.changeLanguage(valid);
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#141311' : '#f3f0e9');
    }
  }, [theme, locale, density, reducedMotion]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/lessons/:slug/:step" element={<LessonPage />} />
        <Route path="/lessons/:slug" element={<LessonPage />} />
        <Route path="/tables" element={<Navigate to="/tables/1" replace />} />
        <Route path="/tables/:tableId" element={<TablePage />} />
        <Route path="/practice" element={<PracticePage />} />
        <Route path="/challenges" element={<ChallengesPage />} />
        <Route path="/cheatsheets" element={<CheatsheetsPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/certification" element={<CertificationDashboardPage />} />
        <Route path="/certification/register" element={<CandidateFormPage />} />
        <Route path="/certification/exam/:attemptId" element={<ExamPage />} />
        <Route path="/certification/results/:attemptId" element={<ExamResultPage />} />
        <Route path="/certification/certificate/:certificateId" element={<CertificatePage />} />
        <Route path="/certification/history" element={<ExamHistoryPage />} />
        <Route path="/verify/:certificateId" element={<VerifyCertificatePage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <SearchPalette />
      <ToastHost />
    </BrowserRouter>
  );
}
export default App;
