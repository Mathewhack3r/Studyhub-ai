import React, { useState } from 'react';
import {
  Sparkles,
  BookOpen,
  CheckCircle2,
  Clock,
  RefreshCw,
  Copy,
  Check,
  Tag,
  AlertCircle,
  HelpCircle,
  Loader2,
} from 'lucide-react';
import { StudyDocument, StudySummary } from '../../types';
import { useStudy } from '../../contexts/StudyContext';

interface SummaryViewerProps {
  document: StudyDocument;
  summary: StudySummary | null;
  onOpenQuizModal: () => void;
}

export const SummaryViewer: React.FC<SummaryViewerProps> = ({
  document,
  summary,
  onOpenQuizModal,
}) => {
  const { generateSummary, isGeneratingSummary, error } = useStudy();
  const [copied, setCopied] = useState(false);

  const handleGenerate = async (force = false) => {
    await generateSummary(document.id, force);
  };

  const handleCopy = () => {
    if (!summary) return;
    const textToCopy = `STUDY SUMMARY: ${document.title}

EXECUTIVE OVERVIEW:
${summary.overview}

KEY CONCEPTS:
${summary.keyConcepts.map(c => `• ${c.topic} [${c.importance.toUpperCase()}]: ${c.details}`).join('\n')}

DEFINITIONS:
${summary.definitions.map(d => `• ${d.term}: ${d.definition}${d.context ? ` (${d.context})` : ''}`).join('\n')}

REVISION TAKEAWAYS:
${summary.takeaways.map((t, idx) => `${idx + 1}. ${t}`).join('\n')}
`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isGeneratingSummary) {
    return (
      <div className="bg-white rounded-xl border border-stone-200 p-12 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900">Synthesizing Academic Summary...</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Gemini is analyzing "{document.title}", identifying core pedagogical concepts, key definitions, and high-yield revision points.
          </p>
        </div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="bg-white rounded-xl border border-stone-200 p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
          <Sparkles className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900">No Summary Generated Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Extract the core theories, essential definitions, and rapid revision notes for this document.
          </p>
        </div>
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 max-w-md mx-auto space-y-2 text-left">
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-rose-900">AI Generation Notice</p>
                <p className="text-rose-700 leading-relaxed">{error}</p>
              </div>
            </div>
            <div className="pt-1 flex justify-end">
              <button
                onClick={() => handleGenerate(true)}
                className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[11px] rounded-md transition-colors shadow-2xs flex items-center"
              >
                <RefreshCw className="w-3 h-3 mr-1" />
                Retry Generation
              </button>
            </div>
          </div>
        )}
        <button
          id="summary-generate-now-btn"
          onClick={() => handleGenerate(false)}
          className="inline-flex items-center px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-2xs transition-colors"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          Generate AI Study Summary
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top action header */}
      <div className="bg-white rounded-xl border border-stone-200 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-sm font-bold text-slate-900">Structured Study Summary</h2>
              <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded">
                <Clock className="w-3 h-3 mr-1 text-amber-600" />
                ~{summary.estimatedStudyTimeMinutes} min study
              </span>
            </div>
            <p className="text-xs text-slate-500">Synthesized from {document.wordCount.toLocaleString()} words</p>
          </div>
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
          <button
            onClick={handleCopy}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors flex items-center"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 mr-1 text-slate-500" />
                Copy
              </>
            )}
          </button>

          <button
            onClick={() => handleGenerate(true)}
            title="Regenerate with fresh AI synthesis"
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors flex items-center"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1 text-slate-500" />
            Regenerate
          </button>

          <button
            id="summary-quiz-cta-btn"
            onClick={onOpenQuizModal}
            className="px-3.5 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors shadow-2xs flex items-center"
          >
            <HelpCircle className="w-3.5 h-3.5 mr-1.5" />
            Create Quiz
          </button>
        </div>
      </div>

      {/* 1. Executive Overview */}
      <section className="bg-white rounded-xl border border-stone-200 p-5 sm:p-6 shadow-2xs">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
          Executive Overview
        </h3>
        <p className="text-sm text-slate-800 leading-relaxed font-normal">
          {summary.overview}
        </p>
      </section>

      {/* 2. Key Pedagogical Concepts */}
      <section className="bg-white rounded-xl border border-stone-200 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Core Concepts & Theories ({summary.keyConcepts.length})
          </h3>
        </div>

        <div className="space-y-3">
          {summary.keyConcepts.map((concept, idx) => (
            <div
              key={idx}
              className="p-4 rounded-lg border border-stone-200 bg-stone-50/50 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900">{concept.topic}</h4>
                <span
                  className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider ${
                    concept.importance === 'core'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : concept.importance === 'high'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {concept.importance} priority
                </span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{concept.details}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Essential Definitions & Terminology */}
      {summary.definitions && summary.definitions.length > 0 && (
        <section className="bg-white rounded-xl border border-stone-200 p-5 sm:p-6 shadow-2xs space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Key Terminology & Definitions ({summary.definitions.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {summary.definitions.map((def, idx) => (
              <div key={idx} className="p-3.5 rounded-lg border border-stone-200 bg-white space-y-1">
                <div className="flex items-center space-x-1.5">
                  <Tag className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span className="text-xs font-bold text-slate-900">{def.term}</span>
                </div>
                <p className="text-xs text-slate-600 leading-normal">{def.definition}</p>
                {def.context && (
                  <p className="text-[11px] text-slate-400 italic">Context: {def.context}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Rapid Revision Takeaways */}
      {summary.takeaways && summary.takeaways.length > 0 && (
        <section className="bg-slate-900 text-white rounded-xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              High-Yield Revision Takeaways
            </h3>
          </div>
          <ul className="space-y-2.5">
            {summary.takeaways.map((takeaway, idx) => (
              <li key={idx} className="flex items-start space-x-2.5 text-xs text-slate-200 leading-relaxed">
                <span className="w-5 h-5 rounded-full bg-slate-800 text-blue-400 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span>{takeaway}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
