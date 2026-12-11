import React, { useState, useEffect } from 'react';
import {
  Target,
  Edit3,
  Check,
  X,
  TrendingUp,
  CheckCircle2,
  Sparkles,
  Calendar,
  Coins
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

interface MonthlyGoalTrackerProps {
  collectedAmount: number;
  transactionCount: number;
  avgInfaqPerTx?: number;
  onShowToast?: (message: string) => void;
}

const STORAGE_KEY = 'smart_masjidpay_monthly_goal_idr';
const DEFAULT_MONTHLY_GOAL = 50000;
const PRESET_GOALS = [25000, 50000, 100000, 250000, 1000000];

export const MonthlyGoalTracker: React.FC<MonthlyGoalTrackerProps> = ({
  collectedAmount,
  transactionCount,
  avgInfaqPerTx = 1500,
  onShowToast,
}) => {
  const [monthlyGoal, setMonthlyGoal] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
    } catch {
      // Ignore storage access errors
    }
    return DEFAULT_MONTHLY_GOAL;
  });

  const [isEditing, setIsEditing] = useState(false);
  const [draftGoalInput, setDraftGoalInput] = useState<string>(monthlyGoal.toString());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, monthlyGoal.toString());
    } catch {
      // Ignore storage errors
    }
  }, [monthlyGoal]);

  // Calculate progress metrics
  const rawProgress = monthlyGoal > 0 ? (collectedAmount / monthlyGoal) * 100 : 0;
  const clampedProgress = Math.min(100, Math.max(0, rawProgress));
  const isGoalAchieved = collectedAmount >= monthlyGoal;
  const remainingAmount = Math.max(0, monthlyGoal - collectedAmount);
  const surplusAmount = Math.max(0, collectedAmount - monthlyGoal);

  // Remaining estimations
  const effectiveAvg = avgInfaqPerTx > 0 ? avgInfaqPerTx : 1500;
  const estimatedRemainingTx = remainingAmount > 0 ? Math.ceil(remainingAmount / effectiveAvg) : 0;

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemainingInMonth = Math.max(1, daysInMonth - now.getDate() + 1);
  const requiredDailyPace = remainingAmount > 0 ? Math.ceil(remainingAmount / daysRemainingInMonth) : 0;
  const currentMonthLabel = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  // SVG Progress Ring geometry
  const size = 124;
  const strokeWidth = 10;
  const center = size / 2;
  const radius = center - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clampedProgress / 100) * circumference;

  const handleOpenEdit = () => {
    sounds.playClick();
    setDraftGoalInput(monthlyGoal.toString());
    setIsEditing(true);
  };

  const handleSaveGoal = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseInt(draftGoalInput.replace(/\D/g, ''), 10);
    if (isNaN(parsed) || parsed < 1000) {
      onShowToast?.('Masukkan target Infaq bulanan minimal Rp 1.000.');
      return;
    }
    sounds.playSuccess();
    setMonthlyGoal(parsed);
    setIsEditing(false);
    onShowToast?.(`Target Monthly Goal Infaq diperbarui menjadi Rp ${parsed.toLocaleString('id-ID')}.`);
  };

  const handleCancelEdit = () => {
    sounds.playClick();
    setDraftGoalInput(monthlyGoal.toString());
    setIsEditing(false);
  };

  return (
    <div
      id="smart-masjidpay-monthly-goal"
      className="bg-white dark:bg-[#121215] rounded-2xl border border-slate-200 dark:border-white/[0.08] p-5 shadow-sm transition-all"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left Section: SVG Progress Ring + Header & Status */}
        <div className="flex flex-col sm:flex-row items-center gap-5">
          {/* Progress Ring */}
          <div className="relative shrink-0 flex items-center justify-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90 transform">
              <defs>
                <linearGradient id="monthlyGoalEmeraldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={isGoalAchieved ? '#f59e0b' : '#10b981'} />
                  <stop offset="100%" stopColor={isGoalAchieved ? '#10b981' : '#14b8a6'} />
                </linearGradient>
              </defs>
              {/* Background Track */}
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth={strokeWidth}
                className="text-slate-100 dark:text-white/[0.07]"
              />
              {/* Animated Progress Arc */}
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="url(#monthlyGoalEmeraldGrad)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>

            {/* Center Percentage & Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                className={`text-xl font-black font-mono leading-none ${
                  isGoalAchieved
                    ? 'text-amber-500 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {rawProgress >= 100 ? '100%' : `${rawProgress.toFixed(1)}%`}
              </span>
              <span className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
                {isGoalAchieved ? 'Tercapai' : 'Progres'}
              </span>
            </div>
          </div>

          {/* Goal Summary Title & Edit Controls */}
          <div className="space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                <Target className="w-3 h-3" />
                <span>Monthly Goal</span>
              </span>
              <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>{currentMonthLabel}</span>
              </span>
            </div>

            <div className="space-y-0.5">
              <div className="flex flex-wrap items-baseline justify-center sm:justify-start gap-2">
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  Target Pengumpulan Infaq:
                </h3>
                <span className="text-lg sm:text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                  Rp {monthlyGoal.toLocaleString('id-ID')}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Terkumpul <strong className="text-slate-800 dark:text-slate-200 font-mono">Rp {collectedAmount.toLocaleString('id-ID')}</strong> dari <strong className="text-slate-800 dark:text-slate-200">{transactionCount}</strong> transaksi infaq terverifikasi.
              </p>
            </div>

            {!isEditing ? (
              <div className="pt-0.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  id="edit-monthly-goal-btn"
                  type="button"
                  onClick={handleOpenEdit}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-emerald-500/15 hover:text-emerald-700 dark:hover:text-emerald-300 text-slate-700 dark:text-slate-200 text-xs font-bold border border-slate-200 dark:border-white/[0.08] transition-all"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Atur Target Admin</span>
                </button>
                {isGoalAchieved && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25 text-[11px] font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Target Tercapai (+Rp {surplusAmount.toLocaleString('id-ID')})</span>
                  </span>
                )}
              </div>
            ) : (
              <form onSubmit={handleSaveGoal} className="pt-1 space-y-2 max-w-md">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[150px]">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      Rp
                    </span>
                    <input
                      id="monthly-goal-input"
                      type="number"
                      min={1000}
                      step={1000}
                      value={draftGoalInput}
                      onChange={(e) => setDraftGoalInput(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-emerald-500/50 bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white font-mono text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                      placeholder="Target Rp..."
                    />
                  </div>
                  <button
                    id="save-monthly-goal-btn"
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-all"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Simpan</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center gap-1 transition-all"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Batal</span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-slate-400 mr-1">Preset:</span>
                  {PRESET_GOALS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setDraftGoalInput(preset.toString());
                      }}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border transition-colors ${
                        draftGoalInput === preset.toString()
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40'
                      }`}
                    >
                      {preset >= 1000000 ? `${preset / 1000000} Jt` : `${preset / 1000} Rb`}
                    </button>
                  ))}
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right Section: Remaining Amount & Pace Estimation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:min-w-[440px]">
          {/* Card 1: Remaining Amount */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              {isGoalAchieved ? 'Surplus Target' : 'Estimasi Sisa Target'}
            </span>
            <div
              className={`text-base font-black font-mono ${
                isGoalAchieved
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {isGoalAchieved
                ? `+Rp ${surplusAmount.toLocaleString('id-ID')}`
                : `Rp ${remainingAmount.toLocaleString('id-ID')}`}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              {isGoalAchieved ? (
                <>
                  <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                  <span>Target bulanan terlampaui</span>
                </>
              ) : (
                <span>
                  {(100 - clampedProgress).toFixed(1)}% lagi menuju target
                </span>
              )}
            </div>
          </div>

          {/* Card 2: Estimated Remaining Transactions */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Coins className="w-3 h-3 text-emerald-500" />
              <span>Estimasi Transaksi</span>
            </span>
            <div className="text-base font-black font-mono text-slate-900 dark:text-white">
              {isGoalAchieved ? '0 Tx' : `~${estimatedRemainingTx.toLocaleString('id-ID')} Tx`}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">
              {isGoalAchieved
                ? 'Target transaksi terpenuhi'
                : `Asumsi Rp ${effectiveAvg.toLocaleString('id-ID')}/transaksi`}
            </div>
          </div>

          {/* Card 3: Daily Pace Estimation */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-teal-500" />
              <span>Kebutuhan Harian</span>
            </span>
            <div className="text-base font-black font-mono text-slate-900 dark:text-white">
              {isGoalAchieved ? 'Tercapai' : `Rp ${requiredDailyPace.toLocaleString('id-ID')}`}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">
              {isGoalAchieved
                ? `${daysRemainingInMonth} hari tersisa bulan ini`
                : `Per hari (${daysRemainingInMonth} hari tersisa)`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
