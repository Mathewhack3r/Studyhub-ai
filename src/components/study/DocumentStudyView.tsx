import React, { useState } from 'react';
import {
  BookOpen,
  HelpCircle,
  FileText,
  ArrowLeft,
  Calendar,
  Sparkles,
  Plus,
  Play,
  RotateCcw,
  CheckCircle2,
  Clock,
  Copy,
  Check,
} from 'lucide-react';
import { StudyDocument, Quiz, QuizAttempt } from '../../types';
import { useStudy } from '../../contexts/StudyContext';
import { SummaryViewer } from './SummaryViewer';
import { QuizGeneratorModal } from './QuizGeneratorModal';

interface DocumentStudyViewProps {
  document: StudyDocument;
  onBack: () => void;
  onStartQuiz: (quiz: Quiz) => void;
  onReviewAttempt: (quiz: Quiz, attempt: QuizAttempt) => void;
}

export const DocumentStudyView: React.FC<DocumentStudyViewProps> = ({
  document,
  onBack,
  onStartQuiz,
  onReviewAttempt,
}) => {
  const { activeSummary, activeQuizzes, activeAttempts } = useStudy();
  const [activeTab, setActiveTab] = useState<'summary' | 'quizzes' | 'original'>('summary');
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [copiedRawText, setCopiedRawText] = useState(false);

  const handleCopyRawText = () => {
    navigator.clipboard.writeText(document.extractedText);
    setCopiedRawText(true);
    setTimeout(() => setCopiedRawText(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Document Header Banner */}
      <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <button
              onClick={onBack}
              className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" />
              Back to Dashboard Library
            </button>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span
                className={`px-2 py-0.5 text-[11px] font-bold rounded uppercase tracking-wider ${
                  document.fileType === 'pdf'
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : document.fileType === 'docx'
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {document.fileType}
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                {document.title}
              </h1>
            </div>

            <p className="text-xs text-slate-500 flex items-center space-x-3">
              <span>{document.wordCount.toLocaleString()} words</span>
              <span>•</span>
              <span>{document.originalFileName}</span>
            </p>
          </div>

          {/* Quick CTA */}
          <div className="flex items-center space-x-2 shrink-0">
            <button
              id="study-top-create-quiz-btn"
              onClick={() => setIsQuizModalOpen(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-md transition-colors shadow-2xs flex items-center space-x-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate Quiz</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-stone-200 mt-6 -mb-5">
          <button
            id="tab-btn-summary"
            onClick={() => setActiveTab('summary')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors flex items-center space-x-2 ${
              activeTab === 'summary'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>AI Study Summary</span>
            {activeSummary && (
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            )}
          </button>

          <button
            id="tab-btn-quizzes"
            onClick={() => setActiveTab('quizzes')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors flex items-center space-x-2 ${
              activeTab === 'quizzes'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>Practice Quizzes ({activeQuizzes.length})</span>
          </button>

          <button
            id="tab-btn-original"
            onClick={() => setActiveTab('original')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors flex items-center space-x-2 ${
              activeTab === 'original'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Extracted Document Text</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'summary' && (
        <SummaryViewer
          document={document}
          summary={activeSummary}
          onOpenQuizModal={() => setIsQuizModalOpen(true)}
        />
      )}

      {activeTab === 'quizzes' && (
        <div className="space-y-6">
          {/* Top Bar */}
          <div className="bg-white rounded-xl border border-stone-200 p-4 sm:p-5 flex items-center justify-between shadow-2xs">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Practice Quizzes & Attempts</h2>
              <p className="text-xs text-slate-500">
                Test your mastery with tailored multiple-choice examinations
              </p>
            </div>
            <button
              onClick={() => setIsQuizModalOpen(true)}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md transition-colors shadow-2xs flex items-center"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              New Quiz
            </button>
          </div>

          {/* Quizzes List */}
          {activeQuizzes.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-stone-200 p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <HelpCircle className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">No Quizzes Generated Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Generate 5, 10, or 15 multiple-choice questions with automated grading and explanations based on "{document.title}".
              </p>
              <button
                onClick={() => setIsQuizModalOpen(true)}
                className="mt-2 inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                Generate First Quiz
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeQuizzes.map(quiz => {
                const quizAttempts = activeAttempts.filter(a => a.quizId === quiz.id);
                const bestAttempt = quizAttempts.length > 0
                  ? quizAttempts.reduce((max, curr) => curr.percentage > max.percentage ? curr : max, quizAttempts[0])
                  : null;

                return (
                  <div
                    key={quiz.id}
                    className="bg-white rounded-xl border border-stone-200 p-5 shadow-2xs flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="px-2 py-0.5 text-[11px] font-bold bg-stone-100 text-slate-700 rounded capitalize">
                          {quiz.focus.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(quiz.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 leading-snug">{quiz.title}</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {quiz.questionCount} Questions • 4 Options Each
                      </p>

                      {/* Best score indicator */}
                      {bestAttempt ? (
                        <div className="mt-3 p-2.5 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-between text-xs">
                          <span className="text-emerald-800 font-semibold flex items-center">
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                            Best Score: {bestAttempt.percentage}% ({bestAttempt.score}/{bestAttempt.totalQuestions})
                          </span>
                          <button
                            onClick={() => onReviewAttempt(quiz, bestAttempt)}
                            className="text-[11px] font-bold text-emerald-700 hover:underline"
                          >
                            Review
                          </button>
                        </div>
                      ) : (
                        <div className="mt-3 p-2.5 bg-stone-50 border border-stone-200 rounded-lg text-[11px] text-slate-500">
                          Not attempted yet
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                      <span className="text-xs text-slate-400">
                        {quizAttempts.length} attempt{quizAttempts.length !== 1 ? 's' : ''}
                      </span>
                      <button
                        onClick={() => onStartQuiz(quiz)}
                        className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-md transition-colors shadow-2xs flex items-center space-x-1"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{quizAttempts.length > 0 ? 'Retake Quiz' : 'Start Quiz'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'original' && (
        <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Extracted Document Text</h3>
              <p className="text-xs text-slate-500">
                {document.wordCount.toLocaleString()} total words parsed from {document.originalFileName}
              </p>
            </div>

            <button
              onClick={handleCopyRawText}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors flex items-center space-x-1.5"
            >
              {copiedRawText ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied Text</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Copy Text</span>
                </>
              )}
            </button>
          </div>

          <div className="p-4 rounded-lg bg-stone-50 border border-stone-200 max-h-[600px] overflow-y-auto">
            <pre className="text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed font-normal">
              {document.extractedText}
            </pre>
          </div>
        </div>
      )}

      {/* Quiz Generation Modal */}
      <QuizGeneratorModal
        isOpen={isQuizModalOpen}
        document={document}
        onClose={() => setIsQuizModalOpen(false)}
        onQuizGenerated={quizId => {
          setActiveTab('quizzes');
        }}
      />
    </div>
  );
};
