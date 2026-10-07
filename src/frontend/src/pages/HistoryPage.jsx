import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import { 
  History, 
  Trash2, 
  Calendar, 
  Search, 
  ShieldAlert, 
  ShieldCheck, 
  FileVideo, 
  FileImage, 
  Lock, 
  ArrowRight,
  ArrowLeft,
  Eye,
  ExternalLink,
  Sparkles,
  Fingerprint
} from 'lucide-react';
import ResultCard from '../components/ResultCard';

export default function HistoryPage({ user, onOpenAuth }) {
  const { userId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const dataId = searchParams.get('data_id') || searchParams.get('id');

  const [history, setHistory] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');

  const navigate = useNavigate();

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const endpoint = userId ? `/api/history/user/${userId}` : '/api/history';
      const res = await fetch(endpoint);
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
    } else {
      setLoading(false);
    }
  }, [user, userId]);

  // Sync selected record when dataId query param is present or changes
  useEffect(() => {
    if (!dataId) {
      setSelectedRecord(null);
      return;
    }

    const idNum = parseInt(dataId, 10);
    const existing = history.find(item => item.id === idNum);
    if (existing) {
      setSelectedRecord(existing);
    } else if (user) {
      // Fetch directly if not in preloaded list
      fetch(`/api/history/${idNum}`)
        .then(res => res.json())
        .then(data => {
          if (data.success && data.data) {
            setSelectedRecord(data.data);
          } else {
            setError(data.error || 'Analysis record not found');
          }
        })
        .catch(err => setError('Failed to retrieve specific analysis'));
    }
  }, [dataId, history, user]);

  const handleSelectRecord = (record) => {
    setSelectedRecord(record);
    const targetUserId = userId || user?.id || 'me';
    navigate(`/history/${targetUserId}?data_id=${record.id}`);
  };

  const handleBackToList = () => {
    setSelectedRecord(null);
    const targetUserId = userId || user?.id;
    if (targetUserId) {
      navigate(`/history/${targetUserId}`);
    } else {
      navigate('/history');
    }
  };

  const handleDelete = async (id, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Confirm deletion of this forensic record from PostgreSQL?')) return;

    try {
      const res = await fetch(`/api/history/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setHistory(prev => prev.filter(item => item.id !== id));
        if (selectedRecord && selectedRecord.id === id) {
          handleBackToList();
        }
      } else {
        alert('Failed to delete forensic entry');
      }
    } catch (err) {
      alert('Failed to delete forensic entry: ' + err.message);
    }
  };

  // If user is not authenticated, show an elegant in-place invitation card without redirect stutter
  if (!user) {
    return (
      <div className="w-full max-w-3xl mx-auto py-12 page-transition">
        <div className="thadam-glass p-8 sm:p-12 text-center space-y-5 rounded-3xl border-indigo-200">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto shadow-sm">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Audit Trail Access Protected
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              Historical deepfake reports, Grad-CAM explanations, and media metadata are protected per-session.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={onOpenAuth}
              className="btn-thadam-primary px-8 py-3.5 text-sm cursor-pointer"
            >
              <span>Sign In to Access Your Audit Trail</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // If a specific record is selected / requested via route:
  if (selectedRecord) {
    return (
      <div className="space-y-6 py-4 page-transition">
        {/* Navigation Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <button
            onClick={handleBackToList}
            className="inline-flex items-center gap-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-4 py-2 rounded-xl transition-all cursor-pointer shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Audit Trail Archive</span>
          </button>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-500">
              Record ID: <strong className="text-slate-800">#{selectedRecord.id}</strong>
            </span>
            <span className="text-xs text-slate-400 font-mono">•</span>
            <span className="text-xs font-mono text-slate-500">
              {new Date(selectedRecord.created_at).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Detailed Forensic Output View using ResultCard */}
        <ResultCard
          result={selectedRecord}
          onDeleteFromDb={(id) => handleDelete(id)}
        />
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
    <div className="space-y-6 py-4 page-transition">
      {/* Header Controls */}
      <div className="thadam-glass p-6 sm:p-8 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold mb-2">
            <Fingerprint className="w-3.5 h-3.5 text-indigo-600" />
            <span>Audit Trail Database Archive</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Forensic Audit Trail</h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">Historical deepfake verdicts and Grad-CAM explanations stored in PostgreSQL</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64 flex items-center">
            <div className="absolute left-3.5 pointer-events-none text-slate-400 flex items-center justify-center">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search filename or verdict..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="thadam-input thadam-input-icon text-xs py-2.5"
            />
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="thadam-input text-xs w-32 cursor-pointer"
          >
            <option value="all">All Media</option>
            <option value="image">Images</option>
            <option value="video">Videos</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="thadam-glass p-12 text-center">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-xs text-slate-500 font-mono font-medium">Querying forensic records from PostgreSQL...</p>
        </div>
      ) : error ? (
        <div className="thadam-glass p-6 text-center text-rose-700 text-sm font-semibold">
          {error}
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="thadam-glass p-12 text-center text-slate-500 space-y-3">
          <p className="text-base font-bold text-slate-800">No forensic records found in audit trail.</p>
          <p className="text-xs text-slate-500">Upload an image or video in the Studio to generate new forensic evidence.</p>
          <div className="pt-2">
            <button
              onClick={() => navigate('/dashboard')}
              className="btn-thadam-primary text-xs py-2 px-5 cursor-pointer"
            >
              <span>Go to Studio Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredHistory.map((item) => {
            const isFake = item.verdict === 'FAKE' || item.verdict === 'DEEPFAKE VIDEO';
            return (
              <div
                key={item.id}
                onClick={() => handleSelectRecord(item)}
                className="thadam-glass p-5 rounded-2xl hover:border-indigo-300 hover:shadow-md cursor-pointer transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 group"
              >
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${isFake ? 'bg-rose-100 text-rose-700 border border-rose-200' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'}`}>
                    {isFake ? <ShieldAlert className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
                  </div>

                  <div className="overflow-hidden">
                    <div className="flex items-center gap-2">
                      <span className={isFake ? 'badge-fake' : 'badge-real'}>
                        {item.verdict} ({parseFloat(item.confidence).toFixed(1)}%)
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono uppercase font-bold flex items-center gap-1">
                        {item.media_type === 'video' ? <FileVideo className="w-3.5 h-3.5" /> : <FileImage className="w-3.5 h-3.5" />}
                        {item.media_type}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 truncate mt-1.5 group-hover:text-indigo-600 transition-colors">
                      {item.file_name}
                    </h4>

                    <p className="text-xs text-slate-600 line-clamp-1 mt-0.5 font-normal">
                      {item.explanation_text}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-slate-200 pt-3 md:pt-0">
                  <div className="text-right hidden sm:block">
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 font-mono font-medium">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectRecord(item);
                    }}
                    className="btn-thadam-primary text-xs py-2 px-3.5 shadow-xs flex items-center gap-1.5 cursor-pointer font-bold tracking-wide"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Output</span>
                  </button>

                  <button
                    onClick={(e) => handleDelete(item.id, e)}
                    className="text-slate-400 hover:text-rose-600 transition-colors p-2 rounded-xl hover:bg-rose-50 cursor-pointer border border-transparent hover:border-rose-200"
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
