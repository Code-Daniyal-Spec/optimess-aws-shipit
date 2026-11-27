import React from 'react';
import { Utensils, LogOut, RefreshCw } from 'lucide-react';

export default function Navbar({ user, isDemoSession = false, onLogout, onSwitchPersona, onRefresh, loading }) {
  const getRoleBadge = (role) => {
    switch (role) {
      case 'ADMIN':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">Mess Secretary (Admin)</span>;
      case 'STAFF':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Mess Staff (Scanner)</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">Boarder</span>;
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-amber-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Utensils className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-300 bg-clip-text text-transparent">
                OptiMess
              </span>
              <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                RP Hall
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium hidden sm:block">
              IIT Kharagpur • Pay-Per-Meal Dining
            </p>
          </div>
        </div>

        {/* AWS Live Badge & Controls */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>AWS ap-southeast-2</span>
            <span className="text-slate-600">|</span>
            <span className="text-emerald-400 font-mono">100% Free Tier</span>
          </div>

          <button
            onClick={onRefresh}
            disabled={loading}
            title="Refresh Data"
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
          </button>

          {user && (
            <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 border-l border-slate-800">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-semibold text-slate-200 flex items-center justify-end gap-1.5">
                  {user.name}
                </div>
                <div className="flex items-center justify-end gap-2 mt-0.5">
                  <span className="text-xs text-slate-400 font-mono">{user.roll_no}</span>
                  {getRoleBadge(user.role)}
                </div>
              </div>

              {isDemoSession && (
                <button
                  onClick={onSwitchPersona}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition cursor-pointer"
                >
                  Switch Persona
                </button>
              )}

              <button
                onClick={onLogout}
                title="Logout"
                className="px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition flex items-center gap-1.5 text-xs font-medium cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}