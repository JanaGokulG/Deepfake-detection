import React, { useState } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Cpu, 
  ExternalLink, 
  Info, 
  MapPin, 
  Eye, 
  Clock, 
  Layers,
  ZoomIn,
  Database,
  Trash2,
  CheckCircle2,
  BookmarkPlus
} from 'lucide-react';

export default function ResultCard({ result, onSaveToDb, onDeleteFromDb }) {
  const [zoomHeatmap, setZoomHeatmap] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedFrameIdx, setSelectedFrameIdx] = useState(0);

  if (!result) return null;

  const isFake = result.verdict === 'FAKE' || result.verdict === 'DEEPFAKE VIDEO';
  const confidence = parseFloat(result.confidence || 0);
  const fakeProb = parseFloat(result.fake_prob || 0);
  const realProb = parseFloat(result.real_prob || 0);
  const isSavedInDb = !!result.id;

  const details = typeof result.details_json === 'string'
    ? JSON.parse(result.details_json)
    : (result.details_json || result.details || {});

  const isVideo = result.media_type === 'video' || details.type === 'video';
  const flaggedTimestamps = (details.flagged_frames && details.flagged_frames.length > 0) 
    ? details.flagged_frames 
    : (details.flagged_timestamps || []);

  // Format URL helper to support Base64 Data URIs, Cloudinary, and external URLs seamlessly
  const formatMediaUrl = (url) => {
    if (!url) return '';
    return url;
  };

  const originalUrl = formatMediaUrl(result.original_cloudinary_url);
  const annotatedUrl = formatMediaUrl(result.annotated_cloudinary_url);

  const handleSaveClick = async () => {
    if (!onSaveToDb) return;
    setIsSaving(true);
    try {
      await onSaveToDb(result);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 mt-8 page-transition">
      {/* Top Banner Verdict */}
      <div className={`thadam-glass p-6 sm:p-8 rounded-3xl border-2 ${isFake ? 'border-rose-300 bg-rose-50/70' : 'border-emerald-300 bg-emerald-50/70'}`}>
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm shrink-0 transition-transform duration-300 hover:scale-105 ${isFake ? 'bg-rose-100 text-rose-700 border border-rose-200' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'}`}>
              {isFake ? <ShieldAlert className="w-8 h-8" /> : <ShieldCheck className="w-8 h-8" />}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className={isFake ? 'badge-fake' : 'badge-real'}>
                  {isFake ? 'DEEPFAKE MANIPULATION DETECTED' : 'AUTHENTIC MEDIA VERIFIED'}
                </span>
                
                {/* Database Persistence Status Badge */}
                {isSavedInDb ? (
                  <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-full border border-emerald-300 flex items-center gap-1">
                    <Database className="w-3 h-3 text-emerald-600" />
                    <span>Saved in DB (ID #{result.id})</span>
                  </span>
                ) : (
                  <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200 flex items-center gap-1">
                    <span>In-Memory (Not in DB)</span>
                  </span>
                )}
              </div>

              <h2 className="text-2xl sm:text-3xl font-black mt-1 text-slate-900 tracking-tight">
                Verdict: <span className={isFake ? 'text-rose-600' : 'text-emerald-600'}>{isFake ? 'MANIPULATED DEEPFAKE' : 'AUTHENTIC MEDIA'}</span> ({confidence.toFixed(1)}% Confidence)
              </h2>
            </div>
          </div>

          {/* Probability Distribution with Progress Bars */}
          <div className="bg-white/95 p-4 px-6 rounded-2xl border border-slate-200 shadow-sm w-full md:w-72 space-y-2.5 shrink-0">
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold font-mono">
                <span className="text-rose-700">Fake Probability</span>
                <span className="text-rose-700">{fakeProb.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-rose-500 h-full rounded-full transition-all duration-700 ease-out" 
                  style={{ width: `${Math.min(100, Math.max(0, fakeProb))}%` }}
                ></div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold font-mono">
                <span className="text-emerald-700">Authentic Probability</span>
                <span className="text-emerald-700">{realProb.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full rounded-full transition-all duration-700 ease-out" 
                  style={{ width: `${Math.min(100, Math.max(0, realProb))}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Database Management Action Bar */}
        <div className="mt-5 pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600 font-medium flex items-center gap-1.5">
            <Database className="w-4 h-4 text-indigo-600" />
            <span>Database Status: {isSavedInDb ? 'Input payload and output explanations are stored in PostgreSQL' : 'This scan was processed in memory only'}</span>
          </div>

          <div className="flex items-center gap-2">
            {!isSavedInDb ? (
              <button
                onClick={handleSaveClick}
                disabled={isSaving}
                className="btn-thadam-primary text-xs py-2 px-4 shadow-sm cursor-pointer"
              >
                {isSaving ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Saving to DB...</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>Save Record to DB</span>
                  </span>
                )}
              </button>
            ) : (
              <button
                onClick={() => onDeleteFromDb && onDeleteFromDb(result.id)}
                className="text-xs font-bold text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 py-1.5 px-3 rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete from DB</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Side-by-Side Media Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Original Media Panel */}
        <div className="thadam-glass p-5 rounded-2xl flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Eye className="w-4 h-4 text-indigo-600" />
              Original Media Payload
            </h4>
            {originalUrl && !originalUrl.startsWith('data:') && (
              <a
                href={originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-semibold"
              >
                <span>View Source</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          <div className="w-full h-80 rounded-xl bg-slate-950 border border-slate-200 overflow-hidden flex items-center justify-center shadow-inner relative">
            {isVideo ? (
              <video src={originalUrl} controls className="max-w-full max-h-full object-contain" />
            ) : (
              <img 
                src={originalUrl} 
                alt="Original Media" 
                className="max-w-full max-h-full object-contain" 
              />
            )}
          </div>
        </div>

        {/* Grad-CAM Heatmap Panel */}
        <div className="thadam-glass p-5 rounded-2xl flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-600" />
              Grad-CAM Neural Artifact Heatmap
            </h4>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setZoomHeatmap(!zoomHeatmap)}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>{zoomHeatmap ? 'Fit' : 'Expand'}</span>
              </button>
              {annotatedUrl && !annotatedUrl.startsWith('data:') && (
                <a
                  href={annotatedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-cyan-700 hover:text-cyan-900 flex items-center gap-1 font-semibold"
                >
                  <span>Full Res</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          <div className={`w-full ${zoomHeatmap ? 'h-96' : 'h-80'} rounded-xl bg-slate-950 border border-slate-200 overflow-hidden flex items-center justify-center relative shadow-inner transition-all duration-300 ease-out`}>
            <img 
              src={annotatedUrl} 
              alt="Grad-CAM Deepfake Heatmap" 
              className="max-w-full max-h-full object-contain" 
            />
            <div className="absolute bottom-3 left-3 bg-slate-900/90 text-white px-3 py-1 rounded-lg text-[10px] font-mono shadow-md border border-slate-700 backdrop-blur-sm">
              Red Box = Neural Artifact Location
            </div>
          </div>
        </div>
      </div>

      {/* Model Reasoning & AI Explanation Section */}
      <div className="thadam-glass p-6 sm:p-7 rounded-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Info className="w-4 h-4 text-indigo-600" />
            Forensic Analysis & Explainability Summary
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            {result.created_at ? new Date(result.created_at).toLocaleString() : 'Just now'}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200">
          <p className="text-sm text-slate-700 leading-relaxed font-normal">
            {result.explanation_text}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-white/90 border border-slate-200 flex items-center gap-3.5 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-slate-500 uppercase font-mono font-bold">Detected Region</p>
              <p className="text-sm font-semibold text-slate-900">{result.region_desc || 'Facial Area'}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/90 border border-slate-200 flex items-center gap-3.5 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-slate-500 uppercase font-mono font-bold">Neural Architecture</p>
              <p className="text-sm font-semibold text-slate-900">EfficientNet-B0 + Grad-CAM Hooks</p>
            </div>
          </div>
        </div>
      </div>

      {/* Video Keyframe Timeline & Deepfake Anomaly Frame Gallery */}
      {isVideo && flaggedTimestamps.length > 0 && (
        <div className="thadam-glass p-6 sm:p-7 rounded-2xl space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                <span>Deepfake Anomaly Frames Gallery ({flaggedTimestamps.length} Flagged Keyframes)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any row in the timeline table below to spotlight and view the corresponding anomaly frame in the gallery.
              </p>
            </div>
            <span className="badge-fake text-xs">
              {isFake ? 'MANIPULATION IDENTIFIED' : 'ANALYZED FRAMES'}
            </span>
          </div>

          {/* Featured Active Keyframe Spotlight Viewer */}
          {selectedFrameIdx >= 0 && selectedFrameIdx < flaggedTimestamps.length && (
            <div className="bg-slate-950 text-white rounded-2xl p-4 sm:p-6 border border-slate-800 shadow-xl space-y-4 page-transition">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="bg-indigo-600 text-white px-2.5 py-1 rounded-lg text-xs font-mono font-bold">
                    Keyframe #{flaggedTimestamps[selectedFrameIdx].frame_idx}
                  </span>
                  <span className="text-xs text-cyan-400 font-mono font-bold">
                    Time: {flaggedTimestamps[selectedFrameIdx].timestamp}
                  </span>
                  <span className="text-xs text-rose-400 font-mono font-bold bg-rose-950/80 px-2 py-0.5 rounded border border-rose-800">
                    Anomaly Score: {parseFloat(flaggedTimestamps[selectedFrameIdx].fake_prob).toFixed(1)}%
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedFrameIdx(prev => Math.max(0, prev - 1))}
                    disabled={selectedFrameIdx === 0}
                    className="px-3 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                  >
                    ← Prev
                  </button>
                  <span className="text-xs font-mono text-slate-400">
                    {selectedFrameIdx + 1} / {flaggedTimestamps.length}
                  </span>
                  <button
                    onClick={() => setSelectedFrameIdx(prev => Math.min(flaggedTimestamps.length - 1, prev + 1))}
                    disabled={selectedFrameIdx === flaggedTimestamps.length - 1}
                    className="px-3 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Next →
                  </button>
                </div>
              </div>

              {/* Large Image Canvas */}
              <div className="relative w-full h-80 sm:h-96 rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center border border-slate-800">
                <img
                  src={flaggedTimestamps[selectedFrameIdx].image_url || annotatedUrl}
                  alt={`Spotlight Frame ${flaggedTimestamps[selectedFrameIdx].frame_idx}`}
                  className="w-full h-full object-contain"
                />
                <div className="absolute bottom-3 left-3 bg-slate-950/90 text-slate-200 px-3 py-1 rounded-lg text-xs font-mono border border-slate-700 backdrop-blur-xs flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                  <span>Marked Region: <strong>{flaggedTimestamps[selectedFrameIdx].region}</strong></span>
                </div>
              </div>
            </div>
          )}

          {/* Visual Grid of All Deepfake Anomaly Frames */}
          <div>
            <h4 className="text-xs font-bold text-slate-700 uppercase font-mono mb-3">All Flagged Anomaly Frames Grid</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {flaggedTimestamps.map((item, idx) => {
                const frameImg = item.image_url || annotatedUrl;
                const isSelected = selectedFrameIdx === idx;
                return (
                  <div 
                    key={idx}
                    id={`anomaly-card-${idx}`}
                    onClick={() => {
                      setSelectedFrameIdx(idx);
                      document.getElementById(`anomaly-row-${idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }}
                    className={`rounded-2xl border overflow-hidden transition-all flex flex-col cursor-pointer group ${
                      isSelected 
                        ? 'border-indigo-500 ring-4 ring-indigo-500/25 shadow-lg bg-indigo-50/30 scale-[1.02]' 
                        : 'bg-white/95 border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md'
                    }`}
                  >
                    {/* Frame Image with Overlay Badges */}
                    <div className="relative h-44 bg-slate-950 flex items-center justify-center overflow-hidden">
                      <img 
                        src={frameImg} 
                        alt={`Anomaly Frame ${item.frame_idx}`}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      />
                      
                      {/* Timestamp Badge */}
                      <div className="absolute top-2.5 left-2.5 bg-slate-950/85 backdrop-blur-xs text-white px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 border border-slate-700">
                        <Clock className="w-3 h-3 text-cyan-400" />
                        <span>{item.timestamp}</span>
                      </div>

                      {/* Fake Probability Badge */}
                      <div className="absolute top-2.5 right-2.5 bg-rose-600 text-white px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold shadow-xs">
                        {parseFloat(item.fake_prob).toFixed(1)}% Fake
                      </div>

                      {/* Frame Index Pill */}
                      <div className="absolute bottom-2.5 left-2.5 bg-slate-900/90 text-slate-300 px-2 py-0.5 rounded text-[10px] font-mono">
                        Frame #{item.frame_idx}
                      </div>

                      {isSelected && (
                        <div className="absolute bottom-2.5 right-2.5 bg-indigo-600 text-white px-2 py-0.5 rounded text-[10px] font-mono font-bold">
                          Selected
                        </div>
                      )}
                    </div>

                    {/* Frame Details & Anomaly Location */}
                    <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 uppercase font-mono">Marked Anomaly Region</p>
                        <p className="text-xs font-bold text-slate-900 mt-0.5">{item.region}</p>
                      </div>

                      {/* Fake probability bar */}
                      <div className="space-y-1">
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-rose-500 h-full rounded-full transition-all duration-300" 
                            style={{ width: `${Math.min(100, Math.max(0, item.fake_prob))}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Timeline Sequence Summary Table */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="text-xs font-bold text-slate-700 uppercase font-mono">
                Interactive Timeline Table (Click any row to display frame)
              </h4>
              <span className="text-[11px] font-mono text-indigo-600">
                Active: Keyframe #{flaggedTimestamps[selectedFrameIdx]?.frame_idx} ({flaggedTimestamps[selectedFrameIdx]?.timestamp})
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-xs">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-100/90 text-slate-600 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="p-3.5">Timestamp</th>
                    <th className="p-3.5">Frame #</th>
                    <th className="p-3.5">Anomaly Score</th>
                    <th className="p-3.5">Detected Anomaly Region</th>
                    <th className="p-3.5 text-right">Gallery Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white/90">
                  {flaggedTimestamps.map((item, idx) => {
                    const isSelected = selectedFrameIdx === idx;
                    return (
                      <tr 
                        key={idx}
                        id={`anomaly-row-${idx}`}
                        onClick={() => {
                          setSelectedFrameIdx(idx);
                          document.getElementById(`anomaly-card-${idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        className={`transition-colors cursor-pointer ${
                          isSelected 
                            ? 'bg-indigo-50 font-semibold border-l-4 border-l-indigo-600 text-indigo-950' 
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="p-3.5 font-mono text-indigo-700 font-bold">{item.timestamp}</td>
                        <td className="p-3.5 font-mono">#{item.frame_idx}</td>
                        <td className="p-3.5">
                          <span className="text-rose-600 font-bold">{parseFloat(item.fake_prob).toFixed(1)}%</span>
                        </td>
                        <td className="p-3.5 text-slate-800 font-medium">{item.region}</td>
                        <td className="p-3.5 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedFrameIdx(idx);
                              document.getElementById(`anomaly-card-${idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }}
                            className={`text-xs px-3 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white border-indigo-200'
                            }`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isSelected ? 'Viewing' : 'View in Gallery'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
