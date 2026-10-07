import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Fingerprint, 
  LayoutDashboard, 
  History, 
  ShieldCheck, 
  LogOut, 
  User, 
  Sparkles, 
  Menu, 
  X, 
  Home,
  ArrowRight
} from 'lucide-react';

export default function Navbar({ user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  return (
    <header className="thadam-nav-glass sticky top-0 z-50 px-4 sm:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand / Logo */}
        <Link to="/" className="flex items-center gap-3 cursor-pointer group select-none">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-cyan-600 flex items-center justify-center shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform shrink-0">
            <Fingerprint className="w-6 h-6 text-white" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight text-slate-900 leading-none">
                THADAM
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                FORENSICS
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono tracking-wider hidden sm:block mt-0.5">
              NEURAL TRACE AUTHENTICATION
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1.5 bg-slate-100/90 p-1.5 rounded-xl border border-slate-200/90">
          <Link
            to="/"
            className={`thadam-nav-link ${isActive('/') ? 'active' : ''}`}
          >
            <Home className="w-4 h-4 text-slate-500" />
            <span>Home</span>
          </Link>

          <Link
            to="/dashboard"
            className={`thadam-nav-link ${isActive('/dashboard') ? 'active' : ''}`}
          >
            <LayoutDashboard className="w-4 h-4 text-indigo-600" />
            <span>Studio</span>
          </Link>

          <Link
            to="/history"
            className={`thadam-nav-link ${isActive('/history') ? 'active' : ''}`}
          >
            <History className="w-4 h-4 text-emerald-600" />
            <span>Audit Trail</span>
          </Link>

          <Link
            to="/security"
            className={`thadam-nav-link ${isActive('/security') ? 'active' : ''}`}
          >
            <ShieldCheck className="w-4 h-4 text-cyan-600" />
            <span>Security</span>
          </Link>
        </nav>

        {/* Desktop User Account Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <>
              <div className="flex items-center gap-2.5 bg-white/95 px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs">
                <div className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
                  <User className="w-3.5 h-3.5" />
                </div>
                <div className="text-xs leading-tight">
                  <p className="text-slate-800 font-bold truncate max-w-[140px]">{user.email}</p>
                  <p className="text-emerald-600 font-mono text-[10px]">Session Active</p>
                </div>
              </div>

              <button
                id="btn-nav-logout"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-700 hover:text-white bg-rose-50 hover:bg-rose-600 border border-rose-200 hover:border-rose-600 rounded-xl transition-all duration-200 shadow-xs cursor-pointer group"
                title="Sign out of current session"
              >
                <LogOut className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="btn-thadam-primary text-xs"
            >
              <User className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <div className="flex items-center md:hidden gap-2">
          {!user && (
            <button
              onClick={() => navigate('/login')}
              className="btn-thadam-primary py-1.5 px-3 text-xs"
            >
              Sign In
            </button>
          )}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="text-slate-700 p-2 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-3 pt-3 border-t border-slate-200 flex flex-col gap-1.5 bg-white/90 p-3 rounded-2xl border border-slate-200 shadow-lg">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`thadam-nav-link w-full justify-start ${isActive('/') ? 'active' : ''}`}
          >
            <Home className="w-4 h-4 text-slate-500" />
            <span>Home</span>
          </Link>
          <Link
            to="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className={`thadam-nav-link w-full justify-start ${isActive('/dashboard') ? 'active' : ''}`}
          >
            <LayoutDashboard className="w-4 h-4 text-indigo-600" />
            <span>Studio</span>
          </Link>
          <Link
            to="/history"
            onClick={() => setMobileMenuOpen(false)}
            className={`thadam-nav-link w-full justify-start ${isActive('/history') ? 'active' : ''}`}
          >
            <History className="w-4 h-4 text-emerald-600" />
            <span>Audit Trail</span>
          </Link>
          <Link
            to="/security"
            onClick={() => setMobileMenuOpen(false)}
            className={`thadam-nav-link w-full justify-start ${isActive('/security') ? 'active' : ''}`}
          >
            <ShieldCheck className="w-4 h-4 text-cyan-600" />
            <span>Security & Privacy</span>
          </Link>

          {user && (
            <div className="pt-2.5 mt-1 border-t border-slate-100 flex items-center justify-between px-2">
              <span className="text-xs text-slate-700 font-medium truncate">{user.email}</span>
              <button
                onClick={() => {
                  onLogout();
                  setMobileMenuOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-600 hover:text-white transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
