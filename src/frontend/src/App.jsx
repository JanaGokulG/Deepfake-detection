import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import HistoryPage from './pages/HistoryPage';
import SecurityPage from './pages/SecurityPage';

export default function App() {
  const [user, setUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Verify authentication state on startup
  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    setAuthModalOpen(false);
  };

  return (
    <Router>
      <div className="min-h-screen flex flex-col font-sans selection:bg-indigo-600 selection:text-white">
        <Navbar 
          user={user} 
          onLogout={handleLogout} 
          onOpenAuth={() => setAuthModalOpen(true)}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6">
          <Routes>
            <Route path="/" element={<LandingPage user={user} onOpenAuth={() => setAuthModalOpen(true)} />} />
            
            <Route 
              path="/login" 
              element={user ? <Navigate to="/dashboard" replace /> : <LoginPage onLoginSuccess={handleLoginSuccess} />} 
            />

            {/* Seamless, Non-blocking Studio Route */}
            <Route 
              path="/dashboard" 
              element={
                <DashboardPage 
                  user={user} 
                  onOpenAuth={() => setAuthModalOpen(true)} 
                />
              } 
            />

            {/* Seamless, Non-blocking Audit Trail Routes */}
            <Route 
              path="/history" 
              element={
                <HistoryPage 
                  user={user} 
                  onOpenAuth={() => setAuthModalOpen(true)} 
                />
              } 
            />
            <Route 
              path="/history/:userId" 
              element={
                <HistoryPage 
                  user={user} 
                  onOpenAuth={() => setAuthModalOpen(true)} 
                />
              } 
            />

            <Route path="/security" element={<SecurityPage />} />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <Footer />

        {/* Fluid In-Place Liquid Glass Auth Modal */}
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onLoginSuccess={handleLoginSuccess}
        />
      </div>
    </Router>
  );
}
