import React, { useMemo, useState } from 'react';
import {
  Medal,
  Award,
  ShieldCheck,
  Crown,
  Heart,
  Search,
  CheckCircle2,
  Lock,
  Share2,
  X,
  ChevronRight,
  Users,
} from 'lucide-react';
import { InfaqTransactionRecord } from '../types';
import {
  DONOR_MILESTONE_TIERS,
  DonorMilestoneProfile,
  DonorMilestoneTier,
  MilestoneTierId,
  computeDonorMilestones,
} from '../utils/donorMilestones';
import { sounds } from '../utils/soundEffects';

interface DonorMilestoneSystemProps {
  records: InfaqTransactionRecord[];
  onShowToast?: (message: string) => void;
  onOpenShareAchievement?: (donorKey?: string) => void;
}

const getTierIcon = (id: MilestoneTierId, className = 'w-5 h-5') => {
  switch (id) {
    case 'sahabat_masjid':
      return <Heart className={className} />;
    case 'muhibbin_infaq':
      return <Medal className={className} />;
    case 'pejuang_jariyah':
      return <ShieldCheck className={className} />;
    case 'wakif_utama':
      return <Crown className={className} />;
  }
};

const getTierAccentClasses = (
  scheme: DonorMilestoneTier['colorScheme'],
  active = false
) => {
  if (scheme === 'amber') {
    return active
      ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
      : 'border-slate-200 dark:border-white/[0.08] hover:border-amber-500/40';
  }
  if (scheme === 'indigo') {
    return active
      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
      : 'border-slate-200 dark:border-white/[0.08] hover:border-indigo-500/40';
  }
  if (scheme === 'teal') {
    return active
      ? 'border-teal-500 bg-teal-500/10 text-teal-700 dark:text-teal-300'
      : 'border-slate-200 dark:border-white/[0.08] hover:border-teal-500/40';
  }
  return active
    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : 'border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40';
};

const getIconSurfaceClasses = (scheme: DonorMilestoneTier['colorScheme']) => {
  switch (scheme) {
    case 'amber':
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25';
    case 'indigo':
      return 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/25';
    case 'teal':
      return 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/25';
    default:
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25';
  }
};

const getProgressBarColor = (scheme?: DonorMilestoneTier['colorScheme']) => {
  switch (scheme) {
    case 'amber':
      return 'bg-amber-500';
    case 'indigo':
      return 'bg-indigo-500';
    case 'teal':
      return 'bg-teal-500';
    default:
      return 'bg-emerald-500';
  }
};

