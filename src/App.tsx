import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { StudyProvider, useStudy } from './contexts/StudyContext';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { AuthModal } from './components/auth/AuthModal';
import { LandingHero } from './components/landing/LandingHero';
import { StatsOverview } from './components/dashboard/StatsOverview';
import { DocumentUpload } from './components/dashboard/DocumentUpload';
import { MaterialsList } from './components/dashboard/MaterialsList';
import { DocumentStudyView } from './components/study/DocumentStudyView';
import { QuizPlayer } from './components/study/QuizPlayer';
import { QuizReview } from './components/study/QuizReview';
import { Quiz, QuizAttempt } from './types';
import { PlusCircle, X } from 'lucide-react';

const MainContent: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { activeDocument, selectDocument, refreshState } = useStudy();

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  // Active quiz session states
  const [playingQuiz, setPlayingQuiz] = useState<Quiz | null>(null);
  const [reviewingAttempt, setReviewingAttempt] = useState<{ quiz: Quiz; attempt: QuizAttempt } | null>(null);

  const handleOpenStudy = (docId: string) => {
    setPlayingQuiz(null);
    setReviewingAttempt(null);
    selectDocument(docId);
  };

  const handleStartQuiz = (quiz: Quiz) => {
    setReviewingAttempt(null);
    setPlayingQuiz(quiz);
  };

  const handleQuizFinished = (attempt: QuizAttempt) => {
    if (playingQuiz) {
      setReviewingAttempt({ quiz: playingQuiz, attempt });
      setPlayingQuiz(null);
    }
  };

  const handleRetakeQuiz = () => {
    if (reviewingAttempt) {
      const quiz = reviewingAttempt.quiz;
      setReviewingAttempt(null);
      setPlayingQuiz(quiz);
    }
  };

  const handleBackToStudy = () => {
    setReviewingAttempt(null);
    setPlayingQuiz(null);
  };

  const handleGenerateNewQuiz = () => {
    setReviewingAttempt(null);
    setPlayingQuiz(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-slate-900 selection:bg-blue-100 selection:text-blue-900 font-sans">
      <Header
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onGoHome={() => {
          setPlayingQuiz(null);
          setReviewingAttempt(null);
          selectDocument(null);
        }}
        onOpenUpload={() => setIsUploadModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {!isAuthenticated ? (
          <LandingHero onOpenAuth={() => setIsAuthModalOpen(true)} />
        ) : reviewingAttempt ? (
          <QuizReview
            quiz={reviewingAttempt.quiz}
            attempt={reviewingAttempt.attempt}
            onRetake={handleRetakeQuiz}
            onBackToStudy={handleBackToStudy}
            onGenerateNew={handleGenerateNewQuiz}
          />
        ) : playingQuiz ? (
          <QuizPlayer
            quiz={playingQuiz}
            onFinish={handleQuizFinished}
            onCancel={() => setPlayingQuiz(null)}
          />
        ) : activeDocument ? (
          <DocumentStudyView
            document={activeDocument}
            onBack={() => selectDocument(null)}
            onStartQuiz={handleStartQuiz}
            onReviewAttempt={(quiz, attempt) => setReviewingAttempt({ quiz, attempt })}
          />
        ) : (
          <div className="space-y-6">
            {/* Dashboard Stats */}
            <StatsOverview />

            {/* Quick Upload Banner Card */}
            <DocumentUpload onSuccess={() => setIsUploadModalOpen(false)} />

            {/* Materials Library */}
            <MaterialsList
              onOpenStudy={handleOpenStudy}
              onOpenUpload={() => window.scrollTo({ top: 120, behavior: 'smooth' })}
            />
          </div>
        )}
      </main>

      <Footer />

      {/* Auth Modal */}
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />

      {/* Quick Upload Modal popup if triggered from header */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl border border-stone-200 w-full max-w-2xl overflow-hidden relative">
            <div className="p-4 border-b border-stone-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Upload New Study Material</h3>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <DocumentUpload
                onSuccess={() => {
                  setIsUploadModalOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <StudyProvider>
        <MainContent />
      </StudyProvider>
    </AuthProvider>
  );
}
