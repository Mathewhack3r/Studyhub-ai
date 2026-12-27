import React from 'react';
import { FileText, CheckCircle2, Award, Clock } from 'lucide-react';
import { useStudy } from '../../contexts/StudyContext';

export const StatsOverview: React.FC = () => {
  const { stats, documents } = useStudy();

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* Total Materials */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Materials</span>
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2">
          <span className="text-2xl font-bold text-slate-900">{documents.length}</span>
          <span className="text-xs text-slate-500 ml-1.5">uploaded</span>
        </div>
      </div>

      {/* Quizzes Taken */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Quizzes Taken</span>
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2">
          <span className="text-2xl font-bold text-slate-900">{stats.totalQuizzesTaken}</span>
          <span className="text-xs text-slate-500 ml-1.5">sessions</span>
        </div>
      </div>

      {/* Average Score */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Average Score</span>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Award className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline">
          <span className="text-2xl font-bold text-slate-900">
            {stats.totalQuizzesTaken > 0 ? `${stats.averageScorePercentage}%` : '—'}
          </span>
          {stats.totalQuizzesTaken > 0 && (
            <span className="text-xs text-emerald-600 font-medium ml-1.5">accuracy</span>
          )}
        </div>
      </div>

      {/* Est. Study Time */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Study Yield</span>
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2">
          <span className="text-2xl font-bold text-slate-900">
            {stats.totalStudyMinutesEstimated > 0 ? `${stats.totalStudyMinutesEstimated}m` : '0m'}
          </span>
          <span className="text-xs text-slate-500 ml-1.5">summary time</span>
        </div>
      </div>
    </div>
  );
};
