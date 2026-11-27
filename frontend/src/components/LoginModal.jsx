import React, { useState } from 'react';
import { Utensils, KeyRound, User, ArrowRight, ShieldCheck, Zap, AlertCircle } from 'lucide-react';

export default function LoginModal({ onLogin, loading, error, clearError }) {
  const [rollNo, setRollNo] = useState('');
  const [password, setPassword] = useState('');

  const demoPersonas = [
    {
      role: 'BOARDER',
      roll_no: '23ME10045',
      password: 'pass123',
      name: 'Daniyal Khan',
      dept: 'Mechanical Eng.',
      room: 'Room E-214',
      badgeColor: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-400'
    },
    {
      role: 'BOARDER',
      roll_no: '23CS10012',
      password: 'pass123',
      name: 'Aarav Sharma',
      dept: 'Computer Science',
      room: 'Room C-108',
      badgeColor: 'border-blue-500/30 bg-blue-500/10 text-blue-400'
    },
    {
      role: 'STAFF',
      roll_no: 'STAFF01',
      password: 'staff123',
      name: 'Ramesh Kumar',
      dept: 'Mess Counter Scanner',
      room: 'Hall Mess Hall #1',
      badgeColor: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
    },
    {
      role: 'ADMIN',
      roll_no: 'SECY01',
      password: 'secy123',
      name: 'Hall Mess Secretary',
      dept: 'Student Mess Council',
      room: 'Council Office',
      badgeColor: 'border-purple-500/30 bg-purple-500/10 text-purple-400'
    }
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!rollNo || !password) return;
    onLogin(rollNo, password, false);
  };

  const handleQuickDemo = (persona) => {
    setRollNo(persona.roll_no);
    setPassword(persona.password);
    if (clearError) clearError();
    onLogin(persona.roll_no, persona.password, true);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
      <div className="w-full max-w-xl glass-panel rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        {/* Glow accent */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl pointer-events-none"></div>

        {/* Title & Crest */}
        <div className="text-center mb-8 relative">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-amber-500 shadow-xl shadow-indigo-500/25 mb-3">
            <Utensils className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            OptiMess Portal
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Rajendra Prasad Hall of Residence • IIT Kharagpur
          </p>
          <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-[11px] text-slate-300">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Pay-per-meal Dining & QR Verification System</span>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-start gap-2.5 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1">{error}</div>
          </div>
        )}

        {/* 1-Click Quick Demo Switcher */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              1-Click Demo Personas
            </span>
            <span className="text-[11px] text-slate-500">Instant login for judges</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {demoPersonas.map((p) => (
              <button
                key={p.roll_no}
                id={`demo-btn-${p.roll_no.toLowerCase()}`}
                type="button"
                onClick={() => handleQuickDemo(p)}
                disabled={loading}
                className="text-left p-3 rounded-xl bg-slate-900/70 hover:bg-slate-850 border border-slate-800/80 hover:border-slate-700 transition group flex flex-col justify-between cursor-pointer"
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${p.badgeColor}`}>
                    {p.role}
                  </span>
                  <span className="text-xs font-mono text-slate-400 group-hover:text-slate-200 transition">
                    {p.roll_no}
                  </span>
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-200 group-hover:text-indigo-300 transition">
                    {p.name}
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center justify-between mt-0.5">
                    <span>{p.dept}</span>
                    <span className="text-slate-500">{p.room}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Traditional Credentials Form */}
        <form onSubmit={handleSubmit} className="border-t border-slate-800/80 pt-6 space-y-4">
          <div className="text-xs font-medium text-slate-400 mb-2">Or log in with credentials:</div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Roll Number / ID
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                id="login-roll-input"
                type="text"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                placeholder="e.g. 23ME10045, STAFF01, SECY01"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm text-white placeholder-slate-500 transition outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                id="login-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm text-white placeholder-slate-500 transition outline-none"
              />
            </div>
          </div>

          <button
            id="login-submit-button"
            type="submit"
            disabled={loading || !rollNo || !password}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <>
                <span>Sign In to OptiMess</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}