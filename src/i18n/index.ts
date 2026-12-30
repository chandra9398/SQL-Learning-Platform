import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enCommon from '@/locales/en/common.json';
import enLessons from '@/locales/en/lessons.json';
import enExams from '@/locales/en/exams.json';
import enCertificates from '@/locales/en/certificates.json';

import teCommon from '@/locales/te/common.json';
import teLessons from '@/locales/te/lessons.json';
import teExams from '@/locales/te/exams.json';
import teCertificates from '@/locales/te/certificates.json';

import hiCommon from '@/locales/hi/common.json';
import hiLessons from '@/locales/hi/lessons.json';
import hiExams from '@/locales/hi/exams.json';
import hiCertificates from '@/locales/hi/certificates.json';

import taCommon from '@/locales/ta/common.json';
import taLessons from '@/locales/ta/lessons.json';
import taExams from '@/locales/ta/exams.json';
import taCertificates from '@/locales/ta/certificates.json';

import knCommon from '@/locales/kn/common.json';
import knLessons from '@/locales/kn/lessons.json';
import knExams from '@/locales/kn/exams.json';
import knCertificates from '@/locales/kn/certificates.json';

import mlCommon from '@/locales/ml/common.json';
import mlLessons from '@/locales/ml/lessons.json';
import mlExams from '@/locales/ml/exams.json';
import mlCertificates from '@/locales/ml/certificates.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', short: 'EN', name: 'English', native: 'English', badge: 'GB' },
  { code: 'te', short: 'TE', name: 'Telugu', native: 'తెలుగు', badge: 'TE' },
  { code: 'hi', short: 'HI', name: 'Hindi', native: 'हिन्दी', badge: 'HI' },
  { code: 'ta', short: 'TA', name: 'Tamil', native: 'தமிழ்', badge: 'TA' },
  { code: 'kn', short: 'KN', name: 'Kannada', native: 'ಕನ್ನಡ', badge: 'KN' },
  { code: 'ml', short: 'ML', name: 'Malayalam', native: 'മലയാളം', badge: 'ML' },
] as const;

export const resources = {
  en: { common: enCommon, lessons: enLessons, exams: enExams, certificates: enCertificates },
  te: { common: teCommon, lessons: teLessons, exams: teExams, certificates: teCertificates },
  hi: { common: hiCommon, lessons: hiLessons, exams: hiExams, certificates: hiCertificates },
  ta: { common: taCommon, lessons: taLessons, exams: taExams, certificates: taCertificates },
  kn: { common: knCommon, lessons: knLessons, exams: knExams, certificates: knCertificates },
  ml: { common: mlCommon, lessons: mlLessons, exams: mlExams, certificates: mlCertificates },
};

i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: ['common', 'lessons', 'exams', 'certificates'],
  interpolation: { escapeValue: false },
});

export default i18n;
