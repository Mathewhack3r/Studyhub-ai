import React, { useState } from 'react';
import { X, HelpCircle, Sparkles, Loader2, BookOpen, Target, CheckCircle2, AlertCircle } from 'lucide-react';
import { QuizFocus, StudyDocument } from '../../types';
import { useStudy } from '../../contexts/StudyContext';

interface QuizGeneratorModalProps {
  isOpen: boolean;
  document: StudyDocument;
  onClose: () => void;
  onQuizGenerated: (quizId: string) => void;
}

export const QuizGeneratorModal: React.FC<QuizGeneratorModalProps> = ({
  isOpen,
  document,
  onClose,
  onQuizGenerated,
}) => {
  const { generateQuiz, isGeneratingQuiz, error, clearError } = useStudy();
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [focus, setFocus] = useState<QuizFocus>('comprehensive');
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    try {
      const quiz = await generateQuiz(document.id, questionCount, focus);
      onQuizGenerated(quiz.id);
      onClose();
    } catch (err: any) {
      setLocalError(err.message || 'Failed to generate quiz.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl shadow-xl border border-stone-200 w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Generate Practice Quiz</h2>
              <p className="text-xs text-slate-500 truncate max-w-[280px]">For: {document.title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isGeneratingQuiz}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-stone-100 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleGenerate} className="p-6 space-y-5">
          {(localError || error) && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-rose-900">Quiz Generation Notice</p>
                <p className="text-rose-700">{localError || error}</p>
              </div>
            </div>
          )}

          {/* 1. Question Count Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Number of Questions
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { count: 5, label: '5 Questions', sub: 'Quick Check (~3m)' },
                { count: 10, label: '10 Questions', sub: 'Standard Quiz (~7m)' },
                { count: 15, label: '15 Questions', sub: 'Full Test (~12m)' },
              ].map(opt => (
                <button
                  key={opt.count}
                  type="button"
                  onClick={() => setQuestionCount(opt.count)}
                  disabled={isGeneratingQuiz}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    questionCount === opt.count
                      ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600'
                      : 'border-stone-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900">{opt.label}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{opt.sub}</p>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Focus Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Quiz Focus & Rigor
            </label>
            <div className="space-y-2">
              {[
                {
                  id: 'comprehensive' as QuizFocus,
                  title: 'Comprehensive Review',
                  desc: 'Evenly tests facts, mechanisms, and main takeaways from the whole material.',
                },
                {
                  id: 'core_concepts' as QuizFocus,
                  title: 'Core Concepts & Terminology',
                  desc: 'Focuses strictly on essential definitions, underlying principles, and fundamentals.',
                },
                {
                  id: 'exam_prep' as QuizFocus,
                  title: 'Advanced Exam Simulation',
                  desc: 'Challenging questions with subtle distractors to test deep conceptual mastery.',
                },
              ].map(f => (
                <div
                  key={f.id}
                  onClick={() => !isGeneratingQuiz && setFocus(f.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all flex items-start space-x-3 ${
                    focus === f.id
                      ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600'
                      : 'border-stone-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="pt-0.5">
                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        focus === f.id ? 'border-blue-600 bg-blue-600' : 'border-stone-300'
                      }`}
                    >
                      {focus === f.id && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-slate-900">{f.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit */}
          <div className="pt-3 border-t border-stone-100 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isGeneratingQuiz}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-stone-100 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="quiz-submit-generation-btn"
              disabled={isGeneratingQuiz}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-md shadow-xs transition-colors flex items-center space-x-2 disabled:opacity-60"
            >
              {isGeneratingQuiz ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating {questionCount} Questions...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Quiz</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
