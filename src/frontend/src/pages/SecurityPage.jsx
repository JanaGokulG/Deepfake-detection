import React from 'react';
import { ShieldCheck, Lock, EyeOff, Server, Cloud, CheckCircle2, Key, Database } from 'lucide-react';

export default function SecurityPage() {
  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 py-8">
      {/* Header Banner */}
      <div className="thadam-glass p-8 sm:p-10 rounded-3xl text-center relative overflow-hidden">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center mx-auto mb-4 shadow-sm">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
          Security & Cryptographic Trust Architecture
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
          THADAM adheres to strict zero-knowledge data minimization, enterprise encryption, HTTP-only session isolation, and tamper-resistant audit persistence.
        </p>
      </div>

      {/* Grid of Security Commitments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Shield 1 */}
        <div className="thadam-glass p-7 space-y-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Encrypted HTTP-Only Session Tokens</h3>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            Authentication sessions are protected using HTTP-Only and SameSite cookie protocols. Client-side scripts cannot access or extract JWT tokens, eliminating cross-site token interception risks.
          </p>
          <div className="pt-2 text-[11px] font-mono font-bold text-indigo-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>HTTP-Only Secure Cookie Isolation Active</span>
          </div>
        </div>

        {/* Shield 2 */}
        <div className="thadam-glass p-7 space-y-3.5">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
            <EyeOff className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Zero Unnecessary Data Harvesting</h3>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            We store only your email identifier and a cryptographically salted bcrypt password hash. No intrusive tracking, browsing telemetry, or personal metadata is collected.
          </p>
          <div className="pt-2 text-[11px] font-mono font-bold text-rose-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Data Minimization Standard Enforced</span>
          </div>
        </div>

        {/* Shield 3 */}
        <div className="thadam-glass p-7 space-y-3.5">
          <div className="w-11 h-11 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center">
            <Cloud className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Isolated & Compressed Media Cloud</h3>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            Uploaded evidence and Grad-CAM visual heatmaps are processed through an isolated cloud pipeline with automatic compression, reducing bandwidth while securing raw evidence links.
          </p>
          <div className="pt-2 text-[11px] font-mono font-bold text-cyan-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Encrypted Cloud Pipeline Active</span>
          </div>
        </div>

        {/* Shield 4 */}
        <div className="thadam-glass p-7 space-y-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">PostgreSQL Relational Audit Isolation</h3>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            Forensic verdicts, confidence metrics, and natural language explanations are bound to your user ID and permanently recorded in an isolated relational PostgreSQL database.
          </p>
          <div className="pt-2 text-[11px] font-mono font-bold text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>PostgreSQL Relational Isolation Active</span>
          </div>
        </div>
      </div>
    </div>
  );
}