export const DonorMilestoneSystem: React.FC<DonorMilestoneSystemProps> = ({
  records,
  onShowToast,
  onOpenShareAchievement,
}) => {
  const [selectedTierFilter, setSelectedTierFilter] = useState<'all' | MilestoneTierId>('all');
  const [recurringOnly, setRecurringOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDonorKey, setSelectedDonorKey] = useState<string | null>(null);

  const donorProfiles = useMemo(() => computeDonorMilestones(records), [records]);

  const tierCounts = useMemo(() => {
    const counts: Record<MilestoneTierId, number> = {
      sahabat_masjid: 0,
      muhibbin_infaq: 0,
      pejuang_jariyah: 0,
      wakif_utama: 0,
    };
    donorProfiles.forEach((p) => {
      p.unlockedBadges.forEach((b) => {
        counts[b.id] += 1;
      });
    });
    return counts;
  }, [donorProfiles]);

  const filteredDonors = useMemo(() => {
    return donorProfiles.filter((profile) => {
      if (recurringOnly && profile.txCount < 2) {
        return false;
      }
      if (
        selectedTierFilter !== 'all' &&
        !profile.unlockedBadges.some((b) => b.id === selectedTierFilter)
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          profile.donorName.toLowerCase().includes(q) ||
          profile.primaryMosque.toLowerCase().includes(q) ||
          (profile.highestBadge?.title.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [donorProfiles, recurringOnly, selectedTierFilter, searchQuery]);

  const activeModalDonor: DonorMilestoneProfile | null = useMemo(() => {
    if (!selectedDonorKey) return null;
    return donorProfiles.find((d) => d.key === selectedDonorKey) || null;
  }, [donorProfiles, selectedDonorKey]);

  const totalUnlockedBadgesCount = useMemo(
    () => donorProfiles.reduce((acc, d) => acc + d.unlockedBadges.length, 0),
    [donorProfiles]
  );

  const handleCopyAppreciation = (donor: DonorMilestoneProfile) => {
    sounds.playClick();
    const badgeName = donor.highestBadge?.title || 'Sahabat Masjid Pemula';
    const message =
      `*APRESIASI MILESTONE DONATUR SMART MASJIDPAY*\n` +
      `Assalamu'alaikum Wr. Wb. ${donor.donorName},\n\n` +
      `Alhamdulillah, atas keistiqamahan transaksi syariah Anda sebanyak ${donor.txCount}x (total kumulatif Rp ${donor.cumulativeDonation.toLocaleString('id-ID')}), Anda telah meraih Lencana Digital: *${badgeName}*.\n` +
      `Total Infaq Kas Masjid tersalurkan: Rp ${donor.totalInfaq.toLocaleString('id-ID')} (${donor.primaryMosque}).\n\n` +
      `Jazakumullah Khairan Katsiran. Semoga menjadi pemberat amal jariyah.`;
    navigator.clipboard.writeText(message);
    onShowToast?.(`Pesan apresiasi untuk ${donor.donorName} disalin ke clipboard.`);
  };

  return (
    <section
      id="donor-milestone-system"
      className="bg-white dark:bg-[#121215] rounded-2xl border border-slate-200 dark:border-white/[0.08] p-5 sm:p-6 space-y-5 transition-colors"
    >
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-white/[0.08]">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/25 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white tracking-tight">
              Donor Milestone — Sistem Lencana Digital Donatur
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span>{DONOR_MILESTONE_TIERS.length} tingkat ambang batas kumulatif</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{totalUnlockedBadgesCount} lencana terbit otomatis</span>
              <span aria-hidden="true">·</span>
              <span>Diperbarui real-time setiap transaksi</span>
            </div>
          </div>
        </div>

        {/* Right Header Controls: Share Achievement + Scope Filter */}
        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
          {onOpenShareAchievement && (
            <button
              id="milestone-share-achievement-btn"
              type="button"
              onClick={() => {
                sounds.playClick();
                onOpenShareAchievement(donorProfiles[0]?.key);
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all whitespace-nowrap shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Achievement</span>
            </button>
          )}

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setRecurringOnly(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                !recurringOnly
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Semua Donatur ({donorProfiles.length})
            </button>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setRecurringOnly(true);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                recurringOnly
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Donatur Rutin (&gt;1x)
            </button>
          </div>
        </div>
      </div>

      {/* 4 Milestone Badge Tier Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {DONOR_MILESTONE_TIERS.map((tier) => {
          const isSelected = selectedTierFilter === tier.id;
          const unlockedByCount = tierCounts[tier.id];
          return (
            <button
              key={tier.id}
              type="button"
              onClick={() => {
                sounds.playClick();
                setSelectedTierFilter((prev) => (prev === tier.id ? 'all' : tier.id));
              }}
              className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${getTierAccentClasses(
                tier.colorScheme,
                isSelected
              )} ${!isSelected ? 'bg-slate-50/60 dark:bg-white/[0.02]' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${getIconSurfaceClasses(
                    tier.colorScheme
                  )}`}
                >
                  {getTierIcon(tier.id, 'w-4 h-4')}
                </div>
                <span className="font-mono tabular-nums text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Tier {tier.level}
                </span>
              </div>

              <div className="space-y-1">
                <div className="font-bold text-sm text-slate-900 dark:text-white">
                  {tier.title}
                </div>
                <div className="font-mono tabular-nums text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                  &ge; Rp {tier.threshold.toLocaleString('id-ID')}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                  {tier.description}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between text-[11px]">
                <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                  {unlockedByCount} donatur meraih
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {isSelected ? 'Filter Aktif' : 'Filter'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Search Bar & Active Tier Reset */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama donatur, masjid, atau nama lencana..."
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {selectedTierFilter !== 'all' && (
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setSelectedTierFilter('all');
            }}
            className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline self-start sm:self-auto"
          >
            Tampilkan Semua Tier Lencana
          </button>
        )}
      </div>

      {/* Donor Milestone Progress List */}
      {filteredDonors.length === 0 ? (
        <div className="py-10 text-center space-y-2 text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-white/[0.08] rounded-xl">
          <Users className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Tidak ada donatur yang sesuai dengan filter milestone ini
          </p>
          <p className="text-xs">
            Ubah filter tier atau lakukan transaksi baru untuk membuka pencapaian lencana.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-white/[0.06]">
          {filteredDonors.map((donor) => {
            const badge = donor.highestBadge;
            return (
              <li
                key={donor.key}
                className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-white/[0.02] -mx-2 px-2 rounded-xl transition-colors"
              >
                {/* Donor Identity & Earned Crest */}
                <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                      badge
                        ? getIconSurfaceClasses(badge.colorScheme)
                        : 'bg-slate-100 dark:bg-white/[0.04] text-slate-400 border-slate-200 dark:border-white/[0.08]'
                    }`}
                  >
                    {badge ? (
                      getTierIcon(badge.id, 'w-5 h-5')
                    ) : (
                      <Heart className="w-4 h-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {donor.donorName}
                      </span>
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {badge ? badge.title : 'Donatur Pemula'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums">{donor.txCount}x transaksi</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-[200px]">{donor.primaryMosque}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {donor.unlockedBadges.length}/{DONOR_MILESTONE_TIERS.length} lencana
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress Toward Next Milestone */}
                <div className="md:w-64 space-y-1.5 shrink-0">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">
                      {donor.nextBadge
                        ? `Menuju ${donor.nextBadge.title}`
                        : 'Seluruh Lencana Terbuka'}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-slate-700 dark:text-slate-200">
                      {donor.progressToNextPct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-white/[0.07] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${getProgressBarColor(
                        donor.nextBadge?.colorScheme || badge?.colorScheme
                      )}`}
                      style={{ width: `${Math.max(6, donor.progressToNextPct)}%` }}
                    />
                  </div>
                  <div className="text-[10px] font-mono tabular-nums text-slate-400">
                    {donor.nextBadge
                      ? `Kurang Rp ${donor.amountToNext.toLocaleString('id-ID')} lagi`
                      : 'Peringkat puncak Wakif Utama tercapai'}
                  </div>
                </div>

                {/* Cumulative Value & Detail / Share Actions */}
                <div className="flex items-center justify-between md:justify-end gap-2.5 shrink-0">
                  <div className="text-left md:text-right mr-1">
                    <span className="text-[11px] text-slate-400 block">Donasi Kumulatif</span>
                    <span className="font-mono tabular-nums text-sm font-extrabold text-slate-900 dark:text-white">
                      Rp {donor.cumulativeDonation.toLocaleString('id-ID')}
                    </span>
                  </div>

                  {onOpenShareAchievement && (
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        onOpenShareAchievement(donor.key);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                      title={`Bagikan kartu pencapaian ${donor.donorName}`}
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Share</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setSelectedDonorKey(donor.key);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-emerald-500/15 hover:text-emerald-700 dark:hover:text-emerald-300 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-white/[0.08] flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <span>Lencana</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Digital Milestone Detail Modal */}
      {activeModalDonor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
          <div className="bg-white dark:bg-[#121215] w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-white/[0.08] overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between bg-slate-50 dark:bg-[#16161A]">
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                    activeModalDonor.highestBadge
                      ? getIconSurfaceClasses(activeModalDonor.highestBadge.colorScheme)
                      : 'bg-slate-200/70 dark:bg-white/10 text-slate-500 border-slate-300 dark:border-white/15'
                  }`}
                >
                  {activeModalDonor.highestBadge ? (
                    getTierIcon(activeModalDonor.highestBadge.id, 'w-5 h-5')
                  ) : (
                    <Award className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    {activeModalDonor.donorName}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {activeModalDonor.highestBadge
                      ? `${activeModalDonor.highestBadge.title} · ${activeModalDonor.highestBadge.arabicHonorific}`
                      : 'Calon Penerima Lencana Sahabat Masjid'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDonorKey(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/[0.06]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
              {/* Cumulative Stats Strip */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08]">
                  <span className="text-[10px] text-slate-400 block">Total Kumulatif</span>
                  <span className="font-mono tabular-nums font-extrabold text-sm text-slate-900 dark:text-white">
                    Rp {activeModalDonor.cumulativeDonation.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08]">
                  <span className="text-[10px] text-slate-400 block">Infaq Masjid</span>
                  <span className="font-mono tabular-nums font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                    Rp {activeModalDonor.totalInfaq.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08]">
                  <span className="text-[10px] text-slate-400 block">Transaksi</span>
                  <span className="font-mono tabular-nums font-extrabold text-sm text-slate-900 dark:text-white">
                    {activeModalDonor.txCount}x
                  </span>
                </div>
              </div>

              {/* All 4 Milestone Badges Checklist */}
              <div className="space-y-2">
                <h5 className="font-bold text-slate-800 dark:text-slate-200">
                  Koleksi Lencana Digital ({activeModalDonor.unlockedBadges.length}/
                  {DONOR_MILESTONE_TIERS.length})
                </h5>
                <ul className="divide-y divide-slate-100 dark:divide-white/[0.06] border border-slate-200 dark:border-white/[0.08] rounded-xl px-4">
                  {DONOR_MILESTONE_TIERS.map((tier) => {
                    const isUnlocked =
                      activeModalDonor.cumulativeDonation >= tier.threshold;
                    return (
                      <li
                        key={tier.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                              isUnlocked
                                ? getIconSurfaceClasses(tier.colorScheme)
                                : 'bg-slate-100 dark:bg-white/[0.03] text-slate-400 border-slate-200 dark:border-white/[0.08]'
                            }`}
                          >
                            {isUnlocked ? (
                              getTierIcon(tier.id, 'w-4 h-4')
                            ) : (
                              <Lock className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <span>{tier.title}</span>
                              {isUnlocked && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Ambang: Rp {tier.threshold.toLocaleString('id-ID')}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0 font-mono tabular-nums text-[11px] font-bold">
                          {isUnlocked ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              Terbuka
                            </span>
                          ) : (
                            <span className="text-slate-400">
                              -Rp {(tier.threshold - activeModalDonor.cumulativeDonation).toLocaleString('id-ID')}
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {onOpenShareAchievement && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      const key = activeModalDonor.key;
                      setSelectedDonorKey(null);
                      onOpenShareAchievement(key);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share Achievement</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleCopyAppreciation(activeModalDonor)}
                  className="px-3.5 py-2 rounded-xl bg-slate-200/70 dark:bg-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <span>Salin Apresiasi DKM</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDonorKey(null)}
                className="px-4 py-2 rounded-xl bg-slate-200/70 dark:bg-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
