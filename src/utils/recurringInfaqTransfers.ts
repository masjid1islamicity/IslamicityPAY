export type RecurringTransferFrequency = 'WEEKLY' | 'MONTHLY';
export type RecurringTransferStatus = 'ACTIVE' | 'PAUSED';

export interface BeneficiaryMasjidAccount {
  id: string;
  masjidId: string;
  masjidName: string;
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountHolder: string;
  location: string;
  isDefaultPartner?: boolean;
}

export interface RecurringInfaqTransferRule {
  id: string;
  ruleTitle: string;
  beneficiaryAccountIds: string[];
  allocationId: string;
  allocationTitle: string;
  amountPerAccount: number;
  frequency: RecurringTransferFrequency;
  dayOfWeek: number; // 0 (Minggu) .. 6 (Sabtu), default 5 (Jumat)
  dayOfMonth: number; // 1 .. 28
  nextRunDate: string; // YYYY-MM-DD
  lastRunDate?: string;
  status: RecurringTransferStatus;
  executionsCount: number;
  totalTransferred: number;
  shariaContract: 'Wakalah bil Ujrah' | 'Hibah / Tabarru';
  notes?: string;
  createdAt: string;
}

const ACCOUNTS_STORAGE_KEY = 'smart_masjidpay_beneficiary_accounts_v1';
const RULES_STORAGE_KEY = 'smart_masjidpay_admin_recurring_transfers_v1';

export const DAY_OF_WEEK_LABELS: { value: number; label: string; short: string }[] = [
  { value: 5, label: 'Setiap Jumat (Jumat Berkah)', short: 'Jumat' },
  { value: 1, label: 'Setiap Senin', short: 'Senin' },
  { value: 2, label: 'Setiap Selasa', short: 'Selasa' },
  { value: 3, label: 'Setiap Rabu', short: 'Rabu' },
  { value: 4, label: 'Setiap Kamis', short: 'Kamis' },
  { value: 6, label: 'Setiap Sabtu', short: 'Sabtu' },
  { value: 0, label: 'Setiap Ahad / Minggu', short: 'Ahad' },
];

export const DEFAULT_BENEFICIARY_MASJID_ACCOUNTS: BeneficiaryMasjidAccount[] = [
  {
    id: 'acc-msj-01',
    masjidId: 'msj-01',
    masjidName: 'Masjid Raya IslamiCity Hub',
    bankName: 'Bank Syariah Indonesia (BSI)',
    bankCode: 'BSI_SYARIAH',
    accountNumber: '7189023411',
    accountHolder: 'DKM Masjid Raya IslamiCity Hub',
    location: 'Kawasan Finansial Syariah Terpadu',
    isDefaultPartner: true,
  },
  {
    id: 'acc-msj-02',
    masjidId: 'msj-02',
    masjidName: 'Masjid Al-Falah & Koperasi Berkah',
    bankName: 'Bank Muamalat Indonesia',
    bankCode: 'MUAMALAT',
    accountNumber: '3010098422',
    accountHolder: 'Yayasan & DKM Masjid Al-Falah',
    location: 'Kecamatan Sukamaju, Bandung Timur',
    isDefaultPartner: true,
  },
  {
    id: 'acc-msj-03',
    masjidId: 'msj-03',
    masjidName: 'Masjid Jami Al-Muhajirin',
    bankName: 'Bank Mega Syariah',
    bankCode: 'MEGA_SYARIAH',
    accountNumber: '2008114579',
    accountHolder: 'Takmir Masjid Jami Al-Muhajirin',
    location: 'Perumahan Graha Syariah Asri',
    isDefaultPartner: true,
  },
  {
    id: 'acc-msj-04',
    masjidId: 'msj-04',
    masjidName: 'Masjid Nurul Iman Kampung Berdaya',
    bankName: 'BCA Syariah',
    bankCode: 'BCA_SYARIAH',
    accountNumber: '0450112980',
    accountHolder: 'Kas Infaq Masjid Nurul Iman',
    location: 'Kabupaten Sleman, DIY',
    isDefaultPartner: true,
  },
];

