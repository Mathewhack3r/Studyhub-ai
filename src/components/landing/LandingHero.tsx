import React from 'react';
import { BookOpen, FileText, CheckCircle2, ArrowRight, Sparkles, Shield, Zap, Award } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface LandingHeroProps {
  onOpenAuth: () => void;
}

export const LandingHero: React.FC<LandingHeroProps> = ({ onOpenAuth }) => {
  const { loginAsDemo } = useAuth();

  return (
    <div className="py-12 md:py-20 max-w-5xl mx-auto px-4 sm:px-6">
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold rounded-full">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          <span>Built for University, Polytechnic & Exam Preparation</span>
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
          Transform dense lecture notes into structured summaries and interactive quizzes.
        </h1>

        <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
          Upload your PDF, DOCX, or TXT study materials once. StudyHub AI extracts the core concepts, creates high-yield revision summaries, and generates practice quizzes with instant grading and explanations.
        </p>

        {/* CTAs */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            id="landing-get-started-btn"
            onClick={onOpenAuth}
            className="w-full sm:w-auto px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm transition-all flex items-center justify-center space-x-2"
          >
            <span>Get Started with Your Materials</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            id="landing-try-demo-btn"
            onClick={loginAsDemo}
            className="w-full sm:w-auto px-6 py-3.5 bg-white hover:bg-stone-50 text-slate-700 font-medium rounded-lg border border-stone-300 transition-colors flex items-center justify-center space-x-2"
          >
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>Try Sample Demo Student</span>
          </button>
        </div>
      </div>

      {/* 4-Step Core Loop */}
      <div className="mt-16 pt-12 border-t border-stone-200">
        <div className="text-center mb-10">
          <h2 className="text-xl font-bold text-slate-900">How StudyHub AI Works</h2>
          <p className="text-sm text-slate-500 mt-1">From raw document to examination mastery in minutes</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-5 rounded-xl border border-stone-200 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
              1
            </div>
            <h3 className="font-semibold text-slate-900 text-base">Upload Material</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Upload PDF lecture slides, DOCX handouts, or TXT notes up to 15MB. Text is parsed cleanly in seconds.
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-stone-200 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm">
              2
            </div>
            <h3 className="font-semibold text-slate-900 text-base">Understand & Summarize</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Get an executive overview, core concepts breakdown, key definitions, and high-yield revision takeaways.
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-stone-200 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-sm">
              3
            </div>
            <h3 className="font-semibold text-slate-900 text-base">Generate & Take Quizzes</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Generate 5, 10, or 15 multiple-choice questions matching real exam patterns with 4 choices per question.
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-stone-200 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm">
              4
            </div>
            <h3 className="font-semibold text-slate-900 text-base">Score & Review</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Receive immediate scoring, review rationale explanations for incorrect answers, and track your progress.
            </p>
          </div>
        </div>
      </div>

      {/* Feature highlights bar */}
      <div className="mt-12 bg-slate-900 text-white rounded-xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center md:text-left">
          <h3 className="text-lg font-bold">Private & Focused Academic Workspace</h3>
          <p className="text-xs text-slate-400">
            Your uploaded documents, generated study summaries, and quiz histories are stored securely in your personal student profile.
          </p>
        </div>
        <div className="flex items-center space-x-6 shrink-0 text-xs text-slate-300">
          <div className="flex items-center space-x-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>PDF / DOCX / TXT</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <CheckCircle2 className="w-4 h-4 text-blue-400" />
            <span>Interactive Quizzing</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <CheckCircle2 className="w-4 h-4 text-amber-400" />
            <span>Instant Explanations</span>
          </div>
        </div>
      </div>
    </div>
  );
};
