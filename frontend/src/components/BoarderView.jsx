import React, { useState } from 'react';
import {
  Wallet,
  Receipt,
  UtensilsCrossed,
  PiggyBank,
  Clock,
  QrCode,
  CheckCircle,
  XCircle,
  Star
} from 'lucide-react';
import { api } from '../api';

export default function BoarderView({
  user,
  mealsData,
  onRefresh,
  onUpdateUserBalance,
  onOpenQr,
  onOpenReview,
  demoOverride = false
}) {
  const [selectedDateFilter, setSelectedDateFilter] = useState('ALL'); // ALL, TODAY, TOMORROW
  const [actionLoading, setActionLoading] = useState(null);
  const [notification, setNotification] = useState(null);

  const meals = mealsData?.meals || [];
  const todayStr = mealsData?.today || '';
  const tomorrowStr = mealsData?.tomorrow || '';

  const totalDeposit = Number(user?.semester_deposit || 18000);
  const totalBilled = Number(user?.total_billed || 0);
  const mealsRedeemed = Number(user?.meals_redeemed || 0);
  const remainingDeposit = Math.max(0, totalDeposit - totalBilled);

  // Filter meals
  const filteredMeals = meals.filter((m) => {
    if (selectedDateFilter === 'TODAY') return m.date === todayStr;
    if (selectedDateFilter === 'TOMORROW') return m.date === tomorrowStr;
    return true;
  });

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleOptIn = async (mealId) => {
    setActionLoading(mealId);
    try {
      const res = await api.optIn(mealId, demoOverride);
      showNotification('success', res.message || 'Opted in and billed. 100% refundable before cutoff.');
      if (res.total_billed !== undefined && onUpdateUserBalance) {
        onUpdateUserBalance(res.total_billed);
      }
      onRefresh();
      if (res.booking) {
        onOpenQr(res.booking);
      }
    } catch (err) {
      if (err?.status === 403) {
        showNotification('error', 'Session expired. Please sign out and sign back in.');
      } else {
        showNotification('error', err.message || 'Opt-in failed');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleOptOut = async (eOrMealId, maybeMealId) => {
    let mealId = maybeMealId;
    if (eOrMealId && typeof eOrMealId === 'object') {
      if (typeof eOrMealId.preventDefault === 'function') eOrMealId.preventDefault();
      if (typeof eOrMealId.stopPropagation === 'function') eOrMealId.stopPropagation();
    } else if (typeof eOrMealId === 'string') {
      mealId = eOrMealId;
    }

    if (!mealId) {
      showNotification('error', 'Missing meal ID for cancellation.');
      return;
    }

    setActionLoading(mealId);
    try {
      const res = await api.optOut(mealId, demoOverride);
      showNotification('success', res.message || 'Opt-out successful. Refund credited back immediately.');
      if (res.total_billed !== undefined && onUpdateUserBalance) {
        onUpdateUserBalance(res.total_billed);
      }
      onRefresh();
    } catch (err) {
      if (err?.status === 403) {
        showNotification('error', 'Session expired. Please sign out and sign back in.');
      } else {
        showNotification('error', err.message || 'Opt-out failed. Please try again.');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const getSlotColor = (slot) => {
    switch (slot) {
      case 'BREAKFAST':
        return 'from-amber-500/20 to-amber-600/10 border-amber-500/30 text-amber-400';
      case 'LUNCH':
        return 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30 text-emerald-400';
      case 'SNACKS':
        return 'from-sky-500/20 to-sky-600/10 border-sky-500/30 text-sky-400';
      default: // DINNER
        return 'from-indigo-500/20 to-indigo-600/10 border-indigo-500/30 text-indigo-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Financial Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
            <span>Semester Deposit</span>
            <Wallet className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-white">
            ₹{totalDeposit.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            RP Hall Advance Escrow
          </div>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
            <span>Total Billed</span>
            <Receipt className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-indigo-300">
            ₹{totalBilled.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Only for meals opted in & redeemed
          </div>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
            <span>Meals Redeemed</span>
            <UtensilsCrossed className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-emerald-300">
            {mealsRedeemed}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Scanned passes to date
          </div>
        </div>

        <div className="glass-card p-4 rounded-2xl relative overflow-hidden border-emerald-500/30 bg-emerald-500/5">
          <div className="flex items-center justify-between text-emerald-300 text-xs font-medium mb-1">
            <span>Remaining Refund</span>
            <PiggyBank className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-emerald-400">
            ₹{remainingDeposit.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-emerald-400/80 mt-1">
            Refunded at end of semester
          </div>
        </div>
      </div>

      {/* Action Notification Banner */}
      {notification && (
        <div
          className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between animate-in fade-in duration-200 ${notification.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? (
              <CheckCircle className="w-4 h-4 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      {/* Controls Bar: Date Filters & Cutoff Policy Note */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSelectedDateFilter('ALL')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg font-medium transition ${selectedDateFilter === 'ALL'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
              }`}
          >
            All Slots (8)
          </button>
          <button
            type="button"
            onClick={() => setSelectedDateFilter('TODAY')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg font-medium transition ${selectedDateFilter === 'TODAY'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
              }`}
          >
            Today ({todayStr})
          </button>
          <button
            type="button"
            onClick={() => setSelectedDateFilter('TOMORROW')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg font-medium transition ${selectedDateFilter === 'TOMORROW'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
              }`}
          >
            Tomorrow ({tomorrowStr})
          </button>
        </div>

        <div className="text-xs text-slate-400 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-indigo-400" />
          <span>Opt-in & cancellation lock 1 hour prior to mess service (6 AM, 11 AM, 3 PM, 6 PM IST)</span>
        </div>
      </div>

      {/* Meal Slots Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredMeals.map((meal) => {
          const booking = meal.booking;
          const isOptedIn = booking?.status === 'OPTED_IN';
          const isRedeemed = booking?.status === 'REDEEMED';
          const isLocked = meal.is_locked && !demoOverride;
          const isLoading = actionLoading === meal.meal_id;
          const reviews = meal.reviews || [];

          return (
            <div
              key={meal.meal_id}
              className={`glass-panel rounded-2xl p-5 relative overflow-hidden transition border ${isOptedIn
                  ? 'border-emerald-500/50 shadow-lg shadow-emerald-500/5'
                  : isRedeemed
                    ? 'border-purple-500/40'
                    : 'border-slate-800/80 hover:border-slate-700'
                }`}
            >
              {/* Header: Slot Badge & Price */}
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-extrabold px-2.5 py-0.5 rounded-lg border bg-gradient-to-r ${getSlotColor(
                        meal.slot
                      )}`}
                    >
                      {meal.slot}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      {meal.date === todayStr ? 'Today' : 'Tomorrow'} • {meal.date}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-1">
                    {meal.name}
                  </h3>
                </div>

                <div className="text-right">
                  <div className="text-lg font-black text-white">₹{meal.price}</div>
                  <div className="text-[10px] text-slate-400 font-medium">per plate</div>
                </div>
              </div>

              {/* Timing & Cutoff */}
              <div className="flex items-center gap-4 text-xs text-slate-400 mb-3.5 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>{meal.timing || 'Mess Service'}</span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <span>Cutoff:</span>
                  <span className="font-semibold text-slate-300">
                    {meal.cutoff_hour}:00 IST
                  </span>
                </div>
              </div>

              {/* Menu Items */}
              <div className="mb-4">
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  RP Hall Menu:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {meal.menu_items?.map((item, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              {/* Headcount Stat */}
              <div className="flex items-center justify-between text-xs text-slate-400 mb-4 px-3 py-1.5 rounded-xl bg-slate-900/60 border border-slate-800/60">
                <span>Contractor Cook Count:</span>
                <span className="font-mono font-medium text-slate-200">
                  <span className="text-indigo-400 font-bold">{meal.opted_in_count || 0}</span> opted in •{' '}
                  <span className="text-emerald-400 font-bold">{meal.redeemed_count || 0}</span> redeemed
                </span>
              </div>

              {/* Actions / Status Banner */}
              <div>
                {isOptedIn ? (
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4 text-emerald-400" />
                        <span className="font-semibold">Paid & Booked (₹{booking.price})</span>
                      </div>
                      <span className="text-[10px] text-emerald-400/90 font-medium">
                        100% Refundable before {meal.cutoff_hour}:00 IST
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenQr(booking)}
                        className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-semibold text-xs shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>View Live QR Pass</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleOptOut(e, meal.meal_id)}
                        disabled={isLoading || isLocked}
                        className={`py-2 px-3 rounded-xl font-medium text-xs transition cursor-pointer ${isLocked
                            ? 'bg-slate-800 text-slate-500 border border-slate-700/50 cursor-not-allowed'
                            : 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20'
                          }`}
                      >
                        {isLoading ? 'Processing...' : isLocked ? 'Locked (Cutoff Passed)' : `Cancel & Refund ₹${meal.price}`}
                      </button>
                    </div>
                  </div>
                ) : isRedeemed ? (
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/30 text-xs text-purple-300 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4 text-purple-400" />
                        <span className="font-semibold">Plate Redeemed (Pre-paid ₹{booking.price})</span>
                      </div>
                      <span className="text-[10px] text-purple-400/80">
                        {booking.redeemed_at ? new Date(booking.redeemed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Verified'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenReview(meal)}
                      className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/20 font-medium text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5 text-amber-400" />
                      <span>Review Taste & Food Quality (Comprehend)</span>
                    </button>
                  </div>
                ) : (
                  <div>
                    <button
                      type="button"
                      onClick={() => handleOptIn(meal.meal_id)}
                      disabled={isLoading || isLocked}
                      className={`w-full py-2.5 px-4 rounded-xl font-semibold text-xs transition flex flex-col items-center justify-center gap-0.5 cursor-pointer ${isLocked
                          ? 'bg-slate-800 text-slate-500 border border-slate-700/50 cursor-not-allowed'
                          : 'bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white shadow-lg shadow-indigo-500/20'
                        }`}
                    >
                      {isLoading ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      ) : isLocked ? (
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Cutoff Passed ({meal.cutoff_hour}:00 IST) — Locked</span>
                        </div>
                      ) : (
                        <>
                          <span className="text-sm font-bold">Opt In for ₹{meal.price}</span>
                          <span className="text-[11px] opacity-85 font-normal">
                            Billed on Opt-In (100% refundable before 1-hr cutoff)
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Reviews Display */}
              {reviews.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  <div className="text-[11px] text-slate-400 font-medium mb-1.5 flex items-center justify-between">
                    <span>Recent Diner Reviews ({reviews.length}):</span>
                    <span className="text-amber-400 flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-amber-400" />
                      {reviews[0].rating}/5
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-[11px] text-slate-300 italic">
                    "{reviews[0].comment}"
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500 not-italic">
                      <span>— Anonymous Boarder • Verified Diner</span>
                      {reviews[0].sentiment && (
                        <span className="px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase">
                          {reviews[0].sentiment}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}