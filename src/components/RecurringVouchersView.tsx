import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Play,
  Pause,
  Trash2,
  Plus,
  Coins,
  Users,
  Building2,
  Repeat,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  ShieldCheck,
  Lock,
  RefreshCw,
  X,
  FileCheck2,
} from 'lucide-react';
import { RecurringVoucherSchedule } from '../types';
import {
  inferProgramType,
  verifyRecurringScheduleDsnMuiSync,
} from '../utils/dsnMuiVerifier';
import { sounds } from '../utils/soundEffects';

interface RecurringVouchersViewProps {
  schedules: RecurringVoucherSchedule[];
  onOpenScheduleModal: () => void;
  onToggleScheduleStatus: (id: string) => void;
  onExecuteScheduleNow: (schedule: RecurringVoucherSchedule) => void;
  onVerifyScheduleDsnMui?: (schedule: RecurringVoucherSchedule) => Promise<RecurringVoucherSchedule>;
  onDeleteSchedule: (id: string) => void;
}

type ScheduleFilter = 'ALL' | 'ZAKAT' | 'INFAQ' | 'MONTHLY';

export const RecurringVouchersView: React.FC<RecurringVouchersViewProps> = ({
  schedules,
  onOpenScheduleModal,
  onToggleScheduleStatus,
  onExecuteScheduleNow,
  onVerifyScheduleDsnMui,
  onDeleteSchedule,
}) => {
  const [filterMode, setFilterMode] = useState<ScheduleFilter>('ALL');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [isBatchVerifying, setIsBatchVerifying] = useState<boolean>(false);
  const [inspectedSchedule, setInspectedSchedule] = useState<RecurringVoucherSchedule | null>(null);

  const activeCount = schedules.filter((s) => s.status === 'ACTIVE').length;
  const monthlyActiveCount = schedules.filter(
    (s) => s.status === 'ACTIVE' && s.frequency === 'MONTHLY'
  ).length;
  const totalBeneficiaries = schedules.reduce(
    (acc, s) => acc + (s.status === 'ACTIVE' ? s.recipientCount : 0),
    0
  );
  const monthlyCommitment = schedules
    .filter((s) => s.status === 'ACTIVE' && s.frequency === 'MONTHLY')
    .reduce((acc, s) => acc + s.amountPerVoucher * s.recipientCount, 0);
  const verifiedCount = schedules.filter((s) => Boolean(s.dsnMuiVerified)).length;

  const filteredSchedules = useMemo(() => {
    return schedules.filter((s) => {
      const pType = inferProgramType(s);
      if (filterMode === 'ZAKAT') return pType === 'ZAKAT';
      if (filterMode === 'INFAQ') return pType === 'INFAQ';
      if (filterMode === 'MONTHLY') return s.frequency === 'MONTHLY';
      return true;
    });
  }, [schedules, filterMode]);

  const getFrequencyLabel = (schedule: RecurringVoucherSchedule) => {
    switch (schedule.frequency) {
      case 'MONTHLY':
        return schedule.dayOfMonth
          ? `Bulanan • Tgl ${String(schedule.dayOfMonth).padStart(2, '0')}`
          : 'Bulanan Otomatis';
      case 'WEEKLY':
        return 'Mingguan • Jumat';
      case 'QUARTERLY':
        return 'Triwulanan';
      case 'ANNUAL':
        return 'Tahunan';
      default:
        return schedule.frequency;
    }
  };

  const getAsnafLabel = (asnaf: RecurringVoucherSchedule['asnafCategory']) => {
    switch (asnaf) {
      case 'FAKIR_MISKIN':
        return 'Fakir & Miskin';
      case 'FISABILILLAH':
        return 'Fisabilillah';
      case 'GHARIMIN':
        return 'Gharimin';
      case 'IBNU_SABIL':
        return 'Ibnu Sabil';
      case 'MUALAF':
        return 'Mualaf';
      case 'RIQAB':
        return 'Riqab';
      case 'AMIL':
        return 'Amil Zakat';
      default:
        return asnaf;
    }
  };

  const handleVerifySingle = async (schedule: RecurringVoucherSchedule) => {
    if (!onVerifyScheduleDsnMui) {
      setInspectedSchedule(schedule);
      return;
    }
    setVerifyingId(schedule.id);
    try {
      const updated = await onVerifyScheduleDsnMui(schedule);
      setInspectedSchedule(updated);
    } finally {
      setVerifyingId(null);
    }
  };

  const handleVerifyAll = async () => {
    if (!onVerifyScheduleDsnMui || schedules.length === 0) return;
    sounds.playClick();
    setIsBatchVerifying(true);
    try {
      for (const s of schedules) {
        await onVerifyScheduleDsnMui(s);
      }
    } finally {
      setIsBatchVerifying(false);
    }
  };

  const inspectedAudit = useMemo(() => {
    if (!inspectedSchedule) return null;
    const programType = inferProgramType(inspectedSchedule);
    return verifyRecurringScheduleDsnMuiSync({
      programTitle: inspectedSchedule.programTitle,
      programType,
      category: inspectedSchedule.category,
      shariaContract: inspectedSchedule.shariaContract,
      asnafCategory: inspectedSchedule.asnafCategory,
      amountPerVoucher: inspectedSchedule.amountPerVoucher,
      recipientCount: inspectedSchedule.recipientCount,
      fundingSourceBank: inspectedSchedule.fundingSourceBank,
      frequency: inspectedSchedule.frequency,
    });
  }, [inspectedSchedule]);

  return (
    <div className="space-y-5 animate-fade-in" id="recurring-vouchers-manager">

      {/* Overview Stat Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Jadwal Bulanan Aktif
          </span>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums flex items-center gap-2">
            <Repeat className="w-5 h-5 text-emerald-500 shrink-0" />
            <span>{monthlyActiveCount} / {activeCount} Aktif</span>
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            Penerbitan Zakat &amp; Infaq Otomatis
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Komitmen Bulanan
          </span>
          <div className="text-lg font-extrabold text-slate-900 dark:text-white font-mono tabular-nums flex items-center gap-1.5 truncate">
            <Coins className="w-5 h-5 text-amber-500 shrink-0" />
            <span>Rp {monthlyCommitment.toLocaleString('id-ID')}</span>
          </div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
            Alokasi Otomatis per Bulan
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Target Mustahiq Terlayani
          </span>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-500 shrink-0" />
            <span>{totalBeneficiaries} Jiwa</span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            Penerima Voucher Terjadwal
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Verifikasi Akad DSN-MUI
          </span>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums flex items-center gap-1.5">
            <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
            <span>{verifiedCount} / {schedules.length} Sah</span>
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            Fatwa DSN No. 116, 113 &amp; 86
          </span>
        </div>
      </div>

      {/* Toolbar, Filter Chips & Action Header */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Penjadwalan Otomatis Voucher Zakat &amp; Infaq Bulanan</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Atur siklus penerbitan voucher digital bulanan dengan validasi akad DSN-MUI dan segel audit SHA-256
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08]">
            {(
              [
                { key: 'ALL', label: 'Semua' },
                { key: 'MONTHLY', label: 'Bulanan' },
                { key: 'ZAKAT', label: 'Zakat' },
                { key: 'INFAQ', label: 'Infaq' },
              ] as { key: ScheduleFilter; label: string }[]
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setFilterMode(item.key);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  filterMode === item.key
                    ? 'bg-white dark:bg-[#222228] text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {onVerifyScheduleDsnMui && (
            <button
              id="verify-all-dsn-mui-btn"
              type="button"
              disabled={isBatchVerifying || schedules.length === 0}
              onClick={() => void handleVerifyAll()}
              className="px-3.5 py-2 bg-slate-100 dark:bg-[#16161A] hover:bg-slate-200 dark:hover:bg-[#222228] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/[0.08] rounded-xl font-semibold text-xs transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <ShieldCheck className={`w-4 h-4 text-emerald-500 ${isBatchVerifying ? 'animate-spin' : ''}`} />
              <span>Verifikasi Semua DSN-MUI</span>
            </button>
          )}

          <button
            id="create-new-schedule-btn"
            type="button"
            onClick={() => {
              sounds.playClick();
              onOpenScheduleModal();
            }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs shadow-sm transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Jadwalkan Zakat / Infaq</span>
          </button>
        </div>
      </div>

      {/* List of Schedules */}
      {filteredSchedules.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-white dark:bg-[#121215] border border-dashed border-slate-300 dark:border-white/[0.1] space-y-3">
          <CalendarClock className="w-12 h-12 text-slate-400 mx-auto" />
          <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">
            Tidak Ada Jadwal pada Filter Terpilih
          </h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Tambahkan jadwal penerbitan voucher zakat atau infaq bulanan dengan akad DSN-MUI.
          </p>
          <button
            type="button"
            onClick={onOpenScheduleModal}
            className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl"
          >
            Buat Jadwal Bulanan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSchedules.map((schedule) => {
            const isActive = schedule.status === 'ACTIVE';
            const totalBudgetPerCycle = schedule.amountPerVoucher * schedule.recipientCount;
            const programType = inferProgramType(schedule);
            const isDsnVerified = Boolean(schedule.dsnMuiVerified);
            const isVerifyingThis = verifyingId === schedule.id;

            return (
              <div
                key={schedule.id}
                className={`p-5 rounded-xl border transition-colors flex flex-col justify-between space-y-4 ${
                  isActive
                    ? 'bg-white dark:bg-[#121215] border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40'
                    : 'bg-slate-50/70 dark:bg-[#16161A]/60 border-slate-200/60 dark:border-white/[0.04] opacity-80'
                }`}
              >
                {/* Card Top: Type + Frequency + Status */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 font-mono font-bold">
                      <span
                        className={`px-2 py-0.5 rounded-md border ${
                          programType === 'ZAKAT'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                            : 'bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20'
                        }`}
                      >
                        {programType}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 font-semibold">
                        {getFrequencyLabel(schedule)}
                      </span>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${
                        isActive
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                          : 'bg-slate-200 dark:bg-white/[0.08] text-slate-600 dark:text-slate-400 border-transparent'
                      }`}
                    >
                      {isActive ? 'AKTIF' : 'DIJEDA'}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-snug line-clamp-2">
                      {schedule.programTitle}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                      {schedule.description}
                    </p>
                  </div>
                </div>

                {/* Key Metrics Breakdown */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200/80 dark:border-white/[0.06] space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400 text-[11px]">Nominal per Voucher</span>
                    <span className="font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                      Rp {schedule.amountPerVoucher.toLocaleString('id-ID')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400 text-[11px]">Penerima per Siklus</span>
                    <span className="font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                      {schedule.recipientCount} Mustahiq
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-200 dark:border-white/[0.06]">
                    <span className="text-slate-500 dark:text-slate-400 text-[11px]">Anggaran per Siklus</span>
                    <span className="font-extrabold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                      Rp {totalBudgetPerCycle.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>

                {/* DSN-MUI Contract Verification Box */}
                <div
                  className={`p-3 rounded-xl border text-[11px] space-y-1.5 ${
                    isDsnVerified
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-500/25'
                      : 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
                      {isDsnVerified ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      )}
                      <span>Akad: {schedule.shariaContract}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setInspectedSchedule(schedule);
                      }}
                      className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      Detail Audit DSN-MUI
                    </button>
                  </div>

                  <div className="text-[10px] font-mono text-slate-600 dark:text-slate-400 truncate">
                    {schedule.dsnMuiFatwaRef || 'Menunggu verifikasi fatwa DSN-MUI'}
                  </div>

                  <div className="flex items-center justify-between pt-1 text-[10px] font-mono">
                    <span
                      className={
                        isDsnVerified
                          ? 'text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1'
                          : 'text-amber-700 dark:text-amber-400 font-bold'
                      }
                    >
                      {isDsnVerified ? (
                        <>
                          <Lock className="w-3 h-3" />
                          <span>Terverifikasi DSN-MUI</span>
                        </>
                      ) : (
                        <span>Perlu Verifikasi Akad</span>
                      )}
                    </span>

                    <button
                      type="button"
                      disabled={isVerifyingThis}
                      onClick={() => void handleVerifySingle(schedule)}
                      className="px-2 py-0.5 rounded bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 hover:border-emerald-500/50 transition-colors flex items-center gap-1 whitespace-nowrap"
                    >
                      <RefreshCw className={`w-2.5 h-2.5 ${isVerifyingThis ? 'animate-spin' : ''}`} />
                      <span>{isDsnVerified ? 'Audit Ulang' : 'Verifikasi'}</span>
                    </button>
                  </div>
                </div>

                {/* Asnaf, Bank, & Next Execution Info */}
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span>Golongan Asnaf</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {getAsnafLabel(schedule.asnafCategory)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-slate-400" />
                      <span>Rekening Escrow</span>
                    </span>
                    <span
                      className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[160px]"
                      title={schedule.fundingSourceBank}
                    >
                      {schedule.fundingSourceBank}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-emerald-500" />
                      <span>Jadwal Terbit Berikutnya</span>
                    </span>
                    <span className="font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                      {schedule.nextExecutionDate}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400 pt-1">
                    <span>Siklus: {schedule.cyclesCompleted}x</span>
                    <span>Realisasi: Rp {schedule.totalDisbursed.toLocaleString('id-ID')}</span>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    title="Terbitkan Voucher Siklus Ini Sekarang"
                    onClick={() => onExecuteScheduleNow(schedule)}
                    className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Terbitkan Siklus</span>
                  </button>

                  <button
                    type="button"
                    title={isActive ? 'Jeda Jadwal Otomatis' : 'Lanjutkan Jadwal Otomatis'}
                    onClick={() => onToggleScheduleStatus(schedule.id)}
                    className={`p-2 rounded-xl border text-xs font-semibold transition-colors flex items-center justify-center ${
                      isActive
                        ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-500/20'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-500/20'
                    }`}
                  >
                    {isActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    title="Hapus Jadwal Penyaluran"
                    onClick={() => onDeleteSchedule(schedule.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl border border-transparent hover:border-rose-200 dark:hover:border-rose-800/30 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DSN-MUI Contract Verification Inspector Modal */}
      {inspectedSchedule && inspectedAudit && (
        <div
          id="dsn-mui-contract-inspector-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
        >
          <div className="bg-white dark:bg-[#121215] w-full max-w-lg rounded-2xl border border-slate-200 dark:border-white/[0.08] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileCheck2 className="w-5 h-5 text-emerald-500" />
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Audit Verifikasi Akad DSN-MUI
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                    {inspectedSchedule.programTitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedSchedule(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.06] space-y-1 text-xs">
                <div className="font-bold text-slate-900 dark:text-white">
                  {inspectedAudit.fatwaRef}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {inspectedAudit.fatwaTitle}
                </div>
                {inspectedSchedule.dsnMuiSealHash && (
                  <div className="pt-1.5 mt-1.5 border-t border-slate-200 dark:border-white/[0.06] font-mono text-[10px] text-emerald-600 dark:text-emerald-400 break-all">
                    SHA-256 Seal: {inspectedSchedule.dsnMuiSealHash}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {inspectedAudit.checks.map((chk) => (
                  <div
                    key={chk.code}
                    className="p-3 rounded-xl bg-white dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.06] flex items-start gap-2.5 text-xs"
                  >
                    {chk.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{chk.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {chk.detail}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setInspectedSchedule(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.06]"
              >
                Tutup
              </button>

              {onVerifyScheduleDsnMui && (
                <button
                  type="button"
                  disabled={verifyingId === inspectedSchedule.id}
                  onClick={() => void handleVerifySingle(inspectedSchedule)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      verifyingId === inspectedSchedule.id ? 'animate-spin' : ''
                    }`}
                  />
                  <span>Verifikasi &amp; Segel SHA-256</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
