import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Fingerprint, 
  ShieldCheck, 
  Cpu, 
  ArrowRight, 
  Layers, 
  Lock, 
  Zap, 
  Eye, 
  Database, 
  Sparkles,
  CheckCircle2
} from 'lucide-react';

export default function LandingPage({ user }) {
  const navigate = useNavigate();

  return (
    <div className="space-y-24 py-10">
      {/* Hero Section */}
      <section className="text-center max-w-4xl mx-auto space-y-6 px-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>Next-Generation Neural Media Authenticator</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight text-slate-900">
          Uncover the Digital <span className="thadam-title-gradient">Trace of Deepfakes</span> with THADAM AI
        </h1>

        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
          THADAM delivers forensic-grade neural analysis to identify synthetic facial manipulations in images and videos, backed by Grad-CAM visual heatmaps and audit trail persistence.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <button
            onClick={() => navigate(user ? '/dashboard' : '/login')}
            className="btn-thadam-primary text-sm px-8 py-3.5"
          >
            <span>{user ? 'Open Forensic Studio' : 'Get Started with THADAM'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <Link
            to="/security"
            className="btn-thadam-secondary text-sm px-6 py-3.5"
          >
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>Security Architecture</span>
          </Link>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 px-4">
        <div className="thadam-glass p-7 space-y-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shadow-sm">
            <Cpu className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Grad-CAM Neural Heatmaps</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Pinpoints exact spatial anomaly boundaries, edge blending inconsistencies, and facial manipulation artifacts.
          </p>
        </div>

        <div className="thadam-glass p-7 space-y-3.5">
          <div className="w-12 h-12 rounded-2xl bg-cyan-50 text-cyan-600 border border-cyan-100 flex items-center justify-center shadow-sm">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Optimized Cloud Pipeline</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Automatic media compression ensures rapid payload transfers while preserving full visual forensic fidelity.
          </p>
        </div>

        <div className="thadam-glass p-7 space-y-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shadow-sm">
            <Database className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Persistent Audit Archive</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Every analysis verdict, confidence distribution, and artifact explanation is permanently saved in your secure audit trail.
          </p>
        </div>
      </section>

      {/* Forensic Pipeline Steps */}
      <section className="max-w-5xl mx-auto px-4">
        <div className="thadam-glass p-8 sm:p-10 rounded-3xl space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              The THADAM Forensic Verification Pipeline
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Four-stage automated deep learning inspection workflow
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-2.5 shadow-sm">
              <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
                STEP 01
              </span>
              <h4 className="font-bold text-sm text-slate-900">Media Ingestion</h4>
              <p className="text-xs text-slate-500">Upload high-resolution image or video files through our secure gateway.</p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-2.5 shadow-sm">
              <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
                STEP 02
              </span>
              <h4 className="font-bold text-sm text-slate-900">CNN Model Inference</h4>
              <p className="text-xs text-slate-500">PyTorch vision model extracts deep convolutional texture anomalies.</p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-2.5 shadow-sm">
              <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
                STEP 03
              </span>
              <h4 className="font-bold text-sm text-slate-900">Grad-CAM Extraction</h4>
              <p className="text-xs text-slate-500">Backpropagates gradient activations to map pixel-level manipulation artifacts.</p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-2.5 shadow-sm">
              <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
                STEP 04
              </span>
              <h4 className="font-bold text-sm text-slate-900">Audit Recording</h4>
              <p className="text-xs text-slate-500">Persists verdict, explanation, and compressed assets in PostgreSQL.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
