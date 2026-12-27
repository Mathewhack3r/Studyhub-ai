import { StudyDocument, StudySummary, Quiz, QuizAttempt, UserProfile, UserAccount, DashboardStats } from '../types';

const STORAGE_KEYS = {
  CURRENT_USER: 'studyhub_current_user',
  USERS_LIST: 'studyhub_users_registry',
  ACCOUNTS_LIST: 'studyhub_user_accounts',
  DOCUMENTS_PREFIX: 'studyhub_user_docs_',
  SUMMARIES_PREFIX: 'studyhub_user_summaries_',
  QUIZZES_PREFIX: 'studyhub_user_quizzes_',
  ATTEMPTS_PREFIX: 'studyhub_user_attempts_',
};

// Default mock student for fast 1-click testing
export const DEMO_USER: UserProfile = {
  id: 'usr_demo_student_01',
  email: 'student@university.edu.ng',
  name: 'Tunde Adeleke',
  createdAt: '2026-08-20T08:00:00.000Z',
};

const DEMO_SALT = 'studyhub_demo_salt_2026';

// Client-side SHA-256 with salt helper to guarantee passwords are never stored in plaintext
export async function hashPasswordClient(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${password}:${salt}:studyhub_security_salt`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function generateClientSalt(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
}

export const storage = {
  // Account registry and auth operations
  getAccounts(): UserAccount[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ACCOUNTS_LIST);
      if (stored) {
        return JSON.parse(stored);
      }
      return [];
    } catch {
      return [];
    }
  },

  saveAccount(account: UserAccount): void {
    const accounts = this.getAccounts();
    const cleanEmail = account.email.toLowerCase();
    const existingIndex = accounts.findIndex(a => a.email.toLowerCase() === cleanEmail);
    if (existingIndex >= 0) {
      accounts[existingIndex] = account;
    } else {
      accounts.push(account);
    }
    localStorage.setItem(STORAGE_KEYS.ACCOUNTS_LIST, JSON.stringify(accounts));

    // Also update users registry
    const users = this.getAllUsers();
    if (!users.some(u => u.id === account.id)) {
      users.push({
        id: account.id,
        email: account.email,
        name: account.name,
        createdAt: account.createdAt,
      });
      localStorage.setItem(STORAGE_KEYS.USERS_LIST, JSON.stringify(users));
    }
  },

  findAccountByEmail(email: string): UserAccount | null {
    const cleanEmail = email.trim().toLowerCase();
    const accounts = this.getAccounts();
    return accounts.find(a => a.email.toLowerCase() === cleanEmail) || null;
  },

  async registerAccountLocally(name: string, email: string, password: string): Promise<UserProfile> {
    const cleanEmail = email.trim().toLowerCase();
    const existing = this.findAccountByEmail(cleanEmail);
    if (existing || cleanEmail === DEMO_USER.email.toLowerCase()) {
      throw new Error('An account with this email address already exists. Please sign in instead.');
    }

    const salt = generateClientSalt();
    const passwordHash = await hashPasswordClient(password, salt);
    const newAccount: UserAccount = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      email: cleanEmail,
      name: name.trim(),
      passwordHash,
      salt,
      createdAt: new Date().toISOString(),
    };

    this.saveAccount(newAccount);

    const userProfile: UserProfile = {
      id: newAccount.id,
      email: newAccount.email,
      name: newAccount.name,
      createdAt: newAccount.createdAt,
    };

    this.setCurrentUser(userProfile);
    return userProfile;
  },

  async validateCredentialsLocally(email: string, password: string): Promise<UserProfile | null> {
    const cleanEmail = email.trim().toLowerCase();

    // Check demo user
    if (cleanEmail === DEMO_USER.email.toLowerCase()) {
      return DEMO_USER;
    }

    const account = this.findAccountByEmail(cleanEmail);
    if (!account) return null;

    const computedHash = await hashPasswordClient(password, account.salt);
    if (computedHash === account.passwordHash) {
      return {
        id: account.id,
        email: account.email,
        name: account.name,
        createdAt: account.createdAt,
      };
    }
    return null;
  },

  getCurrentUser(): UserProfile | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  setCurrentUser(user: UserProfile | null): void {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
      const users = this.getAllUsers();
      if (!users.some(u => u.id === user.id)) {
        users.push(user);
        localStorage.setItem(STORAGE_KEYS.USERS_LIST, JSON.stringify(users));
      }
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  },

  getAllUsers(): UserProfile[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USERS_LIST);
      const parsed: UserProfile[] = stored ? JSON.parse(stored) : [];
      if (!parsed.some(u => u.id === DEMO_USER.id)) {
        parsed.unshift(DEMO_USER);
      }
      return parsed;
    } catch {
      return [DEMO_USER];
    }
  },

  // Document operations per user
  getDocuments(userId: string): StudyDocument[] {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEYS.DOCUMENTS_PREFIX}${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  saveDocument(userId: string, doc: StudyDocument): void {
    const docs = this.getDocuments(userId);
    const index = docs.findIndex(d => d.id === doc.id);
    if (index >= 0) {
      docs[index] = doc;
    } else {
      docs.unshift(doc);
    }
    localStorage.setItem(`${STORAGE_KEYS.DOCUMENTS_PREFIX}${userId}`, JSON.stringify(docs));
  },

  deleteDocument(userId: string, documentId: string): void {
    const docs = this.getDocuments(userId).filter(d => d.id !== documentId);
    localStorage.setItem(`${STORAGE_KEYS.DOCUMENTS_PREFIX}${userId}`, JSON.stringify(docs));

    // Also remove associated summaries, quizzes, attempts
    const summaries = this.getSummaries(userId).filter(s => s.documentId !== documentId);
    localStorage.setItem(`${STORAGE_KEYS.SUMMARIES_PREFIX}${userId}`, JSON.stringify(summaries));

    const quizzes = this.getQuizzes(userId).filter(q => q.documentId !== documentId);
    localStorage.setItem(`${STORAGE_KEYS.QUIZZES_PREFIX}${userId}`, JSON.stringify(quizzes));

    const attempts = this.getAttempts(userId).filter(a => a.documentId !== documentId);
    localStorage.setItem(`${STORAGE_KEYS.ATTEMPTS_PREFIX}${userId}`, JSON.stringify(attempts));
  },

  // Summary operations
  getSummaries(userId: string): StudySummary[] {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEYS.SUMMARIES_PREFIX}${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  getSummaryByDocumentId(userId: string, documentId: string): StudySummary | null {
    const summaries = this.getSummaries(userId);
    return summaries.find(s => s.documentId === documentId) || null;
  },

  saveSummary(userId: string, summary: StudySummary): void {
    const summaries = this.getSummaries(userId);
    const index = summaries.findIndex(s => s.id === summary.id || s.documentId === summary.documentId);
    if (index >= 0) {
      summaries[index] = summary;
    } else {
      summaries.unshift(summary);
    }
    localStorage.setItem(`${STORAGE_KEYS.SUMMARIES_PREFIX}${userId}`, JSON.stringify(summaries));

    // Update document summary reference
    const docs = this.getDocuments(userId);
    const docIndex = docs.findIndex(d => d.id === summary.documentId);
    if (docIndex >= 0) {
      docs[docIndex].summaryId = summary.id;
      docs[docIndex].updatedAt = new Date().toISOString();
      localStorage.setItem(`${STORAGE_KEYS.DOCUMENTS_PREFIX}${userId}`, JSON.stringify(docs));
    }
  },

  // Quiz operations
  getQuizzes(userId: string): Quiz[] {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEYS.QUIZZES_PREFIX}${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  getQuizzesByDocumentId(userId: string, documentId: string): Quiz[] {
    return this.getQuizzes(userId).filter(q => q.documentId === documentId);
  },

  getQuizById(userId: string, quizId: string): Quiz | null {
    return this.getQuizzes(userId).find(q => q.id === quizId) || null;
  },

  saveQuiz(userId: string, quiz: Quiz): void {
    const quizzes = this.getQuizzes(userId);
    quizzes.unshift(quiz);
    localStorage.setItem(`${STORAGE_KEYS.QUIZZES_PREFIX}${userId}`, JSON.stringify(quizzes));

    // Update document quizzesCount
    const docs = this.getDocuments(userId);
    const docIndex = docs.findIndex(d => d.id === quiz.documentId);
    if (docIndex >= 0) {
      docs[docIndex].quizzesCount = (docs[docIndex].quizzesCount || 0) + 1;
      docs[docIndex].updatedAt = new Date().toISOString();
      localStorage.setItem(`${STORAGE_KEYS.DOCUMENTS_PREFIX}${userId}`, JSON.stringify(docs));
    }
  },

  // Attempt operations
  getAttempts(userId: string): QuizAttempt[] {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEYS.ATTEMPTS_PREFIX}${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  getAttemptsByDocumentId(userId: string, documentId: string): QuizAttempt[] {
    return this.getAttempts(userId).filter(a => a.documentId === documentId);
  },

  saveAttempt(userId: string, attempt: QuizAttempt): void {
    const attempts = this.getAttempts(userId);
    attempts.unshift(attempt);
    localStorage.setItem(`${STORAGE_KEYS.ATTEMPTS_PREFIX}${userId}`, JSON.stringify(attempts));
  },

  // Dashboard calculations
  getDashboardStats(userId: string): DashboardStats {
    const docs = this.getDocuments(userId);
    const attempts = this.getAttempts(userId);
    const summaries = this.getSummaries(userId);

    const totalQuizzesTaken = attempts.length;
    const averageScorePercentage =
      totalQuizzesTaken > 0
        ? Math.round(attempts.reduce((acc, curr) => acc + curr.percentage, 0) / totalQuizzesTaken)
        : 0;

    const totalStudyMinutesEstimated = summaries.reduce(
      (acc, s) => acc + (s.estimatedStudyTimeMinutes || 15),
      0
    );

    return {
      totalDocuments: docs.length,
      totalQuizzesTaken,
      averageScorePercentage,
      totalStudyMinutesEstimated,
    };
  },
};
