export interface UserProfile {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface AuthResponse {
  user: UserProfile;
  token?: string;
  message?: string;
}

export type SupportedFileType = 'pdf' | 'docx' | 'txt';

export interface StudyDocument {
  id: string;
  userId: string;
  title: string;
  originalFileName: string;
  fileType: SupportedFileType;
  fileSizeBytes: number;
  extractedText: string;
  wordCount: number;
  subject?: string;
  createdAt: string;
  updatedAt: string;
  summaryId?: string;
  quizzesCount?: number;
}

export interface KeyConcept {
  topic: string;
  details: string;
  importance: 'core' | 'high' | 'medium';
}

export interface DefinitionItem {
  term: string;
  definition: string;
  context?: string;
}

export interface StudySummary {
  id: string;
  documentId: string;
  userId: string;
  overview: string;
  keyConcepts: KeyConcept[];
  definitions: DefinitionItem[];
  takeaways: string[];
  estimatedStudyTimeMinutes: number;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[]; // exactly 4 choices
  correctAnswerIndex: number; // 0, 1, 2, 3
  explanation: string;
  conceptTested: string;
}

export type QuizFocus = 'comprehensive' | 'core_concepts' | 'exam_prep';

export interface Quiz {
  id: string;
  documentId: string;
  userId: string;
  title: string;
  questionCount: number;
  focus: QuizFocus;
  questions: QuizQuestion[];
  createdAt: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  documentId: string;
  userId: string;
  selectedAnswers: Record<number, number>; // questionIndex -> selectedOptionIndex
  score: number;
  totalQuestions: number;
  percentage: number;
  timeSpentSeconds?: number;
  completedAt: string;
}

export interface DashboardStats {
  totalDocuments: number;
  totalQuizzesTaken: number;
  averageScorePercentage: number;
  totalStudyMinutesEstimated: number;
}
