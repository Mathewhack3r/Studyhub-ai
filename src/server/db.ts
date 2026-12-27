import { getSupabase } from './supabase';
import { StudyDocument, StudySummary, Quiz, QuizAttempt, UserProfile, DashboardStats } from '../types';

export interface DbUser {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  salt: string;
  created_at: string;
}

export const db = {
  // ---------------- USER OPERATIONS ----------------
  async findUserByEmail(email: string): Promise<DbUser | null> {
    const supabase = getSupabase();
    if (!supabase) return null;
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email.trim().toLowerCase())
        .maybeSingle();

      if (error) {
        console.warn('[Db:findUserByEmail] Query warning:', error.message);
        return null;
      }
      return data as DbUser | null;
    } catch (err) {
      console.warn('[Db:findUserByEmail] Exception:', err);
      return null;
    }
  },

  async createUser(user: { id: string; email: string; name: string; passwordHash: string; salt: string }): Promise<DbUser | null> {
    const supabase = getSupabase();
    if (!supabase) return null;
    try {
      const record = {
        id: user.id,
        email: user.email.trim().toLowerCase(),
        name: user.name.trim(),
        password_hash: user.passwordHash,
        salt: user.salt,
        created_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('users')
        .insert(record)
        .select()
        .single();

      if (error) {
        console.warn('[Db:createUser] Insert warning:', error.message);
        return null;
      }
      return data as DbUser;
    } catch (err) {
      console.warn('[Db:createUser] Exception:', err);
      return null;
    }
  },

  // ---------------- DOCUMENT OPERATIONS ----------------
  async getDocumentsByUser(userId: string): Promise<StudyDocument[]> {
    const supabase = getSupabase();
    if (!supabase) return [];
    try {
      const { data, error } = await supabase
        .from('study_documents')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('[Db:getDocumentsByUser] Query error:', error.message);
        return [];
      }

      return (data || []).map((row: any) => ({
        id: row.id,
        userId: row.user_id,
        title: row.title,
        originalFileName: row.original_filename || row.title,
        fileType: row.file_type || 'txt',
        fileSizeBytes: Number(row.file_size) || 0,
        extractedText: row.extracted_text || '',
        wordCount: row.word_count || (row.extracted_text ? row.extracted_text.split(/\s+/).filter(Boolean).length : 0),
        subject: row.subject || undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at || row.created_at,
      }));
    } catch (err) {
      console.warn('[Db:getDocumentsByUser] Exception:', err);
      return [];
    }
  },

  async saveDocument(doc: StudyDocument): Promise<StudyDocument | null> {
    const supabase = getSupabase();
    if (!supabase) return null;
    try {
      const record = {
        id: doc.id,
        user_id: doc.userId,
        title: doc.title,
        original_filename: doc.originalFileName,
        file_type: doc.fileType,
        file_size: doc.fileSizeBytes,
        extracted_text: doc.extractedText,
        subject: doc.subject || null,
        created_at: doc.createdAt,
        updated_at: doc.updatedAt || doc.createdAt,
      };

      const { data, error } = await supabase
        .from('study_documents')
        .upsert(record)
        .select()
        .single();

      if (error) {
        console.warn('[Db:saveDocument] Upsert error:', error.message);
        return null;
      }

      return doc;
    } catch (err) {
      console.warn('[Db:saveDocument] Exception:', err);
      return null;
    }
  },

  async deleteDocument(documentId: string, userId: string): Promise<boolean> {
    const supabase = getSupabase();
    if (!supabase) return false;
    try {
      const { error } = await supabase
        .from('study_documents')
        .delete()
        .eq('id', documentId)
        .eq('user_id', userId);

      if (error) {
        console.warn('[Db:deleteDocument] Delete error:', error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('[Db:deleteDocument] Exception:', err);
      return false;
    }
  },

  // ---------------- SUMMARIES ----------------
  async getSummariesByUser(userId: string): Promise<StudySummary[]> {
    const supabase = getSupabase();
    if (!supabase) return [];
    try {
      const { data, error } = await supabase
        .from('study_summaries')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('[Db:getSummariesByUser] Query error:', error.message);
        return [];
      }

      return (data || []).map((row: any) => ({
        id: row.id,
        documentId: row.document_id,
        userId: row.user_id,
        overview: row.content || row.overview || '',
        keyConcepts: Array.isArray(row.key_points) ? row.key_points : [],
        definitions: Array.isArray(row.definitions) ? row.definitions : [],
        takeaways: Array.isArray(row.takeaways) ? row.takeaways : [],
        estimatedStudyTimeMinutes: row.estimated_minutes || 15,
        createdAt: row.created_at,
      }));
    } catch (err) {
      console.warn('[Db:getSummariesByUser] Exception:', err);
      return [];
    }
  },

  async saveSummary(summary: StudySummary): Promise<StudySummary | null> {
    const supabase = getSupabase();
    if (!supabase) return null;
    try {
      const record = {
        id: summary.id,
        document_id: summary.documentId,
        user_id: summary.userId,
        title: `Summary for Doc ${summary.documentId}`,
        content: summary.overview,
        key_points: summary.keyConcepts,
        definitions: summary.definitions,
        takeaways: summary.takeaways,
        created_at: summary.createdAt,
      };

      const { error } = await supabase
        .from('study_summaries')
        .upsert(record);

      if (error) {
        console.warn('[Db:saveSummary] Upsert error:', error.message);
        return null;
      }
      return summary;
    } catch (err) {
      console.warn('[Db:saveSummary] Exception:', err);
      return null;
    }
  },

  // ---------------- QUIZZES ----------------
  async getQuizzesByUser(userId: string): Promise<Quiz[]> {
    const supabase = getSupabase();
    if (!supabase) return [];
    try {
      const { data, error } = await supabase
        .from('quizzes')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('[Db:getQuizzesByUser] Query error:', error.message);
        return [];
      }

      return (data || []).map((row: any) => ({
        id: row.id,
        documentId: row.document_id,
        userId: row.user_id,
        title: row.title,
        questionCount: Array.isArray(row.questions) ? row.questions.length : 5,
        focus: row.focus || 'comprehensive',
        questions: row.questions || [],
        createdAt: row.created_at,
      }));
    } catch (err) {
      console.warn('[Db:getQuizzesByUser] Exception:', err);
      return [];
    }
  },

  async saveQuiz(quiz: Quiz): Promise<Quiz | null> {
    const supabase = getSupabase();
    if (!supabase) return null;
    try {
      const record = {
        id: quiz.id,
        document_id: quiz.documentId,
        user_id: quiz.userId,
        title: quiz.title,
        questions: quiz.questions,
        created_at: quiz.createdAt,
      };

      const { error } = await supabase
        .from('quizzes')
        .upsert(record);

      if (error) {
        console.warn('[Db:saveQuiz] Upsert error:', error.message);
        return null;
      }
      return quiz;
    } catch (err) {
      console.warn('[Db:saveQuiz] Exception:', err);
      return null;
    }
  },

  // ---------------- ATTEMPTS ----------------
  async getAttemptsByUser(userId: string): Promise<QuizAttempt[]> {
    const supabase = getSupabase();
    if (!supabase) return [];
    try {
      const { data, error } = await supabase
        .from('quiz_attempts')
        .select('*')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false });

      if (error) {
        console.warn('[Db:getAttemptsByUser] Query error:', error.message);
        return [];
      }

      return (data || []).map((row: any) => ({
        id: row.id,
        quizId: row.quiz_id,
        userId: row.user_id,
        documentId: row.document_id || '',
        score: row.score,
        totalQuestions: row.total_questions,
        percentage: Math.round((row.score / (row.total_questions || 1)) * 100),
        selectedAnswers: row.answers || {},
        timeSpentSeconds: row.time_spent_seconds || 0,
        completedAt: row.completed_at,
      }));
    } catch (err) {
      console.warn('[Db:getAttemptsByUser] Exception:', err);
      return [];
    }
  },

  async saveAttempt(attempt: QuizAttempt): Promise<QuizAttempt | null> {
    const supabase = getSupabase();
    if (!supabase) return null;
    try {
      const record = {
        id: attempt.id,
        quiz_id: attempt.quizId,
        user_id: attempt.userId,
        score: attempt.score,
        total_questions: attempt.totalQuestions,
        answers: attempt.selectedAnswers,
        time_spent_seconds: attempt.timeSpentSeconds,
        completed_at: attempt.completedAt,
      };

      const { error } = await supabase
        .from('quiz_attempts')
        .upsert(record);

      if (error) {
        console.warn('[Db:saveAttempt] Upsert error:', error.message);
        return null;
      }
      return attempt;
    } catch (err) {
      console.warn('[Db:saveAttempt] Exception:', err);
      return null;
    }
  },
};
