import React, { useMemo, useState } from 'react';
import { Award, ArrowUpRight, Users } from 'lucide-react';
import { InfaqTransactionRecord } from '../types';
import { computeDonorMilestones, DonorMilestoneProfile } from '../utils/donorMilestones';
import { sounds } from '../utils/soundEffects';

interface InfaqTopDonorsLeaderboardProps {
  records: InfaqTransactionRecord[];
  onViewFullHistory?: () => void;
}

export const InfaqTopDonorsLeaderboard: React.FC<InfaqTopDonorsLeaderboardProps> = ({
  records,
  onViewFullHistory,
}) => {
  const [sortBy, setSortBy] = useState<'recurring' | 'volume'>('recurring');

  const { topDonors, totalUniqueDonors, totalRecurringDonors } = useMemo(() => {
    const allAggregates: DonorMilestoneProfile[] = computeDonorMilestones(records);
    const recurringCount = allAggregates.filter((d) => d.txCount > 1).length;

    const sorted = [...allAggregates].sort((a, b) => {
      if (sortBy === 'recurring') {
        if (b.txCount !== a.txCount) return b.txCount - a.txCount;
        if (b.totalInfaq !== a.totalInfaq) return b.totalInfaq - a.totalInfaq;
        return b.totalVolume - a.totalVolume;
      }
      if (b.totalVolume !== a.totalVolume) return b.totalVolume - a.totalVolume;
      return b.txCount - a.txCount;
    });

    return {
      topDonors: sorted.slice(0, 5),
      totalUniqueDonors: allAggregates.length,
      totalRecurringDonors: recurringCount,
    };
  }, [records, sortBy]);

  const maxMetricValue = useMemo(() => {
    if (topDonors.length === 0) return 1;
    return sortBy === 'recurring'
      ? Math.max(...topDonors.map((d) => d.txCount), 1)
      : Math.max(...topDonors.map((d) => d.totalVolume), 1);
  }, [topDonors, sortBy]);

  return (
    <section
      id="infaq-top-donors-leaderboard"
      className="bg-white dark:bg-[#121215] rounded-2xl border border-slate-200 dark:border-white/[0.08] p-5 sm:p-6 transition-colors"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-white/[0.08]">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white tracking-tight">
              Infaq Top Donors — 5 Donatur Rutin Teratas
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span>{totalUniqueDonors} donatur tercatat</span>
              <span aria-hidden="true">·</span>
              <span>{totalRecurringDonors} donatur rutin (&gt;1x transaksi)</span>
              <span aria-hidden="true">·</span>
              <span>{records.length} total mutasi</span>
            </div>
          </div>
        </div>

        {/* Sort Segmented Control */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setSortBy('recurring');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              sortBy === 'recurring'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Frekuensi Rutin
          </button>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setSortBy('volume');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              sortBy === 'volume'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Total Nominal
          </button>
        </div>
      </div>

      {/* Leaderboard List */}
      {topDonors.length === 0 ? (
        <div className="py-10 text-center space-y-2 text-slate-500 dark:text-slate-400">
          <Users className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Belum ada riwayat transaksi donatur
          </p>
          <p className="text-xs">
            Lakukan transaksi di Smart MasjidPay untuk mulai mencatat peringkat donatur rutin.
          </p>
        </div>
      ) : (
        <ol className="divide-y divide-slate-100 dark:divide-white/[0.06]">
          {topDonors.map((donor, idx) => {
            const rank = idx + 1;
            const currentVal = sortBy === 'recurring' ? donor.txCount : donor.totalVolume;
            const progressPct = Math.max(8, Math.round((currentVal / maxMetricValue) * 100));

            const rankColorClass =
              rank === 1
                ? 'text-amber-600 dark:text-amber-400'
                : rank === 2
                  ? 'text-slate-600 dark:text-slate-300'
                  : rank === 3
                    ? 'text-amber-700 dark:text-amber-500'
                    : 'text-slate-400 dark:text-slate-500';

            return (
              <li
                key={donor.key}
                className="py-3.5 first:pt-4 last:pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-white/[0.02] -mx-2 px-2 rounded-xl transition-colors"
              >
                {/* Left: Rank + Donor Details */}
                <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                  <span
                    className={`w-7 font-mono tabular-nums text-sm font-extrabold shrink-0 ${rankColorClass}`}
                  >
                    {String(rank).padStart(2, '0')}
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {donor.donorName}
                      </span>
                      {donor.highestBadge && (
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                          · {donor.highestBadge.title}
                        </span>
                      )}
                      <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0 hidden sm:inline">
                        {donor.maskedPhone}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate max-w-[230px]">{donor.primaryMosque}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Terakhir {donor.lastDate}</span>
                    </div>

                    {/* Relative contribution bar */}
                    <div className="w-full max-w-xs h-1 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden pt-0">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          rank === 1 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Right: Recurring Count, Total Infaq & Total Volume */}
                <div className="flex items-center justify-between sm:justify-end gap-5 sm:gap-7 pl-10 sm:pl-0 shrink-0">
                  <div className="text-left sm:text-right">
                    <span className="text-[11px] text-slate-400 block">Frekuensi</span>
                    <span className="font-mono tabular-nums text-sm font-extrabold text-slate-900 dark:text-white">
                      {donor.txCount}x Transaksi
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 block">Infaq Masjid</span>
                    <span className="font-mono tabular-nums text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                      Rp {donor.totalInfaq.toLocaleString('id-ID')}
                    </span>
                  </div>

                  <div className="text-right hidden md:block min-w-[110px]">
                    <span className="text-[11px] text-slate-400 block">Volume Pokok</span>
                    <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Rp {donor.totalVolume.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {/* Footer */}
      {onViewFullHistory && (
        <div className="pt-4 mt-2 border-t border-slate-100 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Peringkat dihitung otomatis dari riwayat transaksi terproses dan mutasi baru.
          </span>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onViewFullHistory();
            }}
            className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Lihat Buku Kas Lengkap</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </section>
  );
};
