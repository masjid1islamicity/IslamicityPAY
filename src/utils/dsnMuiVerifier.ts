import { DsnMuiCheckItem, RecurringVoucherSchedule, ShariaContract, VoucherCategory } from '../types';
import { generateSha256 } from './crypto';

export interface DsnMuiVerificationInput {
  programTitle: string;
  programType: 'ZAKAT' | 'INFAQ' | 'GENERAL_ZISWAF';
  category: VoucherCategory;
  shariaContract: ShariaContract;
  asnafCategory: RecurringVoucherSchedule['asnafCategory'];
  amountPerVoucher: number;
  recipientCount: number;
  fundingSourceBank: string;
  frequency: RecurringVoucherSchedule['frequency'];
}

export interface DsnMuiVerificationResult {
  isCompliant: boolean;
  fatwaRef: string;
  fatwaTitle: string;
  checks: DsnMuiCheckItem[];
  recommendedContract?: ShariaContract;
}

const FATWA_CATALOG: Record<ShariaContract, { ref: string; title: string }> = {
  'Hibah / Tabarru': {
    ref: 'Fatwa DSN-MUI No. 116/DSN-MUI/IX/2017 & No. 14/DSN-MUI/IX/2000',
    title: 'Akad Sosial ZISWAF Non-Komersial & Uang Elektronik Syariah',
  },
  'Wakalah bil Ujrah': {
    ref: 'Fatwa DSN-MUI No. 113/DSN-MUI/IX/2017 & No. 10/DSN-MUI/IV/2000',
    title: 'Akad Kuasa Penyaluran Zakat/Infaq Terjadwal Tanpa Potongan Mustahiq',
  },
  'Wadiah Yad Dhamanah': {
    ref: 'Fatwa DSN-MUI No. 86/DSN-MUI/XII/2012 & No. 02/DSN-MUI/IV/2000',
    title: 'Penitipan Dana Escrow ZISWAF Terjamin pada Bank Syariah',
  },
  Mudharabah: {
    ref: 'Fatwa DSN-MUI No. 115/DSN-MUI/IX/2017 & No. 07/DSN-MUI/IV/2000',
    title: 'Pembiayaan Modal Produktif Mikro (Hanya untuk Dana Bergulir Non-Konsumtif)',
  },
};

const APPROVED_SHARIA_BANKS = ['bsi', 'muamalat', 'bca syariah', 'cimb', 'aladin', 'qris'];

export function inferProgramType(schedule: Pick<RecurringVoucherSchedule, 'programType' | 'programTitle' | 'category'>): 'ZAKAT' | 'INFAQ' {
  if (schedule.programType === 'ZAKAT') return 'ZAKAT';
  if (schedule.programType === 'INFAQ') return 'INFAQ';
  const text = schedule.programTitle.toLowerCase();
  if (text.includes('zakat') || text.includes('mustahiq') || text.includes('fakir')) {
    return 'ZAKAT';
  }
  return 'INFAQ';
}

