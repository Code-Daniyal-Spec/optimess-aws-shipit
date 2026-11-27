import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import LoginModal from './components/LoginModal';
import BoarderView from './components/BoarderView';
import StaffScannerView from './components/StaffScannerView';
import AdminView from './components/AdminView';
import QrModal from './components/QrModal';
import ReviewModal from './components/ReviewModal';
import { api, authStorage } from './api';

const DEMO_MODE_KEY = 'optimess_demo_session';

export default function App() {
  const [user, setUser] = useState(() => authStorage.getUser());
  const [isDemoSession, setIsDemoSession] = useState(() => sessionStorage.getItem(DEMO_MODE_KEY) === 'true');
  const [showLoginModal, setShowLoginModal] = useState(() => !authStorage.getUser());
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [mealsData, setMealsData] = useState(null);
  const [loading, setLoading] = useState(false);
  const demoOverride = false;

  // Modals
  const [activeQrBooking, setActiveQrBooking] = useState(null);
  const [activeReviewMeal, setActiveReviewMeal] = useState(null);

  // Load meals data for boarder / staff
  const loadMeals = async (targetUser = user) => {
    if (!targetUser) return;
    setLoading(true);
    try {
      const data = await api.getMeals(targetUser.roll_no);
      setMealsData(data);
    } catch (err) {
      console.error('Failed to load meals:', err);
      if (err?.status === 401 || err?.status === 403) {
        authStorage.clearSession();
        sessionStorage.removeItem(DEMO_MODE_KEY);
        setUser(null);
        setIsDemoSession(false);
        setShowLoginModal(true);
        setLoginError('Session expired. Please sign in again.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadMeals(user);
    }
  }, [user]);

  const handleLogin = async (rollNo, password, isDemo = false) => {
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await api.login(rollNo, password);
      setUser(res.user);
      setIsDemoSession(Boolean(isDemo));
      if (isDemo) {
        sessionStorage.setItem(DEMO_MODE_KEY, 'true');
      } else {
        sessionStorage.removeItem(DEMO_MODE_KEY);
      }
      setShowLoginModal(false);
      loadMeals(res.user);
    } catch (err) {
      setLoginError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleUpdateUserBalance = (newTotalBilled) => {
    if (!user) return;
    const updated = { ...user, total_billed: newTotalBilled };
    setUser(updated);
    const token = authStorage.getToken();
    if (token) {
      if (localStorage.getItem('optimess_auth_token')) {
        authStorage.saveSession(token, updated, true);
      } else if (sessionStorage.getItem('optimess_auth_token')) {
        authStorage.saveSession(token, updated, false);
      }
    }
  };

  const handleLogout = () => {
    authStorage.clearSession();
    sessionStorage.removeItem(DEMO_MODE_KEY);
    setUser(null);
    setIsDemoSession(false);
    setShowLoginModal(true);
    setMealsData(null);
    setActiveQrBooking(null);
    setActiveReviewMeal(null);
  };

  const handleSwitchPersona = () => {
    handleLogout();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Navigation */}
      <Navbar
        user={user}
        isDemoSession={isDemoSession}
        onLogout={handleLogout}
        onSwitchPersona={handleSwitchPersona}
        onRefresh={() => loadMeals(user)}
        loading={loading}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {showLoginModal || !user ? (
          <LoginModal
            onLogin={handleLogin}
            loading={loginLoading}
            error={loginError}
            clearError={() => setLoginError('')}
          />
        ) : (
          <div>
            {/* Role Header Banner */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-indigo-400 border border-slate-700">
                  {user.roll_no?.slice(0, 2) || 'RP'}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{user.name}</span>
                    <span className="text-xs font-mono text-slate-400">({user.roll_no})</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {user.hall || 'RP Hall'} • {user.room || (user.role === 'STAFF' ? 'Mess Staff Counter' : 'Council')}
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-400 self-start sm:self-auto">
                Signed in as{' '}
                <span className="font-semibold text-slate-200 uppercase">{user.role}</span>
              </div>
            </div>

            {/* Dynamic View by Role */}
            {user.role === 'BOARDER' && (
              <BoarderView
                user={user}
                mealsData={mealsData}
                onRefresh={() => loadMeals(user)}
                onUpdateUserBalance={handleUpdateUserBalance}
                onOpenQr={(booking) => setActiveQrBooking(booking)}
                onOpenReview={(meal) => setActiveReviewMeal(meal)}
                demoOverride={demoOverride}
              />
            )}

            {user.role === 'STAFF' && (
              <StaffScannerView
                user={user}
                mealsData={mealsData}
                onRefresh={() => loadMeals(user)}
              />
            )}

            {user.role === 'ADMIN' && (
              <AdminView
                user={user}
                onRefresh={() => loadMeals(user)}
              />
            )}
          </div>
        )}
      </main>

      {/* QR Pass Modal */}
      {activeQrBooking && (
        <QrModal
          booking={activeQrBooking}
          onClose={() => setActiveQrBooking(null)}
        />
      )}

      {/* Comprehend Review Modal */}
      {activeReviewMeal && (
        <ReviewModal
          meal={activeReviewMeal}
          onClose={() => setActiveReviewMeal(null)}
          onReviewSubmitted={() => {
            loadMeals(user);
          }}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            OptiMess © 2026 • Rajendra Prasad Hall of Residence, IIT Kharagpur
          </div>
          <div className="flex items-center gap-3">
            <span>Powered by AWS Lambda & DynamoDB</span>
            <span>•</span>
            <span className="text-emerald-400 font-mono">Region: ap-southeast-2</span>
          </div>
        </div>
      </footer>
    </div>
  );
}