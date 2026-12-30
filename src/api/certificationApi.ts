import type {
  ActiveExamResponse,
  CandidateProfile,
  CertificateData,
  CertificationStatus,
  ExamHistoryItem,
  ExamResultsResponse,
  VerificationResponse,
} from '@/types/certification';
import type { SqlQueryResult } from '@/types';

const TOKEN_KEY = 'structured-queries-user-token-v1';
const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(/\/+$/, '');

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export function getUserToken(): string {
  try {
    let tok = localStorage.getItem(TOKEN_KEY);
    if (!tok || tok.length < 16) {
      const bytes = new Uint8Array(24);
      crypto.getRandomValues(bytes);
      tok = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(TOKEN_KEY, tok);
    }
    return tok;
  } catch {
    return 'ephemeral-session-token-0001';
  }
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getUserToken();
  const res = await fetch(apiUrl(url), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-User-Token': token,
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.error || body?.message || `HTTP ${res.status}`);
  }
  return body as T;
}

export async function syncCompletedLessons(completedLessonSlugs: string[]) {
  return apiFetch<{
    token: string;
    completedLessonSlugs: string[];
    requiredCount: number;
    completionPercentage: number;
    eligible: boolean;
  }>('/api/users/sync', {
    method: 'POST',
    body: JSON.stringify({ completedLessonSlugs }),
  });
}

export function fetchCertificationStatus() {
  return apiFetch<CertificationStatus>('/api/certification/status');
}

export function saveCandidateProfile(profile: Omit<CandidateProfile, 'id' | 'examDate'>) {
  return apiFetch<CandidateProfile>('/api/candidates', {
    method: 'POST',
    body: JSON.stringify(profile),
  });
}

export function startExam() {
  return apiFetch<{
    attemptId: string;
    candidateName: string;
    startedAt: string;
    expiresAt: string;
    totalQuestions: number;
    maxMarks: number;
  }>('/api/exams/start', { method: 'POST' });
}

export function fetchExamAttempt(attemptId: string) {
  return apiFetch<ActiveExamResponse>(`/api/exams/${encodeURIComponent(attemptId)}`);
}

export function saveExamAnswer(
  attemptId: string,
  payload: {
    questionId: string;
    selectedOptionIndex?: number | null;
    submittedSql?: string;
    flagged?: boolean;
  },
) {
  return apiFetch<{ ok: boolean; savedAt: string }>(
    `/api/exams/${encodeURIComponent(attemptId)}/answer`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  );
}

export function runExamSqlPreview(attemptId: string, sql: string) {
  return apiFetch<SqlQueryResult>(`/api/exams/${encodeURIComponent(attemptId)}/run-sql`, {
    method: 'POST',
    body: JSON.stringify({ sql }),
  });
}

export function submitExamAttempt(attemptId: string) {
  return apiFetch<{
    attemptId: string;
    status: string;
    scoreMarks: number;
    maxMarks: number;
    percentage: number;
    passed: boolean;
    certificateId: string | null;
  }>(`/api/exams/${encodeURIComponent(attemptId)}/submit`, { method: 'POST' });
}

export function fetchExamResults(attemptId: string) {
  return apiFetch<ExamResultsResponse>(`/api/exams/${encodeURIComponent(attemptId)}/results`);
}

export function fetchExamHistory() {
  return apiFetch<{ attempts: ExamHistoryItem[] }>('/api/exams/history');
}

export function fetchCertificate(certificateId: string) {
  return apiFetch<CertificateData>(`/api/certificates/${encodeURIComponent(certificateId)}`);
}

export async function verifyCertificatePublic(certificateId: string): Promise<VerificationResponse> {
  const res = await fetch(apiUrl(`/api/verify/${encodeURIComponent(certificateId)}`));
  const body = await res.json().catch(() => ({}));
  return body as VerificationResponse;
}