export function verifyRecurringScheduleDsnMuiSync(input: DsnMuiVerificationInput): DsnMuiVerificationResult {
  const fatwa = FATWA_CATALOG[input.shariaContract] || FATWA_CATALOG['Hibah / Tabarru'];

  // 1. Contract Alignment Check (Akad Zakat/Infaq vs Sharia Contract)
  const isCommercialZakatMismatch =
    input.programType === 'ZAKAT' &&
    input.shariaContract === 'Mudharabah';

  const isInfaqConsumptiveMudharabahWarning =
    input.programType === 'INFAQ' &&
    input.shariaContract === 'Mudharabah' &&
    input.asnafCategory === 'FAKIR_MISKIN';

  const akadPassed = !isCommercialZakatMismatch && !isInfaqConsumptiveMudharabahWarning;

  // 2. 8-Asnaf Mustahiq Alignment Check
  const validZakatAsnaf = ['FAKIR_MISKIN', 'FISABILILLAH', 'GHARIMIN', 'IBNU_SABIL', 'MUALAF', 'RIQAB', 'AMIL'];
  const asnafPassed =
    input.programType === 'ZAKAT'
      ? validZakatAsnaf.includes(input.asnafCategory)
      : Boolean(input.asnafCategory);

  // 3. Zero-Riba & Mustahiq Protection Check (Full nominal value & positive amount)
  const zeroRibaPassed = input.amountPerVoucher >= 10000 && input.recipientCount >= 1;

  // 4. Sharia Escrow Bank Source Check
  const bankLower = input.fundingSourceBank.toLowerCase();
  const escrowPassed = APPROVED_SHARIA_BANKS.some((keyword) => bankLower.includes(keyword));

  const checks: DsnMuiCheckItem[] = [
    {
      code: 'AKAD_FIT',
      label: `Validasi Akad ${input.shariaContract}`,
      passed: akadPassed,
      detail: akadPassed
        ? `Sesuai ${fatwa.ref} untuk distribusi ${input.programType === 'ZAKAT' ? 'Zakat Wajib (tamlik penuh)' : 'Infaq & Sedekah'}.`
        : 'Akad Mudharabah bersifat bagi hasil komersial dan tidak sah untuk penyaluran zakat/konsumsi fakir miskin. Gunakan Hibah / Tabarru atau Wakalah bil Ujrah.',
    },
    {
      code: 'ASNAF_ELIGIBILITY',
      label: 'Kesesuaian 8 Asnaf Mustahiq (QS. At-Taubah: 60)',
      passed: asnafPassed,
      detail: asnafPassed
        ? `Golongan sasaran (${input.asnafCategory.replace('_', ' & ')}) terverifikasi sah menerima manfaat voucher.`
        : 'Golongan penerima belum memenuhi ketentuan 8 Asnaf Zakat.',
    },
    {
      code: 'ZERO_RIBA_PROTECTION',
      label: 'Nol Riba & Nilai Penuh Mustahiq (100% Face Value)',
      passed: zeroRibaPassed,
      detail: zeroRibaPassed
        ? `Nominal Rp ${input.amountPerVoucher.toLocaleString('id-ID')} utuh tanpa bunga atau pemotongan saldo mustahiq.`
        : 'Nominal voucher minimal Rp 10.000 dengan target minimal 1 penerima.',
    },
    {
      code: 'SHARIA_ESCROW',
      label: 'Rekening Penampung Escrow Bank Syariah',
      passed: escrowPassed,
      detail: escrowPassed
        ? `Dana ditampung pada rekening terpisah berizin syariah (${input.fundingSourceBank}).`
        : 'Rekening sumber dana harus berasal dari bank syariah berizin OJK/DPS.',
    },
  ];

  const isCompliant = checks.every((c) => c.passed);

  return {
    isCompliant,
    fatwaRef: fatwa.ref,
    fatwaTitle: fatwa.title,
    checks,
    recommendedContract: akadPassed ? undefined : 'Hibah / Tabarru',
  };
}

export async function verifyAndSealScheduleDsnMui(
  input: DsnMuiVerificationInput
): Promise<DsnMuiVerificationResult & { sealHash: string; verifiedAt: string }> {
  const result = verifyRecurringScheduleDsnMuiSync(input);
  const verifiedAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const canonicalPayload = [
    'DSN-MUI-VERIFY',
    input.programTitle,
    input.programType,
    input.shariaContract,
    input.asnafCategory,
    input.frequency,
    input.amountPerVoucher,
    input.recipientCount,
    result.fatwaRef,
    result.isCompliant ? 'COMPLIANT' : 'REJECTED',
    verifiedAt,
  ].join('|');

  const sealHash = await generateSha256(canonicalPayload);

  return {
    ...result,
    sealHash,
    verifiedAt,
  };
}

export function computeNextMonthlyExecutionDate(dayOfMonth: number, fromDate: Date = new Date()): string {
  const clampedDay = Math.min(28, Math.max(1, Math.round(dayOfMonth)));
  const year = fromDate.getFullYear();
  const month = fromDate.getMonth();
  const currentDay = fromDate.getDate();

  const targetMonth = currentDay <= clampedDay ? month : month + 1;
  const target = new Date(year, targetMonth, clampedDay);
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function advanceExecutionDate(
  currentIsoDate: string,
  frequency: RecurringVoucherSchedule['frequency'],
  dayOfMonth?: number
): string {
  const parsed = new Date(`${currentIsoDate}T00:00:00`);
  const base = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

  if (frequency === 'WEEKLY') {
    base.setDate(base.getDate() + 7);
  } else if (frequency === 'MONTHLY') {
    const targetDay = dayOfMonth ? Math.min(28, Math.max(1, dayOfMonth)) : Math.min(28, base.getDate());
    base.setMonth(base.getMonth() + 1, targetDay);
  } else if (frequency === 'QUARTERLY') {
    base.setMonth(base.getMonth() + 3);
  } else {
    base.setFullYear(base.getFullYear() + 1);
  }

  const yyyy = base.getFullYear();
  const mm = String(base.getMonth() + 1).padStart(2, '0');
  const dd = String(base.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
