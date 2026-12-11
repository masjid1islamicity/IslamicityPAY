import React, { useState, useMemo, useEffect } from 'react';
import {
  CalendarClock,
  X,
  Users,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import {
  VoucherCategory,
  ShariaContract,
  RecurringVoucherSchedule,
} from '../../types';
import {
  computeNextMonthlyExecutionDate,
  verifyAndSealScheduleDsnMui,
  verifyRecurringScheduleDsnMuiSync,
} from '../../utils/dsnMuiVerifier';
import { sounds } from '../../utils/soundEffects';

interface ScheduleRecurringVoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveSchedule: (schedule: RecurringVoucherSchedule, shouldIssueNow: boolean) => void;
}

const PRESET_TEMPLATES: {
  id: string;
  label: string;
  programType: 'ZAKAT' | 'INFAQ';
  title: string;
  category: VoucherCategory;
  contract: ShariaContract;
  asnaf: RecurringVoucherSchedule['asnafCategory'];
  dayOfMonth: number;
  amount: number;
  recipients: number;
  beneficiaryGroup: string;
  bank: string;
  description: string;
}[] = [
  {
    id: 'zakat-fakir',
    label: 'Zakat Bulanan Fakir & Miskin',
    programType: 'ZAKAT',
    title: 'Zakat Maal Bulanan Sembako Fakir Miskin',
    category: 'ziswaf',
    contract: 'Hibah / Tabarru',
    asnaf: 'FAKIR_MISKIN',
    dayOfMonth: 1,
    amount: 350000,
    recipients: 40,
    beneficiaryGroup: 'Mustahiq Terverifikasi BAZNAS & DKM Masjid',
    bank: 'BSI Syariah (Rekening Tabarru Zakat)',
    description: 'Penerbitan otomatis bulanan setiap tanggal 1 untuk kebutuhan pokok asnaf fakir dan miskin.',
  },
  {
    id: 'infaq-masjid',
    label: 'Infaq Masjid & Dhuafa Bulanan',
    programType: 'INFAQ',
    title: 'Infaq Operasional Masjid & Ketahanan Pangan Dhuafa',
    category: 'masjid_community',
    contract: 'Wadiah Yad Dhamanah',
    asnaf: 'FISABILILLAH',
    dayOfMonth: 15,
    amount: 500000,
    recipients: 20,
    beneficiaryGroup: 'DKM Masjid Binaan & Relawan Fisabilillah',
    bank: 'Bank Muamalat (Kas Infaq Masjid)',
    description: 'Penyaluran voucher infaq terikat otomatis setiap tanggal 15 ke jaringan DKM dan Halal Mart.',
  },
  {
    id: 'zakat-santri',
    label: 'Beasiswa Zakat Santri Bulanan',
    programType: 'ZAKAT',
    title: 'Beasiswa Bulanan Santri Tahfidz Fisabilillah',
    category: 'islamic_education',
    contract: 'Wakalah bil Ujrah',
    asnaf: 'FISABILILLAH',
    dayOfMonth: 5,
    amount: 750000,
    recipients: 25,
    beneficiaryGroup: 'Santri Tahfidz Qur\'an Berprestasi',
    bank: 'BCA Syariah (Dana Abadi Pendidikan)',
    description: 'Bantuan SPP dan kitab bulanan otomatis dengan kuasa penyaluran wakalah bebas riba.',
  },
];

