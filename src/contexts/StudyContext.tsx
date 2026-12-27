import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  StudyDocument,
  StudySummary,
  Quiz,
  QuizAttempt,
  DashboardStats,
  QuizFocus,
} from '../types';
import { useAuth } from './AuthContext';
import { storage } from '../lib/storage';
import { extractTextFromFile, SAMPLE_STUDY_MATERIALS } from '../lib/extractor';

interface StudyContextType {
  documents: StudyDocument[];
  activeDocument: StudyDocument | null;
  activeSummary: StudySummary | null;
  activeQuizzes: Quiz[];
  activeAttempts: QuizAttempt[];
  stats: DashboardStats;
  isGeneratingSummary: boolean;
  isGeneratingQuiz: boolean;
  isUploading: boolean;
  error: string | null;
  clearError: () => void;
  selectDocument: (docId: string | null) => void;
  uploadDocument: (file: File) => Promise<StudyDocument>;
  loadSampleDocument: (sampleIndex: number) => Promise<StudyDocument>;
  deleteDocument: (docId: string) => Promise<void>;
  generateSummary: (documentId: string, forceRegenerate?: boolean) => Promise<StudySummary>;
  generateQuiz: (documentId: string, questionCount: number, focus: QuizFocus) => Promise<Quiz>;
  submitQuizAttempt: (quiz: Quiz, selectedAnswers: Record<number, number>) => Promise<QuizAttempt>;
  refreshState: () => void;
}

