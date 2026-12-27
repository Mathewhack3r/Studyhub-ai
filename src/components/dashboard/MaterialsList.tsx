import React, { useState } from 'react';
import {
  FileText,
  Search,
  BookOpen,
  HelpCircle,
  Trash2,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { useStudy } from '../../contexts/StudyContext';
import { StudyDocument } from '../../types';

interface MaterialsListProps {
  onOpenStudy: (docId: string) => void;
  onOpenUpload: () => void;
}

export const MaterialsList: React.FC<MaterialsListProps> = ({ onOpenStudy, onOpenUpload }) => {
  const { documents, deleteDocument, selectDocument } = useStudy();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [docToDelete, setDocToDelete] = useState<string | null>(null);

  const filteredDocs = documents.filter(doc => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.originalFileName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'all' || doc.fileType === filterType;
    return matchesSearch && matchesType;
  });

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return 'Recently';
    }
  };

  const handleOpen = (docId: string) => {
    selectDocument(docId);
    onOpenStudy(docId);
  };

  const confirmDelete = (docId: string) => {
    deleteDocument(docId);
    setDocToDelete(null);
  };

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-2xs">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-base font-bold text-slate-900">Your Study Materials</h2>
          <p className="text-xs text-slate-500">
            {documents.length} document{documents.length !== 1 ? 's' : ''} in your private library
          </p>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search materials..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-stone-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center space-x-1 border border-stone-300 rounded-md p-0.5 bg-stone-50 text-xs">
            <button
              onClick={() => setFilterType('all')}
              className={`px-2 py-1 rounded font-medium transition-colors ${
                filterType === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilterType('pdf')}
              className={`px-2 py-1 rounded font-medium transition-colors ${
                filterType === 'pdf' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              PDF
            </button>
            <button
              onClick={() => setFilterType('docx')}
              className={`px-2 py-1 rounded font-medium transition-colors ${
                filterType === 'docx' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              DOCX
            </button>
            <button
              onClick={() => setFilterType('txt')}
              className={`px-2 py-1 rounded font-medium transition-colors ${
                filterType === 'txt' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              TXT
            </button>
          </div>
        </div>
      </div>

      {/* Materials List */}
      {filteredDocs.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-stone-200 rounded-xl bg-stone-50/50">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-slate-800">
            {searchQuery ? 'No materials match your search' : 'No study materials yet'}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchQuery
              ? 'Try changing your search terms or filter.'
              : 'Upload a lecture note, PDF, or document to start generating summaries and quizzes.'}
          </p>
          {!searchQuery && (
            <button
              onClick={onOpenUpload}
              className="mt-4 inline-flex items-center px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors"
            >
              Upload Material Now
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDocs.map(doc => (
            <div
              key={doc.id}
              className="border border-stone-200 hover:border-blue-300 rounded-xl p-4 transition-all bg-white hover:shadow-sm flex flex-col justify-between"
            >
              <div>
                {/* Format badge and date */}
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded uppercase tracking-wider ${
                      doc.fileType === 'pdf'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : doc.fileType === 'docx'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {doc.fileType}
                  </span>

                  <span className="text-[11px] text-slate-400 flex items-center">
                    <Calendar className="w-3 h-3 mr-1" />
                    {formatDate(doc.createdAt)}
                  </span>
                </div>

                {/* Title */}
                <h3
                  onClick={() => handleOpen(doc.id)}
                  className="font-bold text-slate-900 text-sm hover:text-blue-600 cursor-pointer line-clamp-2 leading-snug"
                >
                  {doc.title}
                </h3>

                {/* Meta details */}
                <div className="mt-2 flex items-center space-x-3 text-xs text-slate-500">
                  <span>{doc.wordCount.toLocaleString()} words</span>
                  <span>•</span>
                  <span>{formatFileSize(doc.fileSizeBytes)}</span>
                </div>
              </div>

              {/* Status pills & actions */}
              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {doc.summaryId ? (
                    <span className="inline-flex items-center text-[11px] font-medium text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                      <CheckCircle2 className="w-3 h-3 mr-1 text-indigo-500" />
                      Summarized
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-[11px] text-slate-400 bg-stone-100 px-2 py-0.5 rounded">
                      Unsummarized
                    </span>
                  )}

                  {doc.quizzesCount && doc.quizzesCount > 0 ? (
                    <span className="inline-flex items-center text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                      <HelpCircle className="w-3 h-3 mr-1 text-emerald-500" />
                      {doc.quizzesCount} Quiz{doc.quizzesCount > 1 ? 'zes' : ''}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center space-x-2">
                  {docToDelete === doc.id ? (
                    <div className="flex items-center space-x-1 bg-rose-50 p-1 rounded">
                      <span className="text-[10px] text-rose-700 font-semibold px-1">Delete?</span>
                      <button
                        onClick={() => confirmDelete(doc.id)}
                        className="px-2 py-0.5 bg-rose-600 text-white text-[10px] font-bold rounded hover:bg-rose-700"
                      >
                        Yes
                      </button>
                      <button
                        onClick={() => setDocToDelete(null)}
                        className="px-1.5 py-0.5 bg-stone-200 text-slate-700 text-[10px] rounded hover:bg-stone-300"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDocToDelete(doc.id)}
                      title="Delete Material"
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    onClick={() => handleOpen(doc.id)}
                    className="inline-flex items-center px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-md transition-colors shadow-2xs"
                  >
                    <span>Study</span>
                    <ArrowRight className="w-3 h-3 ml-1" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
