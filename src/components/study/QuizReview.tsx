import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowLeft,
  Filter,
  BookOpen,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { Quiz, QuizAttempt } from '../../types';

interface QuizReviewProps {
  quiz: Quiz;
  attempt: QuizAttempt;
  onRetake: () => void;
  onBackToStudy: () => void;
  onGenerateNew: () => void;
}

export const QuizReview: React.FC<QuizReviewProps> = ({
  quiz,
  attempt,
  onRetake,
  onBackToStudy,
  onGenerateNew,
}) => {
  const [filter, setFilter] = useState<'all' | 'incorrect' | 'correct'>('all');

  const optionLetters = ['A', 'B', 'C', 'D'];
  const isPassed = attempt.percentage >= 70;

  const filteredQuestionsWithIndex = quiz.questions
    .map((q, index) => {
      const userChoice = attempt.selectedAnswers[index];
      const isCorrect = userChoice === q.correctAnswerIndex;
      return { q, index, userChoice, isCorrect };
    })
    .filter(item => {
      if (filter === 'incorrect') return !item.isCorrect;
      if (filter === 'correct') return item.isCorrect;
      return true;
    });

  const getPerformanceBadge = (pct: number) => {
    if (pct >= 85) {
      return {
        label: 'Excellent Mastery',
        color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        message: 'Strong grasp of the course theories and principles.',
      };
    }
    if (pct >= 70) {
      return {
        label: 'Proficient Revision',
        color: 'bg-blue-50 text-blue-800 border-blue-200',
        message: 'Good performance. Review the missed topics below before exams.',
      };
    }
    if (pct >= 50) {
      return {
        label: 'Needs Review',
        color: 'bg-amber-50 text-amber-800 border-amber-200',
        message: 'Key misconceptions identified. Recommend reading the study summary.',
      };
    }
    return {
      label: 'Requires Revision',
      color: 'bg-rose-50 text-rose-800 border-rose-200',
      message: 'Review the document notes and take another practice session.',
    };
  };

  const badge = getPerformanceBadge(attempt.percentage);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Score Header Card */}
      <div className="bg-white rounded-xl border border-stone-200 p-6 sm:p-8 shadow-2xs text-center space-y-4">
        <div className="flex items-center justify-between">
          <button
            onClick={onBackToStudy}
            className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-md hover:bg-stone-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Study Hub
          </button>
          <span className="text-xs text-slate-400 font-medium">
            {new Date(attempt.completedAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>

        <div className="py-2">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-slate-900 text-white font-extrabold text-2xl mb-3 ring-4 ring-slate-100">
            {attempt.percentage}%
          </div>
          <h2 className="text-xl font-bold text-slate-900">{quiz.title}</h2>
          <p className="text-sm text-slate-600 mt-1">
            Score: <span className="font-bold text-slate-900">{attempt.score}</span> of{' '}
            <span className="font-bold text-slate-900">{attempt.totalQuestions}</span> Correct
          </p>

          <div className="mt-3">
            <span className={`inline-block px-3 py-1 text-xs font-bold rounded-full border ${badge.color}`}>
              {badge.label}
            </span>
            <p className="text-xs text-slate-500 mt-1">{badge.message}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-stone-100 flex flex-wrap items-center justify-center gap-3">
          <button
            id="quiz-retake-btn"
            onClick={onRetake}
            className="px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-md transition-colors flex items-center shadow-2xs"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Retake Quiz
          </button>

          <button
            id="quiz-generate-another-btn"
            onClick={onGenerateNew}
            className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors flex items-center shadow-2xs"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1.5" />
            Generate New Quiz
          </button>
        </div>
      </div>

      {/* Question Review Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Detailed Question Review ({quiz.questions.length})
          </h3>

          {/* Filter tabs */}
          <div className="flex items-center space-x-1 border border-stone-300 rounded-md p-0.5 bg-stone-50 text-xs">
            <button
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                filter === 'all' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-500'
              }`}
            >
              All ({quiz.questions.length})
            </button>
            <button
              onClick={() => setFilter('incorrect')}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                filter === 'incorrect' ? 'bg-white text-rose-700 shadow-2xs font-semibold' : 'text-slate-500'
              }`}
            >
              Missed ({quiz.questions.length - attempt.score})
            </button>
            <button
              onClick={() => setFilter('correct')}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                filter === 'correct' ? 'bg-white text-emerald-700 shadow-2xs font-semibold' : 'text-slate-500'
              }`}
            >
              Correct ({attempt.score})
            </button>
          </div>
        </div>

        {/* Question cards list */}
        <div className="space-y-4">
          {filteredQuestionsWithIndex.map(({ q, index, userChoice, isCorrect }) => (
            <div
              key={index}
              className={`bg-white rounded-xl border p-5 sm:p-6 shadow-2xs space-y-4 transition-all ${
                isCorrect ? 'border-stone-200' : 'border-rose-200 bg-rose-50/10'
              }`}
            >
              {/* Question header */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-500">Question {index + 1}</span>
                    {q.conceptTested && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 bg-stone-100 text-slate-600 rounded">
                        {q.conceptTested}
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-slate-900">{q.question}</h4>
                </div>

                <div className="shrink-0">
                  {isCorrect ? (
                    <span className="inline-flex items-center px-2.5 py-1 text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                      Correct
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-1 text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200 rounded-md">
                      <XCircle className="w-3.5 h-3.5 mr-1 text-rose-600" />
                      Incorrect
                    </span>
                  )}
                </div>
              </div>

              {/* Options breakdown */}
              <div className="space-y-2 pt-1">
                {q.options.map((opt, optIdx) => {
                  const isUserChoice = userChoice === optIdx;
                  const isRightAnswer = q.correctAnswerIndex === optIdx;

                  let optStyles = 'border-stone-200 bg-white text-slate-700';
                  if (isRightAnswer) {
                    optStyles = 'border-emerald-500 bg-emerald-50/70 text-emerald-900 font-semibold ring-1 ring-emerald-500';
                  } else if (isUserChoice && !isCorrect) {
                    optStyles = 'border-rose-400 bg-rose-50/70 text-rose-900 line-through';
                  }

                  return (
                    <div
                      key={optIdx}
                      className={`p-3 rounded-lg border text-xs flex items-center justify-between ${optStyles}`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <span className="w-5 h-5 rounded-full bg-white/80 border border-current font-bold flex items-center justify-center text-[10px]">
                          {optionLetters[optIdx]}
                        </span>
                        <span>{opt}</span>
                      </div>

                      <div className="flex items-center space-x-1.5 font-bold text-[11px]">
                        {isRightAnswer && (
                          <span className="text-emerald-700 flex items-center">
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            Correct Answer
                          </span>
                        )}
                        {isUserChoice && !isRightAnswer && (
                          <span className="text-rose-700 flex items-center">
                            <XCircle className="w-3.5 h-3.5 mr-1" />
                            Your Selection
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Explanation Box */}
              <div className="p-3.5 rounded-lg bg-stone-50 border border-stone-200 text-xs space-y-1">
                <span className="font-bold text-slate-800 uppercase tracking-wider text-[10px] block">
                  Pedagogical Rationale & Explanation
                </span>
                <p className="text-slate-700 leading-relaxed">{q.explanation}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
