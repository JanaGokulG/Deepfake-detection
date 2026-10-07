import React from 'react';
import { ShieldCheck, Lock, EyeOff, Server, Cloud, CheckCircle2 } from 'lucide-react';

export default function SecuritySpecs() {
  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 my-8">
      {/* Header Banner */}
      <div className="glass-panel p-8 rounded-3xl text-center relative overflow-hidden">
        <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/30 text-purple-400 flex items-center justify-center mx-auto mb-4 shadow-xl shadow-purple-500/20">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h2 className="text-3xl font-extrabold gradient-text mb-2">Privacy & Security Protocol</h2>
        <p className="text-sm text-slate-400 max-w-2xl mx-auto">
          Our platform enforces enterprise-grade encryption, zero unnecessary data harvesting, secure media processing, and HTTP-only session protection.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: End-to-End Session Shield */}
        <div className="glass-panel p-6 rounded-2xl space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-100">Encrypted HTTP-Only Session Shield</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Authentication sessions are strictly protected using HTTP-Only and SameSite cookie protocols. Session tokens are isolated from client-side script access to prevent cross-site exposure.
          </p>
          <div className="pt-2 text-[11px] font-mono text-purple-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            HTTP-Only Cookie Protection Active
          </div>
        </div>

        {/* Card 2: Zero Personal Data Collection */}
        <div className="glass-panel p-6 rounded-2xl space-y-3">
          <div className="w-10 h-10 rounded-xl bg-pink-500/20 text-pink-400 flex items-center justify-center">
            <EyeOff className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-100">Zero Unnecessary Data Collection</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            We prioritize user privacy. No personal metadata, browsing logs, or unnecessary profile details are collected. Passwords are cryptographically salted and hashed using standard bcrypt algorithm.
          </p>
          <div className="pt-2 text-[11px] font-mono text-pink-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Data Minimization Standard Enforced
          </div>
        </div>

        {/* Card 3: Encrypted Media Storage */}
        <div className="glass-panel p-6 rounded-2xl space-y-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <Cloud className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-100">Compressed & Isolated Media Delivery</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Uploaded images and videos undergo automatic format optimization and compression. Media assets and heatmap visual explanations are stored in secure cloud storage with limited access scope.
          </p>
          <div className="pt-2 text-[11px] font-mono text-indigo-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Automatic Compression Active
          </div>
        </div>

        {/* Card 4: Secured Database Explanation Persistence */}
        <div className="glass-panel p-6 rounded-2xl space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Server className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-100">Secured Database Record Storage</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Deepfake analysis reports, keyframe timestamps, and AI artifact explanations are bound to your user account and safely stored in an isolated database environment accessible only by authenticated session holders.
          </p>
          <div className="pt-2 text-[11px] font-mono text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Protected Database Isolation
          </div>
        </div>
      </div>
    </div>
  );
}