export function computeNextRunDateIso(
  frequency: RecurringTransferFrequency,
  dayOfWeek: number,
  dayOfMonth: number,
  fromDate: Date = new Date()
): string {
  const base = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());

  if (frequency === 'WEEKLY') {
    const currentDay = base.getDay();
    let delta = (dayOfWeek - currentDay + 7) % 7;
    if (delta === 0) delta = 7;
    base.setDate(base.getDate() + delta);
  } else {
    const safeDay = Math.min(28, Math.max(1, Math.round(dayOfMonth)));
    const candidate = new Date(base.getFullYear(), base.getMonth(), safeDay);
    if (candidate.getTime() <= base.getTime()) {
      candidate.setMonth(candidate.getMonth() + 1);
    }
    return toIsoDate(candidate);
  }

  return toIsoDate(base);
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatScheduleDateLabel(isoDate: string): string {
  if (!isoDate) return '-';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getDayOfWeekLabel(dayOfWeek: number): string {
  return DAY_OF_WEEK_LABELS.find((d) => d.value === dayOfWeek)?.short || 'Jumat';
}

const getDefaultRules = (): RecurringInfaqTransferRule[] => [
  {
    id: 'rec-infaq-01',
    ruleTitle: 'Distribusi Infaq Jumat Berkah Operasional Masjid',
    beneficiaryAccountIds: ['acc-msj-01', 'acc-msj-02'],
    allocationId: 'operasional',
    allocationTitle: 'Operasional & Tagihan Listrik Masjid',
    amountPerAccount: 250000,
    frequency: 'WEEKLY',
    dayOfWeek: 5,
    dayOfMonth: 1,
    nextRunDate: computeNextRunDateIso('WEEKLY', 5, 1),
    lastRunDate: '2026-11-13',
    status: 'ACTIVE',
    executionsCount: 4,
    totalTransferred: 2000000,
    shariaContract: 'Hibah / Tabarru',
    notes: 'Transfer otomatis kas infaq mingguan setiap Jumat pagi via SNAP-BI Syariah.',
    createdAt: '2026-10-16T08:00:00.000Z',
  },
  {
    id: 'rec-infaq-02',
    ruleTitle: 'Santunan Bulanan Yatim & Dhuafa Mitra Masjid',
    beneficiaryAccountIds: ['acc-msj-03', 'acc-msj-04'],
    allocationId: 'yatim_dhuafa',
    allocationTitle: 'Santunan Yatim & Sembako Dhuafa',
    amountPerAccount: 500000,
    frequency: 'MONTHLY',
    dayOfWeek: 5,
    dayOfMonth: 1,
    nextRunDate: computeNextRunDateIso('MONTHLY', 5, 1),
    lastRunDate: '2026-11-01',
    status: 'ACTIVE',
    executionsCount: 2,
    totalTransferred: 2000000,
    shariaContract: 'Wakalah bil Ujrah',
    notes: 'Penyaluran rutin awal bulan ke rekening takmir & yayasan masjid binaan.',
    createdAt: '2026-09-25T09:30:00.000Z',
  },
];

export function loadBeneficiaryAccounts(): BeneficiaryMasjidAccount[] {
  if (typeof window === 'undefined') return DEFAULT_BENEFICIARY_MASJID_ACCOUNTS;
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return DEFAULT_BENEFICIARY_MASJID_ACCOUNTS;
    const parsed = JSON.parse(raw) as BeneficiaryMasjidAccount[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return DEFAULT_BENEFICIARY_MASJID_ACCOUNTS;
  } catch {
    return DEFAULT_BENEFICIARY_MASJID_ACCOUNTS;
  }
}

export function saveBeneficiaryAccounts(accounts: BeneficiaryMasjidAccount[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage restriction errors
  }
}

export function loadRecurringTransferRules(): RecurringInfaqTransferRule[] {
  if (typeof window === 'undefined') return getDefaultRules();
  try {
    const raw = window.localStorage.getItem(RULES_STORAGE_KEY);
    if (!raw) return getDefaultRules();
    const parsed = JSON.parse(raw) as RecurringInfaqTransferRule[];
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return getDefaultRules();
  } catch {
    return getDefaultRules();
  }
}

export function saveRecurringTransferRules(rules: RecurringInfaqTransferRule[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // Ignore storage restriction errors
  }
}