export const ScheduleRecurringVoucherModal: React.FC<ScheduleRecurringVoucherModalProps> = ({
  isOpen,
  onClose,
  onSaveSchedule,
}) => {
  const [programType, setProgramType] = useState<'ZAKAT' | 'INFAQ'>('ZAKAT');
  const [programTitle, setProgramTitle] = useState('');
  const [category, setCategory] = useState<VoucherCategory>('ziswaf');
  const [shariaContract, setShariaContract] = useState<ShariaContract>('Hibah / Tabarru');
  const [asnafCategory, setAsnafCategory] = useState<RecurringVoucherSchedule['asnafCategory']>('FAKIR_MISKIN');
  const [frequency, setFrequency] = useState<'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'ANNUAL'>('MONTHLY');
  const [dayOfMonth, setDayOfMonth] = useState<number>(1);
  const [amountPerVoucher, setAmountPerVoucher] = useState<number>(350000);
  const [recipientCount, setRecipientCount] = useState<number>(30);
  const [beneficiaryGroup, setBeneficiaryGroup] = useState('Mustahiq Terverifikasi BAZNAS & DKM Masjid');
  const [fundingSourceBank, setFundingSourceBank] = useState('BSI Syariah (Rekening Tabarru Zakat)');
  const [nextExecutionDate, setNextExecutionDate] = useState<string>(() =>
    computeNextMonthlyExecutionDate(1)
  );
  const [autoIssue, setAutoIssue] = useState<boolean>(true);
  const [issueFirstCycleNow, setIssueFirstCycleNow] = useState<boolean>(true);
  const [description, setDescription] = useState('');

  // DSN-MUI Verification seal state
  const [isVerifyingContract, setIsVerifyingContract] = useState<boolean>(false);
  const [verifiedSeal, setVerifiedSeal] = useState<{
    signatureKey: string;
    sealHash: string;
    verifiedAt: string;
    fatwaRef: string;
  } | null>(null);

  const liveVerification = useMemo(
    () =>
      verifyRecurringScheduleDsnMuiSync({
        programTitle: programTitle || 'Draft Program',
        programType,
        category,
        shariaContract,
        asnafCategory,
        amountPerVoucher,
        recipientCount,
        fundingSourceBank,
        frequency,
      }),
    [
      programTitle,
      programType,
      category,
      shariaContract,
      asnafCategory,
      amountPerVoucher,
      recipientCount,
      fundingSourceBank,
      frequency,
    ]
  );

  const currentSignatureKey = `${programType}|${shariaContract}|${asnafCategory}|${fundingSourceBank}|${amountPerVoucher}|${recipientCount}|${frequency}`;
  const isSealFresh =
    verifiedSeal !== null &&
    verifiedSeal.signatureKey === currentSignatureKey &&
    liveVerification.isCompliant;

  useEffect(() => {
    if (frequency === 'MONTHLY') {
      setNextExecutionDate(computeNextMonthlyExecutionDate(dayOfMonth));
    }
  }, [dayOfMonth, frequency]);

  if (!isOpen) return null;

  const totalPerCycle = amountPerVoucher * recipientCount;

  const handleApplyPreset = (preset: (typeof PRESET_TEMPLATES)[number]) => {
    sounds.playClick();
    setProgramType(preset.programType);
    setProgramTitle(preset.title);
    setCategory(preset.category);
    setShariaContract(preset.contract);
    setAsnafCategory(preset.asnaf);
    setFrequency('MONTHLY');
    setDayOfMonth(preset.dayOfMonth);
    setAmountPerVoucher(preset.amount);
    setRecipientCount(preset.recipients);
    setBeneficiaryGroup(preset.beneficiaryGroup);
    setFundingSourceBank(preset.bank);
    setDescription(preset.description);
    setNextExecutionDate(computeNextMonthlyExecutionDate(preset.dayOfMonth));
    setVerifiedSeal(null);
  };

  const handleRunDsnMuiVerification = async () => {
    sounds.playClick();
    setIsVerifyingContract(true);
    try {
      const res = await verifyAndSealScheduleDsnMui({
        programTitle: programTitle.trim() || `Program ${programType} Bulanan`,
        programType,
        category,
        shariaContract,
        asnafCategory,
        amountPerVoucher,
        recipientCount,
        fundingSourceBank,
        frequency,
      });

      if (res.isCompliant) {
        sounds.playSuccess();
        setVerifiedSeal({
          signatureKey: currentSignatureKey,
          sealHash: res.sealHash,
          verifiedAt: res.verifiedAt,
          fatwaRef: res.fatwaRef,
        });
      } else {
        sounds.playAlert();
        setVerifiedSeal(null);
      }
    } finally {
      setIsVerifyingContract(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!programTitle.trim() || !liveVerification.isCompliant) {
      sounds.playAlert();
      return;
    }

    let sealToSave = verifiedSeal;
    if (!sealToSave || sealToSave.signatureKey !== currentSignatureKey) {
      const sealed = await verifyAndSealScheduleDsnMui({
        programTitle: programTitle.trim(),
        programType,
        category,
        shariaContract,
        asnafCategory,
        amountPerVoucher,
        recipientCount,
        fundingSourceBank,
        frequency,
      });
      sealToSave = {
        signatureKey: currentSignatureKey,
        sealHash: sealed.sealHash,
        verifiedAt: sealed.verifiedAt,
        fatwaRef: sealed.fatwaRef,
      };
    }

    sounds.playSuccess();

    const prefix = programType === 'ZAKAT' ? 'ZKT' : 'INF';
    const newSchedule: RecurringVoucherSchedule = {
      id: `REC-${prefix}-${Date.now().toString().slice(-5)}`,
      programTitle: programTitle.trim(),
      programType,
      category,
      shariaContract,
      frequency,
      dayOfMonth: frequency === 'MONTHLY' ? dayOfMonth : undefined,
      amountPerVoucher,
      recipientCount,
      beneficiaryGroup: beneficiaryGroup.trim() || 'Mustahiq Terdata',
      asnafCategory,
      nextExecutionDate,
      lastExecutedDate: issueFirstCycleNow ? new Date().toISOString().split('T')[0] : undefined,
      status: 'ACTIVE',
      fundingSourceBank,
      autoIssue,
      totalDisbursed: issueFirstCycleNow ? totalPerCycle : 0,
      cyclesCompleted: issueFirstCycleNow ? 1 : 0,
      description:
        description.trim() ||
        `Penyaluran otomatis ${programType.toLowerCase()} berkala (${frequency}) untuk golongan ${asnafCategory}.`,
      dsnMuiVerified: true,
      dsnMuiFatwaRef: sealToSave.fatwaRef,
      dsnMuiVerifiedAt: sealToSave.verifiedAt,
      dsnMuiSealHash: sealToSave.sealHash,
      dsnMuiChecks: liveVerification.checks,
    };

    onSaveSchedule(newSchedule, issueFirstCycleNow);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
      id="schedule-recurring-voucher-modal"
    >
      <div className="bg-white dark:bg-[#121215] w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 dark:border-white/[0.08] overflow-hidden flex flex-col max-h-[92vh]">

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between bg-slate-50 dark:bg-[#16161A]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Jadwalkan Voucher Zakat &amp; Infaq Bulanan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Penerbitan otomatis periodik dengan verifikasi akad fikih DSN-MUI &amp; segel SHA-256
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/[0.08] rounded-xl transition-colors"
            aria-label="Tutup modal jadwal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">

          {/* Quick Templates Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Templat Cepat Bulanan Zakat &amp; Infaq
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {PRESET_TEMPLATES.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className="px-3 py-2 rounded-xl text-left border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] hover:border-emerald-500/50 hover:bg-emerald-50/60 dark:hover:bg-emerald-500/10 transition-colors"
                >
                  <div className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {preset.programType} • TGL {String(preset.dayOfMonth).padStart(2, '0')}
                  </div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {preset.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Program Type Switch (Zakat vs Infaq) & Title */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Jenis Dana Syariah *
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setProgramType('ZAKAT');
                    setCategory('ziswaf');
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    programType === 'ZAKAT'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Zakat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setProgramType('INFAQ');
                    setCategory('masjid_community');
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    programType === 'INFAQ'
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Infaq
                </button>
              </div>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Nama Program {programType === 'ZAKAT' ? 'Zakat' : 'Infaq'} *</span>
                <span className="text-[10px] text-slate-400">Tertera pada voucher digital</span>
              </label>
              <input
                type="text"
                required
                value={programTitle}
                onChange={(e) => setProgramTitle(e.target.value)}
                placeholder={
                  programType === 'ZAKAT'
                    ? 'e.g., Zakat Maal Bulanan Sembako Mustahiq'
                    : 'e.g., Infaq Operasional DKM & Pangan Dhuafa Bulanan'
                }
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#16161A] border border-slate-300 dark:border-white/[0.1] rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          </div>

          {/* Row: Category & Sharia Contract */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Kategori Ekosistem Voucher
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as VoucherCategory)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#16161A] border border-slate-300 dark:border-white/[0.1] rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none"
              >
                <option value="ziswaf">ZISWAF (Zakat, Infaq, Shadaqah)</option>
                <option value="islamic_education">Pendidikan &amp; Beasiswa Santri</option>
                <option value="halal_mart">Halal Mart &amp; Pangan Sehat</option>
                <option value="masjid_community">Pemberdayaan Umat &amp; Masjid</option>
                <option value="qurban_aqiqah">Tabungan Qurban / Aqiqah</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Akad Fikih Syariah (DSN-MUI)
              </label>
              <select
                value={shariaContract}
                onChange={(e) => setShariaContract(e.target.value as ShariaContract)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#16161A] border border-slate-300 dark:border-white/[0.1] rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none"
              >
                <option value="Hibah / Tabarru">Hibah / Tabarru (Fatwa DSN No. 116)</option>
                <option value="Wakalah bil Ujrah">Wakalah bil Ujrah (Fatwa DSN No. 113)</option>
                <option value="Wadiah Yad Dhamanah">Wadiah Yad Dhamanah (Fatwa DSN No. 86)</option>
                <option value="Mudharabah">Mudharabah (Dana Produktif Mikro)</option>
              </select>
            </div>
          </div>

          {/* Row: Asnaf, Frequency, & Monthly Day Picker */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Golongan Asnaf Sasaran
              </label>
              <select
                value={asnafCategory}
                onChange={(e) => setAsnafCategory(e.target.value as RecurringVoucherSchedule['asnafCategory'])}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#16161A] border border-slate-300 dark:border-white/[0.1] rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none"
              >
                <option value="FAKIR_MISKIN">Fakir &amp; Miskin</option>
                <option value="FISABILILLAH">Fisabilillah (Guru Ngaji, Santri)</option>
                <option value="GHARIMIN">Gharimin (Bantuan Utang)</option>
                <option value="IBNU_SABIL">Ibnu Sabil (Musafir)</option>
                <option value="MUALAF">Mualaf</option>
                <option value="RIQAB">Riqab (Kemandirian)</option>
                <option value="AMIL">Amil Zakat Resmi</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Frekuensi Otomatis
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RecurringVoucherSchedule['frequency'])}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#16161A] border border-slate-300 dark:border-white/[0.1] rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none"
              >
                <option value="MONTHLY">Bulanan Otomatis (Default)</option>
                <option value="WEEKLY">Mingguan (Jumat Barakah)</option>
                <option value="QUARTERLY">Triwulanan (Per 3 Bulan)</option>
                <option value="ANNUAL">Tahunan (Haul Ramadhan)</option>
              </select>
            </div>

            {frequency === 'MONTHLY' ? (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Tanggal Terbit Bulanan
                </label>
                <select
                  value={dayOfMonth}
                  onChange={(e) => setDayOfMonth(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-[#16161A] border border-slate-300 dark:border-white/[0.1] rounded-xl text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 outline-none"
                >
                  <option value={1}>Setiap Tanggal 01 (Awal Bulan)</option>
                  <option value={5}>Setiap Tanggal 05</option>
                  <option value={10}>Setiap Tanggal 10</option>
                  <option value={15}>Setiap Tanggal 15 (Pertengahan)</option>
                  <option value={20}>Setiap Tanggal 20</option>
                  <option value={25}>Setiap Tanggal 25 (Gajian)</option>
                  <option value={28}>Setiap Tanggal 28 (Akhir Siklus)</option>
                </select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Eksekusi Berikutnya
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    required
                    value={nextExecutionDate}
                    onChange={(e) => setNextExecutionDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#16161A] border border-slate-300 dark:border-white/[0.1] rounded-xl text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Row: Nominal per Voucher & Recipient Count */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Nominal per Voucher (IDR)</span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                  Rp {amountPerVoucher.toLocaleString('id-ID')}
                </span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rp</span>
                <input
                  type="number"
                  min={10000}
                  step={5000}
                  value={amountPerVoucher}
                  onChange={(e) => setAmountPerVoucher(Number(e.target.value))}
                  className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-[#16161A] border border-slate-300 dark:border-white/[0.1] rounded-xl text-xs font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Target Jumlah Penerima</span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                  {recipientCount} Mustahiq
                </span>
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={recipientCount}
                  onChange={(e) => setRecipientCount(Number(e.target.value))}
                  className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-[#16161A] border border-slate-300 dark:border-white/[0.1] rounded-xl text-xs font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
            </div>
          </div>

          {/* Beneficiary Group, Bank Source & Execution Date Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Kelompok Penerima Manfaat
              </label>
              <input
                type="text"
                value={beneficiaryGroup}
                onChange={(e) => setBeneficiaryGroup(e.target.value)}
                placeholder="e.g. Warga Dhuafa Binaan DKM"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#16161A] border border-slate-300 dark:border-white/[0.1] rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Rekening Escrow Bank Syariah
              </label>
              <select
                value={fundingSourceBank}
                onChange={(e) => setFundingSourceBank(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#16161A] border border-slate-300 dark:border-white/[0.1] rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none"
              >
                <option value="BSI Syariah (Rekening Tabarru Zakat)">BSI Syariah (Rekening Tabarru Zakat)</option>
                <option value="Bank Muamalat (Kas Infaq Masjid)">Bank Muamalat (Kas Infaq Masjid)</option>
                <option value="BCA Syariah (Dana Abadi Pendidikan)">BCA Syariah (Dana Abadi Pendidikan)</option>
                <option value="CIMB Niaga Syariah (Pool Wakaf Uang)">CIMB Niaga Syariah (Pool Wakaf Uang)</option>
              </select>
            </div>
          </div>

          {/* Budget Summary Strip */}
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <span className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                Komitmen Anggaran {frequency === 'MONTHLY' ? `Bulanan (Tgl ${String(dayOfMonth).padStart(2, '0')})` : frequency}:
              </span>
              <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                Rp {totalPerCycle.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="text-right text-[11px] text-emerald-800 dark:text-emerald-300/80 font-mono tabular-nums">
              <div>{recipientCount} voucher &times; Rp {amountPerVoucher.toLocaleString('id-ID')}</div>
              <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                Terbit Berikutnya: {nextExecutionDate}
              </div>
            </div>
          </div>

          {/* Interactive DSN-MUI Contract Verification Panel */}
          <div
            id="modal-dsn-mui-verification-panel"
            className={`p-4 rounded-xl border space-y-3 ${
              liveVerification.isCompliant
                ? 'bg-slate-50 dark:bg-[#16161A] border-emerald-500/30'
                : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-500/40'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className={`w-4 h-4 shrink-0 ${
                    liveVerification.isCompliant ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    Verifikasi Akad DSN-MUI Otomatis
                  </h4>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {liveVerification.fatwaRef}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!liveVerification.isCompliant && liveVerification.recommendedContract && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setShariaContract(liveVerification.recommendedContract!);
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition-colors whitespace-nowrap"
                  >
                    Sesuaikan ke {liveVerification.recommendedContract}
                  </button>
                )}

                <button
                  id="modal-run-dsn-verify-btn"
                  type="button"
                  disabled={isVerifyingContract}
                  onClick={() => void handleRunDsnMuiVerification()}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isVerifyingContract ? 'animate-spin' : ''}`} />
                  <span>{isSealFresh ? 'Segel SHA-256 Aktif' : 'Verifikasi & Segel Akad'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {liveVerification.checks.map((chk) => (
                <div
                  key={chk.code}
                  className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 ${
                    chk.passed
                      ? 'bg-white dark:bg-[#121215] border-slate-200 dark:border-white/[0.06]'
                      : 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-500/30'
                  }`}
                >
                  {chk.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 dark:text-slate-200">{chk.label}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {chk.detail}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {isSealFresh && verifiedSeal && (
              <div className="px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between gap-2 text-[10px] font-mono text-emerald-700 dark:text-emerald-300">
                <span className="flex items-center gap-1.5 truncate">
                  <Lock className="w-3 h-3 shrink-0" />
                  SHA-256 Seal: {verifiedSeal.sealHash.slice(0, 28)}...
                </span>
                <span className="shrink-0 tabular-nums">{verifiedSeal.verifiedAt}</span>
              </div>
            )}
          </div>

          {/* Checkboxes: Auto Issue & Issue First Cycle Now */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.06] space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={autoIssue}
                onChange={(e) => setAutoIssue(e.target.checked)}
                className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <div className="text-xs">
                <span className="font-bold text-slate-900 dark:text-slate-100 block">
                  Otomatisasi Penerbitan Bulanan Mandiri (Auto-Issue)
                </span>
                <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                  Voucher langsung disegel AES-256 dan disalurkan ke dompet mustahiq saat tanggal siklus tiba.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer pt-2 border-t border-slate-200 dark:border-white/[0.06]">
              <input
                type="checkbox"
                checked={issueFirstCycleNow}
                onChange={(e) => setIssueFirstCycleNow(e.target.checked)}
                className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <div className="text-xs">
                <span className="font-bold text-slate-900 dark:text-slate-100 block">
                  Terbitkan Siklus Pertama Sekarang Juga
                </span>
                <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                  Langsung menerbitkan voucher digital terverifikasi DSN-MUI ke katalog aktif saat jadwal disimpan.
                </span>
              </div>
            </label>
          </div>
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between bg-slate-50 dark:bg-[#16161A]">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            Batal
          </button>

          <button
            id="modal-save-recurring-schedule-btn"
            type="button"
            disabled={!programTitle.trim() || !liveVerification.isCompliant}
            onClick={(e) => void handleSubmit(e)}
            className="px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center gap-1.5 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>Simpan &amp; Aktifkan Jadwal Bulanan</span>
          </button>
        </div>
      </div>
    </div>
  );
};
