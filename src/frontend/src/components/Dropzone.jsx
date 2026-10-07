import React, { useState, useRef, useEffect, useCallback } from 'react';
import { UploadCloud, FileImage, FileVideo, Sparkles, Trash2, ShieldAlert, Database, Check } from 'lucide-react';

export default function Dropzone({ onFileSelected, isAnalyzing, user, hasResult }) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [saveToDb, setSaveToDb] = useState(true);
  const fileInputRef = useRef(null);

  // Clean up object URLs to prevent browser memory leaks
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const processFile = useCallback((file) => {
    if (!file) return;

    const isMedia = file.type.startsWith('image/') || file.type.startsWith('video/') ||
      file.name.match(/\.(jpg|jpeg|png|webp|mp4|avi|mov|mkv|webm)$/i);

    if (!isMedia) {
      alert('Please upload a valid image (JPG, PNG, WEBP) or video file (MP4, AVI, MOV, WEBM).');
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  }, [previewUrl]);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  }, [processFile]);

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleAnalyzeClick = () => {
    if (!selectedFile || isAnalyzing) return;
    onFileSelected(selectedFile, saveToDb);
  };

  const clearFile = (e) => {
    if (e) {
      e.stopPropagation();
    }
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const isVideo = selectedFile && (selectedFile.type.startsWith('video/') || selectedFile.name.match(/\.(mp4|avi|mov|mkv|webm)$/i));

  return (
    <div className="w-full max-w-4xl mx-auto">
      {!user && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-center justify-between shadow-sm page-transition">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Authentication required to analyze media and generate persistent audit trails.</span>
          </div>
        </div>
      )}

      {!selectedFile ? (
        <div
          id="dropzone-area"
          className={`dropzone-container relative page-transition ${dragActive ? 'active scale-[1.02]' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={handleChange}
          />

          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-4 shadow-sm transition-transform duration-300 group-hover:scale-110">
            <UploadCloud className="w-8 h-8" />
          </div>

          <div className="flex items-center justify-center gap-2 mb-2">
            <h3 className="text-xl font-bold text-slate-800">
              {hasResult ? 'Upload Another Media for Deepfake Forensic Analysis' : 'Upload Media for Deepfake Forensic Analysis'}
            </h3>
            {hasResult && (
              <span className="text-[10px] uppercase font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
                Ready for Next Scan
              </span>
            )}
          </div>
          
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            Drag & drop an image or video to extract neural manipulation traces and Grad-CAM spatial heatmaps.
          </p>

          <div className="flex items-center justify-center gap-3 text-xs text-slate-600 font-medium flex-wrap">
            <span className="inline-flex items-center gap-1.5 bg-white/90 px-3.5 py-1.5 rounded-xl border border-slate-200 shadow-sm">
              <FileImage className="w-4 h-4 text-indigo-600 shrink-0" />
              Image Formats: JPG, PNG, WEBP
            </span>
            <span className="inline-flex items-center gap-1.5 bg-white/90 px-3.5 py-1.5 rounded-xl border border-slate-200 shadow-sm">
              <FileVideo className="w-4 h-4 text-cyan-600 shrink-0" />
              Video Formats: MP4, AVI, MOV, WEBM
            </span>
          </div>
        </div>
      ) : (
        <div className="thadam-glass p-6 rounded-2xl relative page-transition">
          <div className="flex flex-col md:flex-row items-center gap-6">
            
            {/* Interactive Media Preview Box with Hover Delete Overlay */}
            <div className="w-full md:w-64 h-48 rounded-xl overflow-hidden bg-slate-950 border border-slate-200 flex items-center justify-center relative shrink-0 shadow-sm group">
              {isVideo ? (
                <video src={previewUrl} controls className="w-full h-full object-contain" />
              ) : (
                <img src={previewUrl} alt="Upload Preview" className="w-full h-full object-contain" loading="lazy" />
              )}

              {/* Hover Delete Action Overlay */}
              {!isAnalyzing && (
                <div 
                  onClick={clearFile}
                  className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-2 cursor-pointer text-white z-10"
                  title="Click to remove file"
                >
                  <div className="w-10 h-10 rounded-full bg-rose-600/90 text-white flex items-center justify-center shadow-lg hover:bg-rose-700 hover:scale-110 transition-transform">
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold tracking-wide text-rose-100">Click to Remove</span>
                </div>
              )}
            </div>

            {/* File Details, DB Persistence Toggle & Action Button */}
            <div className="flex-1 text-left w-full space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-indigo-700 bg-indigo-50 px-3 py-1 rounded-lg border border-indigo-200 font-bold">
                  {isVideo ? 'Video Evidence' : 'Image Evidence'} Staged
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  Hover preview to remove
                </span>
              </div>

              <div>
                <h4 className="text-lg font-bold text-slate-900 truncate" title={selectedFile.name}>
                  {selectedFile.name}
                </h4>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Payload Size: {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>

              {/* User Option: Save to PostgreSQL DB Toggle */}
              <label className="flex items-center gap-2.5 cursor-pointer select-none bg-slate-50 p-2.5 rounded-xl border border-slate-200 w-fit">
                <input
                  type="checkbox"
                  checked={saveToDb}
                  onChange={(e) => setSaveToDb(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                />
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Database className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Save input & detection output to PostgreSQL Database</span>
                </div>
              </label>

              <div className="pt-1">
                <button
                  id="btn-start-analysis"
                  onClick={handleAnalyzeClick}
                  disabled={isAnalyzing}
                  className="btn-thadam-primary w-full sm:w-auto px-7 py-3 text-sm"
                >
                  {isAnalyzing ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      <span>Processing Neural Forensic Scan...</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      <span>Execute Deepfake Detection & Explainability</span>
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
