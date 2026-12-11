import React, { useState, useMemo, useEffect } from 'react';
import {
  Repeat,
  Plus,
  Play,
  Pause,
  Trash2,
  Edit3,
  Building2,
  Landmark,
  Calendar,
  Clock,
  Check,
  X,
  Search,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  WifiOff,
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';
import {
  BeneficiaryMasjidAccount,
  RecurringInfaqTransferRule,
  RecurringTransferFrequency,
  DAY_OF_WEEK_LABELS,
  computeNextRunDateIso,
  formatScheduleDateLabel,
  getDayOfWeekLabel,
  loadBeneficiaryAccounts,
  saveBeneficiaryAccounts,
  loadRecurringTransferRules,
  saveRecurringTransferRules,
} from '../utils/recurringInfaqTransfers';

interface AllocationOption {
  id: string;
  title: string;
}

interface AdminRecurringInfaqTransfersProps {
  allocations: AllocationOption[];
  isOffline?: boolean;
  onExecuteAutomatedTransfer: (payload: {
    rule: RecurringInfaqTransferRule;
    targetAccounts: BeneficiaryMasjidAccount[];
  }) => void;
  onShowToast: (message: string) => void;
}

const SYARIAH_BANKS = [
  { name: 'Bank Syariah Indonesia (BSI)', code: 'BSI_SYARIAH' },
  { name: 'Bank Muamalat Indonesia', code: 'MUAMALAT' },
  { name: 'Bank Mega Syariah', code: 'MEGA_SYARIAH' },
  { name: 'BCA Syariah', code: 'BCA_SYARIAH' },
  { name: 'CIMB Niaga Syariah', code: 'CIMB_SYARIAH' },
  { name: 'Bank Aladin Syariah', code: 'ALADIN_SYARIAH' },
];

const TRANSFER_PRESETS = [100000, 250000, 500000, 1000000, 2500000];

export const AdminRecurringInfaqTransfers: React.FC<AdminRecurringInfaqTransfersProps> = ({
  allocations,
  isOffline = false,
  onExecuteAutomatedTransfer,
  onShowToast,
}) => {
  const [accounts, setAccounts] = useState<BeneficiaryMasjidAccount[]>(() =>
    loadBeneficiaryAccounts()
  );
  const [rules, setRules] = useState<RecurringInfaqTransferRule[]>(() =>
    loadRecurringTransferRules()
  );

  // Persist changes to localStorage
  useEffect(() => {
    saveBeneficiaryAccounts(accounts);
  }, [accounts]);

  useEffect(() => {
    saveRecurringTransferRules(rules);
  }, [rules]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [frequencyFilter, setFrequencyFilter] = useState<'ALL' | RecurringTransferFrequency>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'PAUSED'>('ALL');
  const [showAccountsDirectory, setShowAccountsDirectory] = useState(false);

  // Create / Edit Rule Modal State
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleTitle, setRuleTitle] = useState('');
  const [frequency, setFrequency] = useState<RecurringTransferFrequency>('WEEKLY');
  const [dayOfWeek, setDayOfWeek] = useState<number>(5);
  const [dayOfMonth, setDayOfMonth] = useState<number>(1);
  const [amountPerAccount, setAmountPerAccount] = useState<number>(250000);
  const [allocationId, setAllocationId] = useState<string>(
    allocations[0]?.id || 'operasional'
  );
  const [shariaContract, setShariaContract] = useState<'Wakalah bil Ujrah' | 'Hibah / Tabarru'>(
    'Hibah / Tabarru'
  );
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>(() =>
    accounts.length > 0 ? [accounts[0].id] : []
  );
  const [ruleNotes, setRuleNotes] = useState('');

  // Inline "Add Beneficiary Masjid Account" Form State
  const [isAddingAccount, setIsAddingAccount] = useState(false);
  const [newMasjidName, setNewMasjidName] = useState('');
  const [newBankName, setNewBankName] = useState(SYARIAH_BANKS[0].name);
  const [newAccountNumber, setNewAccountNumber] = useState('');
  const [newAccountHolder, setNewAccountHolder] = useState('');
  const [newMasjidLocation, setNewMasjidLocation] = useState('');

  const accountMap = useMemo(() => {
    const map = new Map<string, BeneficiaryMasjidAccount>();
    accounts.forEach((acc) => map.set(acc.id, acc));
    return map;
  }, [accounts]);

  // Aggregate KPI stats
  const stats = useMemo(() => {
    const activeRules = rules.filter((r) => r.status === 'ACTIVE');
    const uniqueBeneficiaryIds = new Set<string>();
    let monthlyEquivalentProjection = 0;
    let totalCumulativeTransferred = 0;

    rules.forEach((rule) => {
      totalCumulativeTransferred += rule.totalTransferred;
      if (rule.status === 'ACTIVE') {
        const validIds = rule.beneficiaryAccountIds.filter((id) => accountMap.has(id));
        validIds.forEach((id) => uniqueBeneficiaryIds.add(id));
        const perCycle = rule.amountPerAccount * validIds.length;
        monthlyEquivalentProjection +=
          rule.frequency === 'WEEKLY' ? perCycle * 4 : perCycle;
      }
    });

    return {
      activeCount: activeRules.length,
      totalCount: rules.length,
      coveredMasjidCount: uniqueBeneficiaryIds.size,
      monthlyEquivalentProjection,
      totalCumulativeTransferred,
    };
  }, [rules, accountMap]);

  // Filtered rules
  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rules.filter((rule) => {
      if (frequencyFilter !== 'ALL' && rule.frequency !== frequencyFilter) return false;
      if (statusFilter !== 'ALL' && rule.status !== statusFilter) return false;
      if (q) {
        const targetNames = rule.beneficiaryAccountIds
          .map((id) => accountMap.get(id))
          .filter(Boolean)
          .map(
            (acc) =>
              `${acc!.masjidName} ${acc!.bankName} ${acc!.accountNumber} ${acc!.accountHolder}`
          )
          .join(' ')
          .toLowerCase();
        const matchesRule =
          rule.ruleTitle.toLowerCase().includes(q) ||
          rule.allocationTitle.toLowerCase().includes(q) ||
          targetNames.includes(q);
        if (!matchesRule) return false;
      }
      return true;
    });
  }, [rules, searchQuery, frequencyFilter, statusFilter, accountMap]);

  const openCreateModal = () => {
    sounds.playClick();
    setEditingRuleId(null);
    setRuleTitle('');
    setFrequency('WEEKLY');
    setDayOfWeek(5);
    setDayOfMonth(1);
    setAmountPerAccount(250000);
    setAllocationId(allocations[0]?.id || 'operasional');
    setShariaContract('Hibah / Tabarru');
    setSelectedAccountIds(accounts.length > 0 ? [accounts[0].id] : []);
    setRuleNotes('');
    setIsAddingAccount(false);
    setIsRuleModalOpen(true);
  };

  const openEditModal = (rule: RecurringInfaqTransferRule) => {
    sounds.playClick();
    setEditingRuleId(rule.id);
    setRuleTitle(rule.ruleTitle);
    setFrequency(rule.frequency);
    setDayOfWeek(rule.dayOfWeek);
    setDayOfMonth(rule.dayOfMonth);
    setAmountPerAccount(rule.amountPerAccount);
    setAllocationId(rule.allocationId);
    setShariaContract(rule.shariaContract);
    setSelectedAccountIds(rule.beneficiaryAccountIds);
    setRuleNotes(rule.notes || '');
    setIsAddingAccount(false);
    setIsRuleModalOpen(true);
  };

  const toggleAccountSelection = (accountId: string) => {
    sounds.playClick();
    setSelectedAccountIds((prev) =>
      prev.includes(accountId)
        ? prev.filter((id) => id !== accountId)
        : [...prev, accountId]
    );
  };

  const handleSaveNewBeneficiaryAccount = () => {
    const cleanMasjid = newMasjidName.trim();
    const cleanAccNum = newAccountNumber.trim().replace(/\s+/g, '');
    const cleanHolder = newAccountHolder.trim();

    if (!cleanMasjid || !cleanAccNum || !cleanHolder) {
      onShowToast('Lengkapi nama masjid, nomor rekening, dan nama pemilik rekening.');
      return;
    }

    const bankMeta =
      SYARIAH_BANKS.find((b) => b.name === newBankName) || SYARIAH_BANKS[0];

    const newAccount: BeneficiaryMasjidAccount = {
      id: `acc-custom-${Date.now()}`,
      masjidId: `msj-custom-${Date.now().toString().slice(-4)}`,
      masjidName: cleanMasjid,
      bankName: bankMeta.name,
      bankCode: bankMeta.code,
      accountNumber: cleanAccNum,
      accountHolder: cleanHolder,
      location: newMasjidLocation.trim() || 'Mitra Masjid Terverifikasi',
      isDefaultPartner: false,
    };

    sounds.playSuccess();
    setAccounts((prev) => [newAccount, ...prev]);
    setSelectedAccountIds((prev) =>
      prev.includes(newAccount.id) ? prev : [...prev, newAccount.id]
    );
    setNewMasjidName('');
    setNewAccountNumber('');
    setNewAccountHolder('');
    setNewMasjidLocation('');
    setIsAddingAccount(false);
    onShowToast(`Rekening masjid "${newAccount.masjidName}" berhasil ditambahkan & dipilih.`);
  };

  const handleDeleteCustomAccount = (account: BeneficiaryMasjidAccount) => {
    if (account.isDefaultPartner) {
      onShowToast('Rekening mitra utama tidak dapat dihapus.');
      return;
    }
    sounds.playClick();
    setAccounts((prev) => prev.filter((a) => a.id !== account.id));
    setSelectedAccountIds((prev) => prev.filter((id) => id !== account.id));
    setRules((prev) =>
      prev.map((rule) => ({
        ...rule,
        beneficiaryAccountIds: rule.beneficiaryAccountIds.filter(
          (id) => id !== account.id
        ),
      }))
    );
    onShowToast(`Rekening "${account.masjidName}" dihapus dari daftar penerima.`);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = ruleTitle.trim();
    if (!cleanTitle) {
      onShowToast('Masukkan nama program/jadwal transfer otomatis.');
      return;
    }
    if (selectedAccountIds.length === 0) {
      onShowToast('Pilih minimal 1 rekening masjid penerima.');
      return;
    }
    if (!amountPerAccount || amountPerAccount < 10000) {
      onShowToast('Nominal transfer per rekening minimal Rp 10.000.');
      return;
    }

    const allocObj =
      allocations.find((a) => a.id === allocationId) || allocations[0];
    const nextDateIso = computeNextRunDateIso(frequency, dayOfWeek, dayOfMonth);

    sounds.playSuccess();

    if (editingRuleId) {
      setRules((prev) =>
        prev.map((rule) =>
          rule.id === editingRuleId
            ? {
                ...rule,
                ruleTitle: cleanTitle,
                beneficiaryAccountIds: selectedAccountIds,
                allocationId: allocObj?.id || allocationId,
                allocationTitle: allocObj?.title || 'Operasional Masjid',
                amountPerAccount,
                frequency,
                dayOfWeek,
                dayOfMonth,
                nextRunDate: nextDateIso,
                shariaContract,
                notes: ruleNotes.trim() || undefined,
              }
            : rule
        )
      );
      onShowToast(`Jadwal transfer otomatis "${cleanTitle}" berhasil diperbarui.`);
    } else {
      const newRule: RecurringInfaqTransferRule = {
        id: `rec-infaq-${Date.now()}`,
        ruleTitle: cleanTitle,
        beneficiaryAccountIds: selectedAccountIds,
        allocationId: allocObj?.id || allocationId,
        allocationTitle: allocObj?.title || 'Operasional Masjid',
        amountPerAccount,
        frequency,
        dayOfWeek,
        dayOfMonth,
        nextRunDate: nextDateIso,
        status: 'ACTIVE',
        executionsCount: 0,
        totalTransferred: 0,
        shariaContract,
        notes: ruleNotes.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      setRules((prev) => [newRule, ...prev]);
      onShowToast(
        `Transfer otomatis ${frequency === 'WEEKLY' ? 'Mingguan' : 'Bulanan'} ke ${selectedAccountIds.length} rekening masjid berhasil dijadwalkan.`
      );
    }

    setIsRuleModalOpen(false);
  };

  const handleToggleRuleStatus = (rule: RecurringInfaqTransferRule) => {
    sounds.playToggle();
    const nextStatus = rule.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    setRules((prev) =>
      prev.map((r) => (r.id === rule.id ? { ...r, status: nextStatus } : r))
    );
    onShowToast(
      nextStatus === 'ACTIVE'
        ? `Transfer otomatis "${rule.ruleTitle}" kembali diaktifkan.`
        : `Transfer otomatis "${rule.ruleTitle}" dijeda sementara.`
    );
  };

  const handleExecuteNow = (rule: RecurringInfaqTransferRule) => {
    const targetAccounts = rule.beneficiaryAccountIds
      .map((id) => accountMap.get(id))
      .filter((acc): acc is BeneficiaryMasjidAccount => Boolean(acc));

    if (targetAccounts.length === 0) {
      onShowToast('Rekening masjid tujuan tidak ditemukan. Perbarui jadwal ini terlebih dahulu.');
      return;
    }

    const cycleTotal = rule.amountPerAccount * targetAccounts.length;
    const today = new Date();
    const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(today.getDate()).padStart(2, '0')}`;
    const nextDateFromTomorrow = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + 1
    );
    const updatedNextRun = computeNextRunDateIso(
      rule.frequency,
      rule.dayOfWeek,
      rule.dayOfMonth,
      nextDateFromTomorrow
    );

    setRules((prev) =>
      prev.map((r) =>
        r.id === rule.id
          ? {
              ...r,
              executionsCount: r.executionsCount + 1,
              totalTransferred: r.totalTransferred + cycleTotal,
              lastRunDate: todayIso,
              nextRunDate: updatedNextRun,
            }
          : r
      )
    );

    onExecuteAutomatedTransfer({ rule, targetAccounts });
  };

  const handleDeleteRule = (rule: RecurringInfaqTransferRule) => {
    sounds.playClick();
    setRules((prev) => prev.filter((r) => r.id !== rule.id));
    onShowToast(`Jadwal transfer "${rule.ruleTitle}" telah dihapus.`);
  };

  const modalPreviewNextDate = computeNextRunDateIso(
    frequency,
    dayOfWeek,
    dayOfMonth
  );
  const modalTotalCycle = amountPerAccount * selectedAccountIds.length;

  return (
    <section
      id="admin-recurring-infaq-transfers"
      aria-labelledby="admin-recurring-transfers-heading"
      className="bg-white dark:bg-[#121215] rounded-2xl border border-slate-200 dark:border-white/[0.08] p-5 sm:p-6 space-y-5"
    >
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/[0.08]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              Admin Treasury Automation
            </span>
            <span aria-hidden="true">·</span>
            <span>SNAP-BI Syariah Standing Instruction</span>
          </div>
          <h2
            id="admin-recurring-transfers-heading"
            className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2"
          >
            <Repeat className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Automated Recurring Infaq Transfers</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
            Atur jadwal penyaluran Infaq otomatis mingguan atau bulanan langsung ke rekening bank syariah masjid penerima terpilih.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setShowAccountsDirectory((v) => !v);
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Landmark className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Rekening Masjid ({accounts.length})</span>
            {showAccountsDirectory ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            id="admin-create-recurring-transfer-btn"
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Transfer Otomatis</span>
          </button>
        </div>
      </div>

      {/* 4-Metric Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] space-y-1">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
            Jadwal Transfer Aktif
          </span>
          <div className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {stats.activeCount} / {stats.totalCount}
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 block">
            Aturan terotomatisasi
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] space-y-1">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
            Masjid Penerima Aktif
          </span>
          <div className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {stats.coveredMasjidCount} Rekening
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Akun bank syariah terhubung
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] space-y-1">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
            Estimasi Saluran / Bulan
          </span>
          <div className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            Rp {stats.monthlyEquivalentProjection.toLocaleString('id-ID')}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Akumulasi mingguan + bulanan
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] space-y-1">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
            Total Tersalurkan
          </span>
          <div className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            Rp {stats.totalCumulativeTransferred.toLocaleString('id-ID')}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Tercatat di buku audit DSN-MUI
          </span>
        </div>
      </div>

      {/* Expandable Beneficiary Masjid Account Directory */}
      {showAccountsDirectory && (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                Daftar Rekening Masjid Penerima (Beneficiary Accounts)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Rekening bank syariah masjid terverifikasi yang dapat dipilih dalam jadwal transfer otomatis.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setIsAddingAccount((prev) => !prev);
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Rekening Masjid</span>
            </button>
          </div>

          {isAddingAccount && (
            <div className="p-3.5 rounded-xl bg-white dark:bg-[#121215] border border-emerald-500/30 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                <input
                  type="text"
                  value={newMasjidName}
                  onChange={(e) => setNewMasjidName(e.target.value)}
                  placeholder="Nama Masjid (mis. Masjid Al-Ikhlas)"
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white text-xs"
                />
                <select
                  value={newBankName}
                  onChange={(e) => setNewBankName(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white text-xs font-medium"
                >
                  {SYARIAH_BANKS.map((bank) => (
                    <option key={bank.code} value={bank.name}>
                      {bank.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newAccountNumber}
                  onChange={(e) => setNewAccountNumber(e.target.value)}
                  placeholder="Nomor Rekening (mis. 7100234890)"
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white font-mono text-xs"
                />
                <input
                  type="text"
                  value={newAccountHolder}
                  onChange={(e) => setNewAccountHolder(e.target.value)}
                  placeholder="Atas Nama Rekening (DKM / Yayasan)"
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white text-xs"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <input
                  type="text"
                  value={newMasjidLocation}
                  onChange={(e) => setNewMasjidLocation(e.target.value)}
                  placeholder="Lokasi / Kota Masjid (opsional)"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white text-xs"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsAddingAccount(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-slate-300 text-xs font-semibold"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveNewBeneficiaryAccount}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                  >
                    Simpan Rekening
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="p-3 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="font-bold text-slate-900 dark:text-white truncate">
                    {acc.masjidName}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                    {acc.bankName} · {acc.accountNumber}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    a.n. {acc.accountHolder} · {acc.location}
                  </div>
                </div>
                {!acc.isDefaultPartner && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomAccount(acc)}
                    title="Hapus Rekening Kustom"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari jadwal, nama masjid, atau nomor rekening..."
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented Frequency Filter */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.06]">
            {(['ALL', 'WEEKLY', 'MONTHLY'] as const).map((freq) => (
              <button
                key={freq}
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setFrequencyFilter(freq);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  frequencyFilter === freq
                    ? 'bg-white dark:bg-[#121215] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {freq === 'ALL' ? 'Semua Periode' : freq === 'WEEKLY' ? 'Mingguan' : 'Bulanan'}
              </button>
            ))}
          </div>

          {/* Segmented Status Filter */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.06]">
            {(['ALL', 'ACTIVE', 'PAUSED'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setStatusFilter(status);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? 'bg-white dark:bg-[#121215] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {status === 'ALL' ? 'Semua Status' : status === 'ACTIVE' ? 'Aktif' : 'Dijeda'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Rules List */}
      {filteredRules.length === 0 ? (
        <div className="p-10 text-center rounded-xl border border-dashed border-slate-300 dark:border-white/[0.12] space-y-3">
          <Repeat className="w-10 h-10 text-slate-400 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {rules.length === 0
                ? 'Belum Ada Jadwal Transfer Infaq Otomatis'
                : 'Tidak Ada Jadwal yang Cocok dengan Filter'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Buat instruksi transfer otomatis mingguan atau bulanan ke rekening bank syariah masjid pilihan Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Transfer Otomatis</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRules.map((rule) => {
            const targets = rule.beneficiaryAccountIds
              .map((id) => accountMap.get(id))
              .filter((acc): acc is BeneficiaryMasjidAccount => Boolean(acc));
            const cycleTotal = rule.amountPerAccount * targets.length;
            const isActive = rule.status === 'ACTIVE';

            return (
              <div
                key={rule.id}
                className={`p-4 sm:p-5 rounded-xl border transition-colors ${
                  isActive
                    ? 'bg-white dark:bg-[#16161A] border-slate-200 dark:border-white/[0.08]'
                    : 'bg-slate-50/70 dark:bg-white/[0.02] border-slate-200/70 dark:border-white/[0.05] opacity-80'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* Left: Rule Metadata, Title, and Beneficiary Masjid Accounts */}
                  <div className="space-y-2.5 flex-1 min-w-0">
                    {/* Clean Unboxed Metadata Line */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          isActive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {isActive ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Pause className="w-3.5 h-3.5" />
                        )}
                        <span>{isActive ? 'Aktif Terjadwal' : 'Dijeda'}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {rule.frequency === 'WEEKLY'
                          ? `Mingguan (Setiap ${getDayOfWeekLabel(rule.dayOfWeek)})`
                          : `Bulanan (Setiap Tgl ${rule.dayOfMonth})`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{rule.allocationTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{rule.shariaContract}</span>
                    </div>

                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                      {rule.ruleTitle}
                    </h3>

                    {rule.notes && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {rule.notes}
                      </p>
                    )}

                    {/* Beneficiary Masjid Accounts List */}
                    <div className="pt-1 space-y-1.5">
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                        Rekening Masjid Penerima ({targets.length}):
                      </span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {targets.map((acc) => (
                          <div
                            key={acc.id}
                            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#121215] border border-slate-200/80 dark:border-white/[0.06] flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-slate-800 dark:text-slate-100 truncate">
                                {acc.masjidName}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                                {acc.bankName} · {acc.accountNumber}
                              </div>
                            </div>
                            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0 text-[11px]">
                              Rp {rule.amountPerAccount.toLocaleString('id-ID')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Financial Summary & Admin Controls */}
                  <div className="lg:w-72 shrink-0 flex flex-col justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-white/[0.08] lg:pl-4">
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-slate-400">
                          Total per Siklus
                        </span>
                        <span className="font-mono font-extrabold text-sm text-emerald-600 dark:text-emerald-400 tabular-nums">
                          Rp {cycleTotal.toLocaleString('id-ID')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-slate-400">
                          Eksekusi Berikutnya
                        </span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                          {formatScheduleDateLabel(rule.nextRunDate)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-slate-400">
                          Realisasi Kumulatif
                        </span>
                        <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                          {rule.executionsCount}x · Rp{' '}
                          {rule.totalTransferred.toLocaleString('id-ID')}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleExecuteNow(rule)}
                        className="flex-1 min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                        title="Eksekusi transfer Infaq otomatis untuk siklus ini sekarang"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>
                          {isOffline ? 'Antrekan Offline' : 'Jalankan Transfer'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleRuleStatus(rule)}
                        aria-label={isActive ? 'Jeda jadwal' : 'Aktifkan jadwal'}
                        title={isActive ? 'Jeda Jadwal Otomatis' : 'Aktifkan Kembali'}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#121215] hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        {isActive ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(rule)}
                        aria-label="Edit jadwal"
                        title="Edit Jadwal & Rekening Masjid"
                        className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#121215] hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteRule(rule)}
                        aria-label="Hapus jadwal"
                        title="Hapus Jadwal Transfer"
                        className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#121215] hover:bg-rose-500/10 hover:text-rose-600 text-slate-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Automated Recurring Infaq Transfer Modal */}
      {isRuleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="recurring-transfer-modal-title"
        >
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.1] shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Repeat className="w-4 h-4" />
                </div>
                <div>
                  <h3
                    id="recurring-transfer-modal-title"
                    className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white"
                  >
                    {editingRuleId
                      ? 'Edit Jadwal Transfer Infaq Otomatis'
                      : 'Buat Transfer Infaq Otomatis Baru'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tentukan frekuensi mingguan/bulanan dan rekening bank syariah masjid penerima.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsRuleModalOpen(false)}
                aria-label="Tutup dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSaveRule} className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Program / Rule Title */}
              <div className="space-y-1.5">
                <label
                  htmlFor="rule-title-input"
                  className="text-xs font-bold text-slate-800 dark:text-slate-200 block"
                >
                  Nama Program Transfer Otomatis:
                </label>
                <input
                  id="rule-title-input"
                  type="text"
                  value={ruleTitle}
                  onChange={(e) => setRuleTitle(e.target.value)}
                  placeholder="Contoh: Transfer Infaq Rutin Jumat Berkah Operasional Masjid"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Frequency Selector (Weekly vs Monthly) & Execution Day */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Frekuensi Transfer (Frequency):
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setFrequency('WEEKLY');
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        frequency === 'WEEKLY'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Weekly (Mingguan)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setFrequency('MONTHLY');
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        frequency === 'MONTHLY'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Monthly (Bulanan)
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="rule-schedule-day-select"
                    className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                    <span>
                      {frequency === 'WEEKLY'
                        ? 'Hari Eksekusi Mingguan:'
                        : 'Tanggal Eksekusi Bulanan:'}
                    </span>
                  </label>
                  {frequency === 'WEEKLY' ? (
                    <select
                      id="rule-schedule-day-select"
                      value={dayOfWeek}
                      onChange={(e) => setDayOfWeek(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    >
                      {DAY_OF_WEEK_LABELS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <select
                      id="rule-schedule-day-select"
                      value={dayOfMonth}
                      onChange={(e) => setDayOfMonth(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white text-xs font-mono font-bold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    >
                      {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                        <option key={day} value={day}>
                          Setiap Tanggal {day} / bulan
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Amount per Beneficiary Masjid Account */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="rule-amount-input"
                    className="text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    Nominal per Rekening Masjid:
                  </label>
                  <span className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    Rp {amountPerAccount.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {TRANSFER_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setAmountPerAccount(preset);
                      }}
                      className={`py-2 px-1 rounded-lg text-[11px] font-mono font-bold border transition-colors ${
                        amountPerAccount === preset
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/[0.08]'
                      }`}
                    >
                      {preset >= 1000000
                        ? `${(preset / 1000000).toString().replace('.', ',')} Jt`
                        : `${preset / 1000} Rb`}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    Rp
                  </span>
                  <input
                    id="rule-amount-input"
                    type="number"
                    min={10000}
                    step={5000}
                    value={amountPerAccount}
                    onChange={(e) =>
                      setAmountPerAccount(Math.max(0, parseInt(e.target.value, 10) || 0))
                    }
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white font-mono text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Allocation & Sharia Contract */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="rule-allocation-select"
                    className="text-xs font-bold text-slate-800 dark:text-slate-200 block"
                  >
                    Peruntukan Kas Infaq:
                  </label>
                  <select
                    id="rule-allocation-select"
                    value={allocationId}
                    onChange={(e) => setAllocationId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  >
                    {allocations.map((alloc) => (
                      <option key={alloc.id} value={alloc.id}>
                        {alloc.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="rule-contract-select"
                    className="text-xs font-bold text-slate-800 dark:text-slate-200 block"
                  >
                    Akad Syariah (DSN-MUI):
                  </label>
                  <select
                    id="rule-contract-select"
                    value={shariaContract}
                    onChange={(e) =>
                      setShariaContract(
                        e.target.value as 'Wakalah bil Ujrah' | 'Hibah / Tabarru'
                      )
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Hibah / Tabarru">Hibah / Tabarru&apos;</option>
                    <option value="Wakalah bil Ujrah">Wakalah bil Ujrah</option>
                  </select>
                </div>
              </div>

              {/* Specific Beneficiary Masjid Accounts Multi-Select */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      Pilih Rekening Masjid Penerima ({selectedAccountIds.length} dipilih):
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Centang satu atau lebih rekening masjid tujuan, atau tambahkan rekening baru.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setIsAddingAccount((v) => !v);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Rekening Baru</span>
                  </button>
                </div>

                {isAddingAccount && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-emerald-500/30 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <input
                        type="text"
                        value={newMasjidName}
                        onChange={(e) => setNewMasjidName(e.target.value)}
                        placeholder="Nama Masjid"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#121215] text-slate-900 dark:text-white text-xs"
                      />
                      <select
                        value={newBankName}
                        onChange={(e) => setNewBankName(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#121215] text-slate-900 dark:text-white text-xs"
                      >
                        {SYARIAH_BANKS.map((bank) => (
                          <option key={bank.code} value={bank.name}>
                            {bank.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={newAccountNumber}
                        onChange={(e) => setNewAccountNumber(e.target.value)}
                        placeholder="Nomor Rekening"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#121215] text-slate-900 dark:text-white font-mono text-xs"
                      />
                      <input
                        type="text"
                        value={newAccountHolder}
                        onChange={(e) => setNewAccountHolder(e.target.value)}
                        placeholder="Atas Nama Rekening"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#121215] text-slate-900 dark:text-white text-xs"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingAccount(false)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-500"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveNewBeneficiaryAccount}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                      >
                        Simpan & Pilih Rekening
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {accounts.map((acc) => {
                    const isChecked = selectedAccountIds.includes(acc.id);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => toggleAccountSelection(acc.id)}
                        className={`p-3 rounded-xl border text-left transition-colors flex items-start gap-2.5 ${
                          isChecked
                            ? 'border-emerald-500 bg-emerald-500/[0.08]'
                            : 'border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] hover:border-emerald-500/40'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-sm border flex items-center justify-center mt-0.5 shrink-0 ${
                            isChecked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 dark:border-white/20 bg-white dark:bg-[#121215]'
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3" />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {acc.masjidName}
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono tabular-nums truncate">
                            {acc.bankName} · {acc.accountNumber}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            a.n. {acc.accountHolder}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Notes */}
              <div className="space-y-1.5">
                <label
                  htmlFor="rule-notes-input"
                  className="text-xs font-bold text-slate-800 dark:text-slate-200 block"
                >
                  Catatan Audit / Instruksi DKM (Opsional):
                </label>
                <input
                  id="rule-notes-input"
                  type="text"
                  value={ruleNotes}
                  onChange={(e) => setRuleNotes(e.target.value)}
                  placeholder="Contoh: Prioritas pembayaran listrik & air wudhu bulanan masjid"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Live Transfer Summary Preview */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span>Total Transfer per Siklus</span>
                  <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {selectedAccountIds.length} Rekening × Rp{' '}
                    {amountPerAccount.toLocaleString('id-ID')} = Rp{' '}
                    {modalTotalCycle.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span>Jadwal Eksekusi Pertama</span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatScheduleDateLabel(modalPreviewNextDate)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>
                    Setiap eksekusi otomatis tercatat di buku kas audit DSN-MUI & SNAP-BI Syariah.
                  </span>
                </div>
              </div>

              {isOffline && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
                  <WifiOff className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>
                    Anda sedang offline: jadwal tersimpan lokal, dan eksekusi manual akan masuk ke antrean IndexedDB.
                  </span>
                </div>
              )}

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setIsRuleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-white/[0.05]"
                >
                  Batal
                </button>
                <button
                  id="save-recurring-transfer-rule-btn"
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5"
                >
                  <span>{editingRuleId ? 'Simpan Perubahan' : 'Aktifkan Transfer Otomatis'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
