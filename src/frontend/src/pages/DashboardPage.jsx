import React, { useState, useEffect } from 'react';
import Dropzone from '../components/Dropzone';
import ResultCard from '../components/ResultCard';
import { Cpu, Activity, Fingerprint, AlertTriangle, Scan } from 'lucide-react';

export default function DashboardPage({ user, onOpenAuth }) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState('');
  const [currentResult, setCurrentResult] = useState(null);
  const [analysisError, setAnalysisError] = useState('');
  const [scanningPreviewUrl, setScanningPreviewUrl] = useState(null);
  const [scanningIsVideo, setScanningIsVideo] = useState(false);
  const [dropzoneKey, setDropzoneKey] = useState(0);

  // Clean up scanning preview URL if created
  useEffect(() => {
    return () => {
      if (scanningPreviewUrl) {
        URL.revokeObjectURL(scanningPreviewUrl);
      }
    };
  }, [scanningPreviewUrl]);

  const handleFileSelected = async (file, saveToDb = true) => {
    if (!user) {
      if (onOpenAuth) onOpenAuth();
      return;
    }

    const isVideo = file.type.startsWith('video/') || file.name.match(/\.(mp4|avi|mov|mkv|webm)$/i);
    setScanningIsVideo(isVideo);

    if (scanningPreviewUrl) {
      URL.revokeObjectURL(scanningPreviewUrl);
    }
    const preview = URL.createObjectURL(file);
    setScanningPreviewUrl(preview);

    setIsAnalyzing(true);
    setAnalysisError('');
    setCurrentResult(null);

    setAnalysisProgress(isVideo
      ? 'Sampling video keyframes & analyzing temporal deepfake artifacts...'
      : 'Executing CNN model & computing Grad-CAM backpropagation...'
    );

    const formData = new FormData();
    formData.append('file', file);
    formData.append('save_to_db', saveToDb);

    try {
      const res = await fetch('/api/detect', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Deepfake analysis failed');
      }

      // Show output in UI and immediately reset dropzone so user can upload another media
      setCurrentResult(data.data);
      setDropzoneKey(prev => prev + 1);

    } catch (err) {
      setAnalysisError(err.message);
    } finally {
      setIsAnalyzing(false);
      setAnalysisProgress('');
    }
  };

  const handleSaveToDb = async (resultToSave) => {
    try {
      const res = await fetch('/api/analyses/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resultToSave)
      });
      const data = await res.json();
      if (data.success) {
        setCurrentResult(data.data);
      } else {
        alert(data.error || 'Failed to save to database');
      }
    } catch (err) {
      alert('Error saving record to database: ' + err.message);
    }
  };

  const handleDeleteFromDb = async (id) => {
    if (!id) {
      setCurrentResult(null);
      return;
    }
    if (!window.confirm('Delete this analysis record and explanation from the PostgreSQL database?')) return;

    try {
      const res = await fetch(`/api/history/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setCurrentResult(null);
      } else {
        alert('Failed to delete from database');
      }
    } catch (err) {
      alert('Error deleting record: ' + err.message);
    }
  };

  return (
    <div className="space-y-8 py-4 page-transition">
      {/* Studio Header & Status Indicator */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold mb-2">
            <Fingerprint className="w-3.5 h-3.5 text-indigo-600" />
            <span>Forensic Studio Workspace</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Deepfake Media Authenticator
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Analyze image and video payloads for synthetic manipulation traces with Grad-CAM explainability.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-white/90 px-4 py-2.5 rounded-2xl border border-slate-200 flex items-center gap-3 text-xs shadow-sm">
            <Activity className="w-4 h-4 text-emerald-600" />
            <div>
              <p className="text-slate-500 text-[10px] uppercase font-mono font-bold">Inference Engine</p>
              <p className="font-bold text-slate-900">PyTorch Vision + Grad-CAM Ready</p>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Dropzone Component (Automatically resets upon analysis completion) */}
      <Dropzone
        key={dropzoneKey}
        onFileSelected={handleFileSelected}
        isAnalyzing={isAnalyzing}
        user={user}
        hasResult={!!currentResult}
      />

      {/* Futuristic Media Background Scanning Preload Animation */}
      {isAnalyzing && (
        <div className="w-full max-w-4xl mx-auto my-8 page-transition">
          <div className="thadam-glass p-6 sm:p-8 rounded-3xl relative overflow-hidden border-2 border-indigo-400 shadow-xl bg-slate-950 text-white">
            
            {/* Background Media Container with Holographic Overlay */}
            <div className="relative w-full h-80 sm:h-96 rounded-2xl overflow-hidden bg-slate-900 flex items-center justify-center border border-slate-800">
              {scanningPreviewUrl && (
                scanningIsVideo ? (
                  <video src={scanningPreviewUrl} autoPlay loop muted className="w-full h-full object-contain opacity-60 filter brightness-90" />
                ) : (
                  <img src={scanningPreviewUrl} alt="Scanning Media Background" className="w-full h-full object-contain opacity-60 filter brightness-90" />
                )
              )}

              {/* Holographic Cyan Scanning Laser Line */}
              <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_20px_#06b6d4] animate-scan-sweep pointer-events-none"></div>

              {/* Scanning Grid Texture Overlay */}
              <div className="absolute inset-0 bg-[radial-gradient(#06b6d4_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none"></div>

              {/* Center Targeting Reticle */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-48 h-48 sm:w-64 sm:h-64 border-2 border-dashed border-cyan-400/40 rounded-full animate-[spin_10s_linear_infinite] flex items-center justify-center">
                  <div className="w-32 h-32 sm:w-40 sm:h-40 border border-indigo-400/50 rounded-full animate-ping"></div>
                </div>
              </div>

              {/* Live HUD Floating Badges */}
              <div className="absolute top-4 left-4 bg-slate-950/85 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-cyan-500/40 text-[11px] font-mono text-cyan-300 flex items-center gap-2 shadow-lg">
                <Scan className="w-4 h-4 text-cyan-400 animate-pulse" />
                <span>NEURAL SCAN IN PROGRESS</span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 bg-slate-950/85 backdrop-blur-md p-4 rounded-2xl border border-slate-800 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/30">
                    <Cpu className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white tracking-wide">Grad-CAM Neural Anomaly Extraction</p>
                    <p className="text-[11px] text-cyan-300 font-mono animate-pulse">{analysisProgress}</p>
                  </div>
                </div>

                <div className="text-right font-mono text-[10px] text-slate-400 hidden sm:block">
                  <span className="text-emerald-400 font-bold">LIVE GPU ACCELERATION</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Analysis Error Message */}
      {analysisError && (
        <div className="max-w-2xl mx-auto p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-3 shadow-sm page-transition">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{analysisError}</span>
        </div>
      )}

      {/* Forensic Result Card with Save/Delete Controls */}
      {currentResult && (
        <ResultCard 
          result={currentResult} 
          onSaveToDb={handleSaveToDb}
          onDeleteFromDb={handleDeleteFromDb}
        />
      )}
    </div>
  );
}
