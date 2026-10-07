import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Fingerprint, Lock, Mail, Key, ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';

export default function LoginPage({ onLoginSuccess }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = isRegistering ? '/api/auth/register' : '/api/auth/login';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Authentication failed');
      }

      onLoginSuccess(data.user);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-12 px-4">
      <div className="thadam-glass w-full max-w-md p-8 sm:p-10 rounded-3xl shadow-xl relative">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-700 flex items-center justify-center mx-auto mb-4 shadow-md shadow-indigo-500/25">
            <Fingerprint className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {isRegistering ? 'Create THADAM Account' : 'Authenticate Session'}
          </h2>
          <p className="text-xs text-slate-500 mt-1.5">
            {isRegistering
              ? 'Register to access neural deepfake detection and audit storage'
              : 'Sign in to access your forensic studio workspace'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 pointer-events-none text-slate-400 flex items-center justify-center">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="input-login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="investigator@agency.gov"
                className="thadam-input thadam-input-icon text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 pointer-events-none text-slate-400 flex items-center justify-center">
                <Key className="w-4 h-4" />
              </div>
              <input
                id="input-login-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="thadam-input thadam-input-icon text-sm"
              />
            </div>
          </div>

          <button
            id="btn-login-submit"
            type="submit"
            disabled={loading}
            className="btn-thadam-primary w-full justify-center py-3.5 text-sm mt-3"
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>Authenticating Session...</span>
              </span>
            ) : isRegistering ? (
              'Create Account'
            ) : (
              <span className="inline-flex items-center gap-2">
                <span>Sign In to THADAM</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-200 text-center">
          <button
            onClick={() => {
              setIsRegistering(!isRegistering);
              setError('');
            }}
            className="text-xs text-indigo-600 hover:text-indigo-800 transition-colors font-semibold cursor-pointer"
          >
            {isRegistering
              ? 'Already have credentials? Sign in'
              : "Need new access credentials? Register now"}
          </button>
        </div>

        {/* Security Shield Notice */}
        <div className="mt-6 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>
            <strong>Zero-Harvesting Standard:</strong> Sessions are bound to encrypted HTTP-Only cookies. Passwords are salted and hashed.
          </span>
        </div>
      </div>
    </div>
  );
}
