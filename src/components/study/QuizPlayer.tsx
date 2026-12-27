import React, { useState } from 'react';
import {
  HelpCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  RotateCcw,
} from 'lucide-react';
import { Quiz, QuizAttempt } from '../../types';
import { useStudy } from '../../contexts/StudyContext';

interface QuizPlayerProps {
  quiz: Quiz;
  onFinish: (attempt: QuizAttempt) => void;
  onCancel: () => void;
}

export const QuizPlayer: React.FC<QuizPlayerProps> = ({ quiz, onFinish, onCancel }) => {
  const { submitQuizAttempt } = useStudy();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);

  const currentQuestion = quiz.questions[currentIndex];
  const totalQuestions = quiz.questions.length;
  const answeredCount = Object.keys(selectedAnswers).length;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);

  const handleSelectOption = (optionIndex: number) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [currentIndex]: optionIndex,
    }));
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleSubmit = () => {
    if (answeredCount < totalQuestions) {
      setShowConfirmSubmit(true);
      return;
    }
    executeSubmit();
  };

  const executeSubmit = async () => {
    const attempt = await submitQuizAttempt(quiz, selectedAnswers);
    onFinish(attempt);
  };

  const optionLetters = ['A', 'B', 'C', 'D'];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Quiz Top Navigation Bar */}
      <div className="bg-white rounded-xl border border-stone-200 p-4 sm:p-5 flex items-center justify-between shadow-2xs">
        <button
          onClick={onCancel}
          className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-md hover:bg-stone-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Exit Quiz
        </button>

        <div className="text-center">
          <h2 className="text-sm font-bold text-slate-900 truncate max-w-xs">{quiz.title}</h2>
          <p className="text-xs text-slate-500">
            Question {currentIndex + 1} of {totalQuestions}
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
            {answeredCount}/{totalQuestions} Answered
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-stone-200 rounded-full h-1.5 overflow-hidden">
        <div
          className="bg-blue-600 h-1.5 transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Main Question Card */}
      <div className="bg-white rounded-xl border border-stone-200 p-6 sm:p-8 shadow-2xs space-y-6">
        {/* Concept Tested Tag */}
        {currentQuestion.conceptTested && (
          <span className="inline-block px-2.5 py-1 text-[11px] font-semibold bg-stone-100 text-slate-600 rounded">
            Topic: {currentQuestion.conceptTested}
          </span>
        )}

        {/* Question text */}
        <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
          {currentIndex + 1}. {currentQuestion.question}
        </h3>

        {/* Options List */}
        <div className="space-y-3 pt-2">
          {currentQuestion.options.map((optionText, optIdx) => {
            const isSelected = selectedAnswers[currentIndex] === optIdx;
            return (
              <button
                key={optIdx}
                type="button"
                id={`quiz-option-${currentIndex}-${optIdx}`}
                onClick={() => handleSelectOption(optIdx)}
                className={`w-full p-4 rounded-xl border text-left transition-all flex items-start space-x-3.5 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500 shadow-xs'
                    : 'border-stone-200 hover:border-slate-300 hover:bg-stone-50 bg-white'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : 'bg-stone-100 text-slate-600 border border-stone-300'
                  }`}
                >
                  {optionLetters[optIdx]}
                </div>
                <div className="flex-1 text-sm font-medium text-slate-800 leading-relaxed">
                  {optionText}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Question Selector & Bottom Action Bar */}
      <div className="bg-white rounded-xl border border-stone-200 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xs">
        {/* Question quick jump buttons */}
        <div className="flex flex-wrap items-center gap-1.5 justify-center sm:justify-start">
          {quiz.questions.map((_, idx) => {
            const isAnswered = selectedAnswers[idx] !== undefined;
            const isCurrent = currentIndex === idx;
            return (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                  isCurrent
                    ? 'bg-slate-900 text-white ring-2 ring-blue-500'
                    : isAnswered
                    ? 'bg-blue-100 text-blue-800 border border-blue-300'
                    : 'bg-stone-100 text-slate-500 hover:bg-stone-200'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Navigation & Submit controls */}
        <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
          <button
            onClick={handlePrev}
            disabled={currentIndex === 0}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-stone-100 hover:bg-stone-200 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors flex items-center"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Previous
          </button>

          {currentIndex < totalQuestions - 1 ? (
            <button
              onClick={handleNext}
              className="px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-md transition-colors flex items-center shadow-2xs"
            >
              Next
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          ) : (
            <button
              id="quiz-final-submit-btn"
              onClick={handleSubmit}
              className="px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-md transition-colors flex items-center space-x-1.5 shadow-2xs"
            >
              <Send className="w-3.5 h-3.5 mr-1" />
              Submit Quiz
            </button>
          )}
        </div>
      </div>

      {/* Confirmation modal if questions are unanswered */}
      {showConfirmSubmit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl border border-stone-200 max-w-sm w-full p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">Unanswered Questions</h3>
              <p className="text-xs text-slate-500">
                You have only answered {answeredCount} of {totalQuestions} questions. Are you sure you want to submit?
              </p>
            </div>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                onClick={() => setShowConfirmSubmit(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors"
              >
                Go Back & Review
              </button>
              <button
                onClick={executeSubmit}
                className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-md transition-colors"
              >
                Submit Anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
