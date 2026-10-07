import React, { useState, useEffect } from 'react';
import { History, Trash2, ExternalLink, Calendar, Search, Filter, ShieldAlert, ShieldCheck } from 'lucide-react';

export default function HistoryView({ user, onSelectResult }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/history');
      const data = await res.json();
      if (data.success) {
        setHistory(data.data || []);
      } else {
        throw new Error(data.error || 'Failed to load history');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchHistory();
    }
  }, [user]);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this analysis record from PostgreSQL?')) return;

    try {
      const res = await fetch(`/api/history/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setHistory(history.filter(item => item.id !== id));
      }
    } catch (err) {
      alert('Failed to delete entry');
    }
  };

  if (!user) {
    return (
      <div className="w-full max-w-4xl mx-auto glass-panel p-12 text-center my-8">
        <History className="w-12 h-12 text-slate-500 mx-auto mb-3" />
        <h3 className="text-xl font-bold text-slate-200 mb-2">Login Required</h3>
        <p className="text-sm text-slate-400">Please log in to view your saved deepfake media explanations from PostgreSQL.</p>
      </div>
    );
  }

  const filteredHistory = history.filter(item => {
    const matchesSearch = item.file_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.verdict.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'all' || item.media_type === filterType;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 my-8">
      {/* Header & Controls */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold gradient-text">Analysis History (PostgreSQL)</h2>
          <p className="text-xs text-slate-400">Explanations and Cloudinary URLs stored in DB</p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Search bar */}
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
            <input
              type="text"
              placeholder="Search history..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-9 text-xs"
            />
          </div>

          {/* Filter Type */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="input-field text-xs w-28 cursor-pointer"
          >
            <option value="all">All Media</option>
            <option value="image">Images</option>
            <option value="video">Videos</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="glass-panel p-12 text-center">
          <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-sm text-slate-400">Fetching history from PostgreSQL database...</p>
        </div>
      ) : error ? (
        <div className="glass-panel p-6 text-center text-rose-400 text-sm">
          {error}
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="glass-panel p-12 text-center text-slate-400">
          <p className="text-base font-medium">No analysis records found.</p>
          <p className="text-xs text-slate-500 mt-1">Upload an image or video in the Detector tab to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredHistory.map((item) => {
            const isFake = item.verdict === 'FAKE' || item.verdict === 'DEEPFAKE VIDEO';
            return (
              <div
                key={item.id}
                onClick={() => onSelectResult(item)}
                className="glass-panel p-5 rounded-2xl hover:border-cyan-500/40 cursor-pointer transition-all flex flex-col md:flex-row items-center justify-between gap-4 group"
              >
                <div className="flex items-center gap-4 w-full md:w-auto">
                  {/* Thumbnail / Badge Icon */}
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${isFake ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                    {isFake ? <ShieldAlert className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
                  </div>

                  <div className="overflow-hidden">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${isFake ? 'bg-rose-950/80 text-rose-400 border border-rose-800' : 'bg-emerald-950/80 text-emerald-400 border border-emerald-800'}`}>
                        {item.verdict} ({parseFloat(item.confidence).toFixed(1)}%)
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono uppercase">
                        {item.media_type}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-100 truncate mt-1 group-hover:text-cyan-400 transition-colors">
                      {item.file_name}
                    </h4>

                    <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                      {item.explanation_text}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-slate-800 pt-3 md:pt-0">
                  <div className="text-right">
                    <p className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  <button
                    onClick={(e) => handleDelete(item.id, e)}
                    className="text-slate-500 hover:text-rose-400 transition-colors p-2 rounded-lg hover:bg-rose-500/10"
                    title="Delete record from PostgreSQL"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
