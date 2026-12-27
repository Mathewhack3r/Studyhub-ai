import React, { useState, useRef } from 'react';
import { Upload, FileText, AlertCircle, Loader2, Sparkles, Check } from 'lucide-react';
import { useStudy } from '../../contexts/StudyContext';
import { SAMPLE_STUDY_MATERIALS } from '../../lib/extractor';

interface DocumentUploadProps {
  onSuccess?: () => void;
}

export const DocumentUpload: React.FC<DocumentUploadProps> = ({ onSuccess }) => {
  const { uploadDocument, loadSampleDocument, isUploading, error, clearError } = useStudy();
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const processFile = async (file: File) => {
    setLocalError(null);
    clearError();

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['pdf', 'docx', 'txt'].includes(ext)) {
      setLocalError('Please upload a PDF (.pdf), Word Document (.docx), or Text file (.txt).');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setLocalError('File size is larger than 15MB. Please upload a smaller study file.');
      return;
    }

    try {
      await uploadDocument(file);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setLocalError(err.message || 'Failed to process and extract text.');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleSampleClick = async (index: number) => {
    setLocalError(null);
    clearError();
    try {
      await loadSampleDocument(index);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setLocalError(err.message || 'Failed to load sample document.');
    }
  };

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-2xs space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">Upload Study Material</h2>
          <p className="text-xs text-slate-500">Transform your lecture notes, handouts, or slides into summaries and quizzes</p>
        </div>
        <span className="px-2.5 py-1 text-xs font-semibold bg-stone-100 text-slate-700 rounded-md">
          Max 15MB
        </span>
      </div>

      {(localError || error) && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg flex items-start space-x-2 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">Upload Notice: </span>
            {localError || error}
          </div>
        </div>
      )}

      {/* Drag & Drop Area */}
      <div
        id="document-dropzone"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
          dragActive
            ? 'border-blue-500 bg-blue-50/50 scale-[0.99]'
            : 'border-stone-300 hover:border-slate-400 bg-stone-50/50 hover:bg-stone-50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt"
          onChange={handleChange}
          className="hidden"
          disabled={isUploading}
        />

        <div className="flex flex-col items-center justify-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
            {isUploading ? (
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            ) : (
              <Upload className="w-6 h-6" />
            )}
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-800">
              {isUploading ? 'Extracting document text...' : 'Click to browse or drag and drop your file here'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Supports PDF documents, Word files (.docx), and plain text notes (.txt)
            </p>
          </div>
        </div>
      </div>

      {/* Quick Test with Pre-seeded Academic Materials */}
      <div className="pt-2 border-t border-stone-100">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-slate-700 flex items-center">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 mr-1.5" />
            Quick Test: Or choose a prepared course note
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {SAMPLE_STUDY_MATERIALS.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              id={`sample-material-btn-${idx}`}
              onClick={() => handleSampleClick(idx)}
              disabled={isUploading}
              className="p-2.5 text-left bg-stone-50 hover:bg-blue-50 hover:border-blue-200 border border-stone-200 rounded-lg transition-all text-xs group"
            >
              <div className="flex items-start space-x-2">
                <FileText className="w-4 h-4 text-slate-500 group-hover:text-blue-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 group-hover:text-blue-700 truncate">
                    {sample.title.split(':')[0]}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {sample.title.split(':')[1] || sample.title}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
