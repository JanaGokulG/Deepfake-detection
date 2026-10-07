import React from 'react';
import { Fingerprint, Shield, Lock, Cpu } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white/70 backdrop-blur-md py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm shrink-0">
            <Fingerprint className="w-4 h-4" />
          </div>
          <div>
            <span className="font-extrabold text-sm text-slate-900 tracking-tight">THADAM AI</span>
            <p className="text-[11px] text-slate-500 font-mono">Neural Forensic Artifact & Authenticity Detection System</p>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs text-slate-600 font-medium">
          <Link to="/" className="hover:text-indigo-600 transition-colors">Home</Link>
          <Link to="/dashboard" className="hover:text-indigo-600 transition-colors">Detection Studio</Link>
          <Link to="/history" className="hover:text-indigo-600 transition-colors">Audit Trail</Link>
          <Link to="/security" className="hover:text-indigo-600 transition-colors">Security Protocol</Link>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
          <span className="flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            HTTP-Only Secure
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Cpu className="w-3.5 h-3.5 text-indigo-600" />
            PyTorch Vision
          </span>
        </div>
      </div>
    </footer>
  );
}
