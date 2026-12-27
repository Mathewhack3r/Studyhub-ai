import React from 'react';
import { BookOpen } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer id="app-footer" className="mt-auto border-t border-stone-200 bg-white py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <div className="flex items-center space-x-2">
          <BookOpen className="w-4 h-4 text-slate-400" />
          <span className="font-semibold text-slate-700">StudyHub AI</span>
          <span>&copy; {new Date().getFullYear()} StudyHub. Academic study assistant for students.</span>
        </div>
        <div className="flex items-center space-x-4">
          <span>Private User Workspace</span>
          <span>•</span>
          <span>Gemini 3.7 Flash Engine</span>
          <span>•</span>
          <span>PDF / DOCX / TXT Extraction</span>
        </div>
      </div>
    </footer>
  );
};
