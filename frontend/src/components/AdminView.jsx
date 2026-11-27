import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  PieChart,
  Users,
  Utensils,
  Leaf,
  MessageSquare,
  Sparkles,
  Edit3,
  Save,
  CheckCircle2,
  AlertCircle,
  Tag,
  Clock,
  DollarSign
} from 'lucide-react';
import { api } from '../api';

export default function AdminView({ user, onRefresh }) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Menu Editing State
  const [selectedMealId, setSelectedMealId] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editMenuItems, setEditMenuItems] = useState('');
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveNotification, setSaveNotification] = useState(null);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const data = await api.getDashboard();
      setDashboard(data);
      if (data.meal_slots && data.meal_slots.length > 0 && !selectedMealId) {
        const first = data.meal_slots[0];
        setSelectedMealId(first.meal_id);
        setEditPrice(first.price);
        setEditMenuItems(first.menu_items?.join(', ') || '');
      }
    } catch (err) {
      setError(err.message || 'Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleMealSelect = (mealId) => {
    setSelectedMealId(mealId);
    const m = dashboard?.meal_slots?.find((x) => x.meal_id === mealId);
    if (m) {
      setEditPrice(m.price);
      setEditMenuItems(m.menu_items?.join(', ') || '');
    }
  };

  const handleSaveMenu = async (e) => {
    e.preventDefault();
    if (!selectedMealId) return;

    setSaveLoading(true);
    setSaveNotification(null);

    try {
      const itemsArray = editMenuItems
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.updateMenu(selectedMealId, {
        price: Number(editPrice),
        menu_items: itemsArray
      });

      setSaveNotification({
        type: 'success',
        message: `Successfully updated ${selectedMealId} menu and price to ₹${editPrice}!`
      });
      fetchDashboard();
      if (onRefresh) onRefresh();
    } catch (err) {
      setSaveNotification({
        type: 'error',
        message: err.message || 'Failed to update menu'
      });
    } finally {
      setSaveLoading(false);
    }
  };

  if (loading && !dashboard) {
    return (
      <div className="p-12 text-center text-slate-400 text-sm">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <span>Loading Executive Mess Dashboard & AWS Comprehend Analytics...</span>
      </div>
    );
  }

  const sentiments = dashboard?.sentiment_breakdown || { POSITIVE: 0, NEGATIVE: 0, NEUTRAL: 0, MIXED: 0 };
  const totalSentimentCount = Object.values(sentiments).reduce((a, b) => a + b, 0) || 1;
  const positivePercent = Math.round(((sentiments.POSITIVE || 0) / totalSentimentCount) * 100);
  const negativePercent = Math.round(((sentiments.NEGATIVE || 0) / totalSentimentCount) * 100);
  const neutralPercent = Math.round(((sentiments.NEUTRAL || 0) / totalSentimentCount) * 100);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                Hall Mess Secretary Portal
              </span>
              <span className="text-xs text-slate-400">RP Hall Council Administration</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
              Food Wastage Analytics & Menu Controller
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Monitor dining participation, dynamic contractor headcounts, Comprehend sentiment, and authoritative pricing.
            </p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Wastage Reduction Metric */}
        <div className="glass-card p-4 rounded-2xl border-emerald-500/30 bg-emerald-500/5">
          <div className="flex items-center justify-between text-emerald-300 text-xs font-semibold mb-1">
            <span>Wastage Reduction</span>
            <Leaf className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400">
            {dashboard?.estimated_wastage_reduction_percent}%
          </div>
          <p className="text-[11px] text-emerald-400/80 mt-1">
            Cook headcount exact forecast
          </p>
        </div>

        {/* Avg Savings Per Student */}
        <div className="glass-card p-4 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
            <span>Avg Boarder Savings</span>
            <TrendingUp className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-extrabold text-indigo-300">
            ₹{Math.round(Number(dashboard?.average_savings_per_student_inr || 0)).toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            vs flat mandatory ₹18k fee
          </p>
        </div>

        {/* Total Boarders */}
        <div className="glass-card p-4 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
            <span>Registered Boarders</span>
            <Users className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">
            {dashboard?.total_enrolled_boarders || 0}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            RP Hall verified accounts
          </p>
        </div>

        {/* Total Meals Redeemed */}
        <div className="glass-card p-4 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
            <span>Meals Redeemed</span>
            <Utensils className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-amber-300">
            {dashboard?.total_meals_redeemed || 0}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Scanned by mess staff
          </p>
        </div>
      </div>

      {/* Main Grid: Sentiment & Wastage Breakdown (Left) + Menu Editor (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: AWS Comprehend Sentiment Analytics & Key Phrases */}
        <div className="glass-panel p-6 rounded-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Amazon Comprehend Sentiment Breakdown
                </h3>
                <p className="text-xs text-slate-400">
                  Real-time NLP sentiment analysis on post-meal diner comments
                </p>
              </div>
            </div>
          </div>

          {/* Sentiment Bars */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  Positive ({sentiments.POSITIVE || 0})
                </span>
                <span className="text-slate-300 font-mono">{positivePercent}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${positivePercent}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-blue-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                  Neutral ({sentiments.NEUTRAL || 0})
                </span>
                <span className="text-slate-300 font-mono">{neutralPercent}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all duration-500"
                  style={{ width: `${neutralPercent}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-red-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-400"></span>
                  Negative ({sentiments.NEGATIVE || 0})
                </span>
                <span className="text-slate-300 font-mono">{negativePercent}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-red-500 transition-all duration-500"
                  style={{ width: `${negativePercent}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Top Key Phrases Cloud */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Extracted Diner Feedback Topics (Top Phrases):
            </div>
            <div className="flex flex-wrap gap-2">
              {dashboard?.top_key_phrases?.length > 0 ? (
                dashboard.top_key_phrases.map((kp, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 flex items-center gap-1.5"
                  >
                    <Tag className="w-3 h-3 text-indigo-400" />
                    <span>{kp.phrase}</span>
                    <span className="text-[10px] text-slate-500 font-mono">({kp.count})</span>
                  </span>
                ))
              ) : (
                <div className="text-xs text-slate-500 italic">No feedback keywords yet.</div>
              )}
            </div>
          </div>

          {/* Recent Diner Reviews List */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Recent Diner Reviews:
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {dashboard?.recent_reviews?.map((r, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-200">{r.student_name}</span>
                    <span className="text-amber-400 font-bold">{r.rating}/5 ★</span>
                  </div>
                  <p className="text-slate-300 italic">"{r.comment}"</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>{r.meal_id}</span>
                    <span className="uppercase text-emerald-400 font-bold">{r.sentiment}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Menu & Price Editor */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                <Edit3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Menu & Price Controller
                </h3>
                <p className="text-xs text-slate-400">
                  Update meal recipes, items, and per-plate pricing
                </p>
              </div>
            </div>

            {saveNotification && (
              <div
                className={`mb-4 p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  saveNotification.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-red-500/10 border-red-500/30 text-red-300'
                }`}
              >
                {saveNotification.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{saveNotification.message}</span>
              </div>
            )}

            <form onSubmit={handleSaveMenu} className="space-y-4">
              {/* Select Slot */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Select Meal Slot to Edit
                </label>
                <select
                  value={selectedMealId}
                  onChange={(e) => handleMealSelect(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white outline-none focus:border-indigo-500 transition"
                >
                  {dashboard?.meal_slots?.map((m) => (
                    <option key={m.meal_id} value={m.meal_id}>
                      {m.date} • {m.slot} ({m.name}) — Current: ₹{m.price}
                    </option>
                  ))}
                </select>
              </div>

              {/* Price */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Meal Price (₹ INR)
                </label>
                <input
                  type="number"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  placeholder="Price in INR"
                  min="10"
                  max="500"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white outline-none focus:border-indigo-500 transition font-mono font-bold"
                />
              </div>

              {/* Menu Items */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Menu Items (Comma-separated)
                </label>
                <textarea
                  rows={4}
                  value={editMenuItems}
                  onChange={(e) => setEditMenuItems(e.target.value)}
                  placeholder="e.g. Steamed Basmati Rice, Dal Tadka, Paneer Butter Masala, Gulab Jamun"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white outline-none focus:border-indigo-500 transition"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Separate dishes with a comma. These appear directly on boarder passes and menus.
                </p>
              </div>

              <button
                type="submit"
                disabled={saveLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-lg shadow-purple-500/20 transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {saveLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Publish Updated Menu & Pricing</span>
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="mt-6 pt-3 border-t border-slate-800 text-[11px] text-slate-500">
            Changes take effect immediately across all boarder opt-in screens and scanner billings.
          </div>
        </div>
      </div>
    </div>
  );
}