const StudyContext = createContext<StudyContextType | undefined>(undefined);

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();

  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  const [activeSummary, setActiveSummary] = useState<StudySummary | null>(null);
  const [activeQuizzes, setActiveQuizzes] = useState<Quiz[]>([]);
  const [activeAttempts, setActiveAttempts] = useState<QuizAttempt[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalDocuments: 0,
    totalQuizzesTaken: 0,
    averageScorePercentage: 0,
    totalStudyMinutesEstimated: 0,
  });

  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = () => setError(null);

  // Sync state whenever user or active document changes
  const refreshState = useCallback(async () => {
    if (!currentUser) {
      setDocuments([]);
      setActiveDocumentId(null);
      setActiveSummary(null);
      setActiveQuizzes([]);
      setActiveAttempts([]);
      setStats({
        totalDocuments: 0,
        totalQuizzesTaken: 0,
        averageScorePercentage: 0,
        totalStudyMinutesEstimated: 0,
      });
      return;
    }

    // 1. Load local cache immediately for responsive feel
    const cachedDocs = storage.getDocuments(currentUser.id);
    setDocuments(cachedDocs);
    setStats(storage.getDashboardStats(currentUser.id));

    if (activeDocumentId) {
      const doc = cachedDocs.find(d => d.id === activeDocumentId);
      if (doc) {
        setActiveSummary(storage.getSummaryByDocumentId(currentUser.id, activeDocumentId));
        setActiveQuizzes(storage.getQuizzesByDocumentId(currentUser.id, activeDocumentId));
        setActiveAttempts(storage.getAttemptsByDocumentId(currentUser.id, activeDocumentId));
      } else {
        setActiveDocumentId(null);
        setActiveSummary(null);
        setActiveQuizzes([]);
        setActiveAttempts([]);
      }
    } else {
      setActiveSummary(null);
      setActiveQuizzes([]);
      setActiveAttempts([]);
    }

    // 2. Fetch latest server/database state in the background
    try {
      const [docsRes, sumRes, quizRes, attRes] = await Promise.all([
        fetch(`/api/documents?userId=${encodeURIComponent(currentUser.id)}`).then(r => r.json()).catch(() => null),
        fetch(`/api/summaries?userId=${encodeURIComponent(currentUser.id)}`).then(r => r.json()).catch(() => null),
        fetch(`/api/quizzes?userId=${encodeURIComponent(currentUser.id)}`).then(r => r.json()).catch(() => null),
        fetch(`/api/attempts?userId=${encodeURIComponent(currentUser.id)}`).then(r => r.json()).catch(() => null),
      ]);

      if (Array.isArray(docsRes) && docsRes.length > 0) {
        // Merge and update cache
        docsRes.forEach(d => storage.saveDocument(currentUser.id, d));
        setDocuments(docsRes);
      }

      if (Array.isArray(sumRes) && sumRes.length > 0) {
        sumRes.forEach(s => storage.saveSummary(currentUser.id, s));
      }

      if (Array.isArray(quizRes) && quizRes.length > 0) {
        quizRes.forEach(q => storage.saveQuiz(currentUser.id, q));
      }

      if (Array.isArray(attRes) && attRes.length > 0) {
        attRes.forEach(a => storage.saveAttempt(currentUser.id, a));
      }

      // Update computed stats
      setStats(storage.getDashboardStats(currentUser.id));

      if (activeDocumentId) {
        setActiveSummary(storage.getSummaryByDocumentId(currentUser.id, activeDocumentId));
        setActiveQuizzes(storage.getQuizzesByDocumentId(currentUser.id, activeDocumentId));
        setActiveAttempts(storage.getAttemptsByDocumentId(currentUser.id, activeDocumentId));
      }
    } catch (e) {
      console.warn('[StudyContext] Background cloud sync note:', e);
    }
  }, [currentUser, activeDocumentId]);

  useEffect(() => {
    refreshState();
  }, [refreshState]);

  // Seed default sample documents for first-time demo student if empty
  useEffect(() => {
    if (currentUser && currentUser.id === 'usr_demo_student_01') {
      const existingDocs = storage.getDocuments(currentUser.id);
      if (existingDocs.length === 0) {
        const sample1 = SAMPLE_STUDY_MATERIALS[0];
        const newDoc: StudyDocument = {
          id: `doc_seed_${Date.now()}_1`,
          userId: currentUser.id,
          title: sample1.title,
          originalFileName: sample1.fileName,
          fileType: sample1.fileType,
          fileSizeBytes: 4200,
          extractedText: sample1.text,
          wordCount: sample1.text.split(/\s+/).filter(Boolean).length,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        // Cache locally and sync with server
        storage.saveDocument(currentUser.id, newDoc);
        fetch('/api/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newDoc),
        }).catch(() => {});

        refreshState();
      }
    }
  }, [currentUser, refreshState]);

  const selectDocument = (docId: string | null) => {
    setActiveDocumentId(docId);
  };

  const uploadDocument = async (file: File): Promise<StudyDocument> => {
    if (!currentUser) throw new Error('User not authenticated');
    setIsUploading(true);
    setError(null);

    try {
      const extracted = await extractTextFromFile(file);
      const newDoc: StudyDocument = {
        id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        userId: currentUser.id,
        title: file.name.replace(/\.[^/.]+$/, ''),
        originalFileName: file.name,
        fileType: extracted.fileType,
        fileSizeBytes: extracted.fileSizeBytes,
        extractedText: extracted.text,
        wordCount: extracted.wordCount,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // 1. Optimistic local cache update
      storage.saveDocument(currentUser.id, newDoc);
      setActiveDocumentId(newDoc.id);

      // 2. Cloud Server database persistence
      try {
        await fetch('/api/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newDoc),
        });
      } catch (cloudErr) {
        console.warn('[StudyContext] Cloud sync error for uploadDocument:', cloudErr);
      }

      refreshState();
      return newDoc;
    } catch (err: any) {
      const msg = err.message || 'Failed to upload and extract document text.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const loadSampleDocument = async (sampleIndex: number): Promise<StudyDocument> => {
    if (!currentUser) throw new Error('User not authenticated');
    setError(null);
    const sample = SAMPLE_STUDY_MATERIALS[sampleIndex] || SAMPLE_STUDY_MATERIALS[0];

    const newDoc: StudyDocument = {
      id: `doc_sample_${Date.now()}_${sampleIndex}`,
      userId: currentUser.id,
      title: sample.title,
      originalFileName: sample.fileName,
      fileType: sample.fileType,
      fileSizeBytes: 5000,
      extractedText: sample.text,
      wordCount: sample.text.split(/\s+/).filter(Boolean).length,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    storage.saveDocument(currentUser.id, newDoc);
    setActiveDocumentId(newDoc.id);

    try {
      await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDoc),
      });
    } catch (e) {
      console.warn('[StudyContext] Sample doc cloud sync error:', e);
    }

    refreshState();
    return newDoc;
  };

  const deleteDocument = async (docId: string) => {
    if (!currentUser) return;
    storage.deleteDocument(currentUser.id, docId);
    if (activeDocumentId === docId) {
      setActiveDocumentId(null);
    }

    try {
      await fetch(`/api/documents/${docId}?userId=${encodeURIComponent(currentUser.id)}`, {
        method: 'DELETE',
      });
    } catch (e) {
      console.warn('[StudyContext] Delete document cloud sync error:', e);
    }

    refreshState();
  };

  const generateSummary = async (documentId: string, forceRegenerate = false): Promise<StudySummary> => {
    if (!currentUser) throw new Error('User not authenticated');
    
    // Check cache unless forced
    if (!forceRegenerate) {
      const cached = storage.getSummaryByDocumentId(currentUser.id, documentId);
      if (cached) {
        setActiveSummary(cached);
        return cached;
      }
    }

    const doc = documents.find(d => d.id === documentId) || storage.getDocuments(currentUser.id).find(d => d.id === documentId);
    if (!doc) throw new Error('Document not found');

    setIsGeneratingSummary(true);
    setError(null);

    try {
      const response = await fetch('/api/gemini/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: doc.extractedText,
          title: doc.title,
          documentId: doc.id,
          userId: currentUser.id,
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || 'Server failed to generate summary.');
      }

      const summary: StudySummary = await response.json();
      
      // Save locally
      storage.saveSummary(currentUser.id, summary);

      // Persist to Cloud Database
      try {
        await fetch('/api/summaries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(summary),
        });
      } catch (e) {
        console.warn('[StudyContext] Save summary cloud sync error:', e);
      }

      setActiveSummary(summary);
      refreshState();
      return summary;
    } catch (err: any) {
      const msg = err.message || 'Failed to generate study summary.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const generateQuiz = async (
    documentId: string,
    questionCount: number,
    focus: QuizFocus
  ): Promise<Quiz> => {
    if (!currentUser) throw new Error('User not authenticated');

    const doc = documents.find(d => d.id === documentId) || storage.getDocuments(currentUser.id).find(d => d.id === documentId);
    if (!doc) throw new Error('Document not found');

    setIsGeneratingQuiz(true);
    setError(null);

    try {
      const response = await fetch('/api/gemini/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: doc.extractedText,
          title: doc.title,
          questionCount,
          focus,
          documentId: doc.id,
          userId: currentUser.id,
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || 'Server failed to generate practice quiz.');
      }

      const quiz: Quiz = await response.json();
      
      // Save locally
      storage.saveQuiz(currentUser.id, quiz);

      // Persist to Cloud Database
      try {
        await fetch('/api/quizzes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(quiz),
        });
      } catch (e) {
        console.warn('[StudyContext] Save quiz cloud sync error:', e);
      }

      refreshState();
      return quiz;
    } catch (err: any) {
      const msg = err.message || 'Failed to generate practice quiz.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const submitQuizAttempt = async (quiz: Quiz, selectedAnswers: Record<number, number>): Promise<QuizAttempt> => {
    if (!currentUser) throw new Error('User not authenticated');

    let correctCount = 0;
    quiz.questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctAnswerIndex) {
        correctCount++;
      }
    });

    const totalQuestions = quiz.questions.length;
    const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const attempt: QuizAttempt = {
      id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      quizId: quiz.id,
      documentId: quiz.documentId,
      userId: currentUser.id,
      selectedAnswers,
      score: correctCount,
      totalQuestions,
      percentage,
      completedAt: new Date().toISOString(),
    };

    // Save locally
    storage.saveAttempt(currentUser.id, attempt);

    // Persist to Cloud Database
    try {
      await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(attempt),
      });
    } catch (e) {
      console.warn('[StudyContext] Save attempt cloud sync error:', e);
    }

    refreshState();
    return attempt;
  };

  const activeDocument = documents.find(d => d.id === activeDocumentId) || null;

  return (
    <StudyContext.Provider
      value={{
        documents,
        activeDocument,
        activeSummary,
        activeQuizzes,
        activeAttempts,
        stats,
        isGeneratingSummary,
        isGeneratingQuiz,
        isUploading,
        error,
        clearError,
        selectDocument,
        uploadDocument,
        loadSampleDocument,
        deleteDocument,
        generateSummary,
        generateQuiz,
        submitQuizAttempt,
        refreshState,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
};

export const useStudy = (): StudyContextType => {
  const context = useContext(StudyContext);
  if (!context) {
    throw new Error('useStudy must be used within a StudyProvider');
  }
  return context;
};
