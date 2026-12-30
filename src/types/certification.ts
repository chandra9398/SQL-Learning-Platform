export interface CandidateProfile {
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  organization: string;
  certificateDisplayName: string;
  examDate?: string;
}

export interface CertificationStatus {
  userToken: string;
  certificationTitle: string;
  issuerName: string;
  totalRequiredLessons: number;
  completedLessonsCount: number;
  remainingLessonSlugs: string[];
  completionPercentage: number;
  eligible: boolean;
  examConfig: {
    totalQuestions: number;
    mcqCount: number;
    practicalCount: number;
    durationMinutes: number;
    passingPercentage: number;
    maxMarks: number;
    negativeMarking: boolean;
    topics: string[];
  };
  candidateProfile: CandidateProfile | null;
  activeAttemptId: string | null;
  attemptsCount: number;
  latestCertificate: {
    id: string;
    candidate_name: string;
    issue_date: string;
    percentage: number;
  } | null;
}

export interface ExamQuestionClient {
  id: string;
  topic: string;
  questionType: string;
  marks: number;
  prompt: string;
  sqlSnippet: string | null;
  tablePreview: string | null;
  options: string[] | null;
  optionIndices?: number[] | null;
  selectedOptionIndex: number | null;
  submittedSql: string;
  flagged: boolean;
}

export interface ActiveExamResponse {
  attemptId: string;
  status: 'in_progress' | 'submitted' | 'expired';
  redirectToResults?: boolean;
  examTitle?: string;
  candidateName?: string;
  startedAt?: string;
  expiresAt?: string;
  durationMinutes?: number;
  totalQuestions?: number;
  maxMarks?: number;
  questions?: ExamQuestionClient[];
}

export interface TopicResult {
  topic: string;
  totalQuestions: number;
  correct: number;
  maxMarks: number;
  scoreMarks: number;
  percentage: number;
}

export interface CertificateData {
  id: string;
  candidateName: string;
  certificationTitle: string;
  scoreMarks: number;
  maxMarks: number;
  percentage: number;
  issueDate: string;
  issuerName: string;
  verificationCode: string;
  status: 'valid' | 'revoked';
}

export interface ExamResultBreakdownItem {
  number: number;
  id: string;
  topic: string;
  questionType: string;
  marks: number;
  marksAwarded: number;
  isCorrect: boolean;
  prompt: string;
  status: 'correct' | 'incorrect' | 'unanswered';
  explanation: string;
  testCaseA: { pass: boolean; reason: string } | null;
  testCaseB: { pass: boolean; reason: string } | null;
}

export interface ExamResultsResponse {
  attemptId: string;
  examTitle: string;
  candidateName: string;
  startedAt: string;
  submittedAt: string;
  status: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  maxMarks: number;
  scoreMarks: number;
  percentage: number;
  passingPercentage: number;
  passed: boolean;
  timeConsumedSeconds: number;
  topicReport: TopicResult[];
  certificate: CertificateData | null;
  breakdown: ExamResultBreakdownItem[];
}

export interface ExamHistoryItem {
  id: string;
  examTitle: string;
  candidateName: string;
  startedAt: string;
  submittedAt: string | null;
  status: string;
  totalQuestions: number;
  maxMarks: number;
  scoreMarks: number | null;
  percentage: number | null;
  passed: boolean;
  timeConsumedSeconds: number | null;
  certificateId: string | null;
  verificationCode: string | null;
}

export interface VerificationResponse {
  valid: boolean;
  status: string;
  certificateId: string;
  candidateName?: string;
  certificationTitle?: string;
  issueDate?: string;
  scoreMarks?: number;
  maxMarks?: number;
  percentage?: number;
  issuerName?: string;
  verificationCode?: string;
  disclaimer?: string;
  message?: string;
}
