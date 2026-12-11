import React, { useMemo, useState } from 'react';
import {
  Calculator,
  TrendingUp,
  Leaf,
  Trees,
  FileCheck2,
  Coins,
  RotateCcw,
  Copy,
  Check,
} from 'lucide-react';
import { Language } from '../types';
import { sounds } from '../utils/soundEffects';

interface SdgImpactCalculatorProps {
  currentLang: Language;
  defaultVoucherCount?: number;
  onShowToast?: (message: string) => void;
}

interface SimulationPreset {
  id: string;
  label: string;
  voucherCount: number;
  avgVoucherValue: number;
  multiplier: number;
  sheetsPerVoucher: number;
  includeMasjidInfaq: boolean;
}

const SIMULATION_PRESETS: SimulationPreset[] = [
  {
    id: 'umkm_event',
    label: 'Event UMKM Halal (500)',
    voucherCount: 500,
    avgVoucherValue: 100000,
    multiplier: 2.4,
    sheetsPerVoucher: 4,
    includeMasjidInfaq: true,
  },
  {
    id: 'ibo_franchise',
    label: 'Jaringan IBO HalalCity (2.500)',
    voucherCount: 2500,
    avgVoucherValue: 250000,
    multiplier: 2.8,
    sheetsPerVoucher: 5,
    includeMasjidInfaq: true,
  },
  {
    id: 'pegadaian_haji',
    label: 'Haji & e-KYC Amanah (1.000)',
    voucherCount: 1000,
    avgVoucherValue: 500000,
    multiplier: 3.1,
    sheetsPerVoucher: 10,
    includeMasjidInfaq: true,
  },
  {
    id: 'ziswaf_national',
    label: 'Skala Nasional ZISWAF (10.000)',
    voucherCount: 10000,
    avgVoucherValue: 150000,
    multiplier: 2.6,
    sheetsPerVoucher: 6,
    includeMasjidInfaq: true,
  },
];

// Transparent environmental conversion constants for paperless brochure/e-KYC vouchers:
// ~5 g paper per sheet -> ~4.64 g CO2e paper/ink footprint + ~8.5 g CO2e physical distribution avoided per kit
const CO2E_GRAMS_PER_SHEET = 4.64;
const CO2E_GRAMS_LOGISTICS_PER_VOUCHER = 8.5;
const PAPER_GRAMS_PER_SHEET = 5;
const SHEETS_PER_TREE = 8333;
const ADMIN_INFAQ_FEE_IDR = 1500;

const formatIdr = (value: number): string =>
  `Rp ${Math.round(value).toLocaleString('id-ID')}`;

export const SdgImpactCalculator: React.FC<SdgImpactCalculatorProps> = ({
  currentLang,
  defaultVoucherCount = 2500,
  onShowToast,
}) => {
  const [voucherCount, setVoucherCount] = useState<number>(
    Math.max(500, defaultVoucherCount)
  );
  const [avgVoucherValue, setAvgVoucherValue] = useState<number>(250000);
  const [multiplier, setMultiplier] = useState<number>(2.6);
  const [sheetsPerVoucher, setSheetsPerVoucher] = useState<number>(6);
  const [includeMasjidInfaq, setIncludeMasjidInfaq] = useState<boolean>(true);
  const [activePresetId, setActivePresetId] = useState<string>('ibo_franchise');
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  const results = useMemo(() => {
    const principalVolume = voucherCount * avgVoucherValue;
    const totalEconomicVelocity = Math.round(principalVolume * multiplier);
    const economicUplift = Math.max(0, totalEconomicVelocity - principalVolume);

    const totalSheetsSaved = voucherCount * sheetsPerVoucher;
    const paperWeightKg = (totalSheetsSaved * PAPER_GRAMS_PER_SHEET) / 1000;
    const treesSaved = totalSheetsSaved / SHEETS_PER_TREE;

    const totalCo2eGrams =
      totalSheetsSaved * CO2E_GRAMS_PER_SHEET +
      voucherCount * CO2E_GRAMS_LOGISTICS_PER_VOUCHER;
    const totalCo2eKg = totalCo2eGrams / 1000;
    const totalCo2eTons = totalCo2eKg / 1000;

    const masjidInfaqGenerated = includeMasjidInfaq
      ? voucherCount * ADMIN_INFAQ_FEE_IDR
      : 0;

    // Estimated printing + courier cost avoided (~Rp 1.850 base kit + Rp 350/sheet)
    const paperPrintingCostSavedIdr =
      voucherCount * (1850 + sheetsPerVoucher * 350);

    const upliftSharePct =
      totalEconomicVelocity > 0
        ? (principalVolume / totalEconomicVelocity) * 100
        : 0;

    return {
      principalVolume,
      totalEconomicVelocity,
      economicUplift,
      totalSheetsSaved,
      paperWeightKg,
      treesSaved,
      totalCo2eKg,
      totalCo2eTons,
      masjidInfaqGenerated,
      paperPrintingCostSavedIdr,
      upliftSharePct,
    };
  }, [
    voucherCount,
    avgVoucherValue,
    multiplier,
    sheetsPerVoucher,
    includeMasjidInfaq,
  ]);

  const applyPreset = (preset: SimulationPreset) => {
    sounds.playClick();
    setActivePresetId(preset.id);
    setVoucherCount(preset.voucherCount);
    setAvgVoucherValue(preset.avgVoucherValue);
    setMultiplier(preset.multiplier);
    setSheetsPerVoucher(preset.sheetsPerVoucher);
    setIncludeMasjidInfaq(preset.includeMasjidInfaq);
  };

  const handleReset = () => {
    sounds.playClick();
    applyPreset(SIMULATION_PRESETS[1]);
    onShowToast?.('Parameter kalkulator SDG dikembalikan ke skenario standar.');
  };

  const handleCopyResults = async () => {
    sounds.playClick();
    const text = `SIMULASI DAMPAK SDGs ISLAMICITYPAY
- Volume Penerbitan: ${voucherCount.toLocaleString('id-ID')} Micro-Voucher Digital @ ${formatIdr(avgVoucherValue)}
- Modal Pokok Beredar: ${formatIdr(results.principalVolume)}
- Total Perputaran Ekonomi UMKM Halal (${multiplier.toFixed(1)}x): ${formatIdr(results.totalEconomicVelocity)} (Uplift +${formatIdr(results.economicUplift)})
- Penghematan Kertas & Berkas e-KYC: ${results.totalSheetsSaved.toLocaleString('id-ID')} lembar (${results.paperWeightKg.toFixed(1)} kg · ~${results.treesSaved.toFixed(2)} pohon)
- Estimasi Carbon Offset Paperless: ${results.totalCo2eKg.toFixed(1)} kg CO2e (${results.totalCo2eTons.toFixed(3)} ton CO2e)
- Efisiensi Biaya Cetak & Kurir: ${formatIdr(results.paperPrintingCostSavedIdr)}
- Konversi Infaq Kas Masjid (Smart MasjidPay): ${formatIdr(results.masjidInfaqGenerated)}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      onShowToast?.('Hasil simulasi dampak SDGs & Carbon Offset disalin ke clipboard.');
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      onShowToast?.('Gagal menyalin otomatis hasil simulasi.');
    }
  };

  const headingCopy = useMemo(() => {
    if (currentLang === 'en') {
      return {
        title: 'Interactive SDG Economic Uplift & Carbon Offset Simulator',
        subtitle:
          'Model closed-loop halal MSME economic multiplier alongside paperless voucher & e-KYC carbon savings',
      };
    }
    if (currentLang === 'ar') {
      return {
        title: 'محاكي الأثر الاقتصادي وخفض الكربون لأهداف التنمية المستدامة',
        subtitle:
          'احسب المضاعف الاقتصادي للمشاريع الحلال وتوفير الانبعاثات الكربونية عبر القسائم الرقمية',
      };
    }
    return {
      title: 'Kalkulator Simulasi Dampak SDGs (Ekonomi UMKM & Carbon Offset)',
      subtitle:
        'Simulasikan efek pengganda ekonomi mikro-voucher halal sekaligus pengurangan emisi karbon dari penerbitan tanpa kertas',
    };
  }, [currentLang]);

  return (
    <section
      id="sdg-impact-calculator"
      className="rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] p-5 sm:p-6 shadow-sm space-y-5"
    >
      {/* Header & Scenario Presets */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-white/[0.06]">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <Calculator className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              {headingCopy.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {headingCopy.subtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {SIMULATION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                activePresetId === preset.id
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-50 dark:bg-[#18181D] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Left Parameter Controls / Right Live Simulation Outputs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 5 cols: Interactive Sliders & Controls */}
        <div className="lg:col-span-5 p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200/80 dark:border-white/[0.08] flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {/* Control 1: Voucher Count */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="sdg-calc-voucher-count"
                  className="font-semibold text-slate-700 dark:text-slate-200"
                >
                  Jumlah Micro-Voucher Digital
                </label>
                <span className="font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                  {voucherCount.toLocaleString('id-ID')} lembar
                </span>
              </div>
              <input
                id="sdg-calc-voucher-count"
                type="range"
                min={100}
                max={25000}
                step={100}
                value={voucherCount}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setVoucherCount(Number(e.target.value));
                }}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>100</span>
                <span>12.500</span>
                <span>25.000</span>
              </div>
            </div>

            {/* Control 2: Average Face Value */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="sdg-calc-voucher-value"
                  className="font-semibold text-slate-700 dark:text-slate-200"
                >
                  Nominal Rata-Rata per Voucher
                </label>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {formatIdr(avgVoucherValue)}
                </span>
              </div>
              <input
                id="sdg-calc-voucher-value"
                type="range"
                min={25000}
                max={1000000}
                step={25000}
                value={avgVoucherValue}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setAvgVoucherValue(Number(e.target.value));
                }}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>Rp 25rb</span>
                <span>VH Rp 500rb</span>
                <span>Rp 1Jt</span>
              </div>
            </div>

            {/* Control 3: Economic Velocity Multiplier */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="sdg-calc-multiplier"
                  className="font-semibold text-slate-700 dark:text-slate-200"
                >
                  Pengganda Sirkulasi UMKM (SDG 1 &amp; 8)
                </label>
                <span className="font-mono tabular-nums font-bold text-teal-600 dark:text-teal-400">
                  {multiplier.toFixed(1)}x putaran
                </span>
              </div>
              <input
                id="sdg-calc-multiplier"
                type="range"
                min={1.4}
                max={3.5}
                step={0.1}
                value={multiplier}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setMultiplier(Number(e.target.value));
                }}
                className="w-full accent-teal-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>1.4x (Langsung)</span>
                <span>2.5x (IBO Halal)</span>
                <span>3.5x (Rantai Pasok)</span>
              </div>
            </div>

            {/* Control 4: Paper & Brochure Sheets Replaced */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="sdg-calc-sheets"
                  className="font-semibold text-slate-700 dark:text-slate-200"
                >
                  Kertas / Berkas e-KYC Digantikan (SDG 12)
                </label>
                <span className="font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                  {sheetsPerVoucher} lbr / voucher
                </span>
              </div>
              <input
                id="sdg-calc-sheets"
                type="range"
                min={2}
                max={12}
                step={1}
                value={sheetsPerVoucher}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setSheetsPerVoucher(Number(e.target.value));
                }}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>2 lbr (Kupon)</span>
                <span>6 lbr (Brosur)</span>
                <span>12 lbr (+KTP/KK/Slip)</span>
              </div>
            </div>

            {/* Toggle: Smart MasjidPay Admin Fee Conversion */}
            <label className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-white/[0.06] cursor-pointer text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                Konversi Admin Fee Rp 1.500 → Infaq Masjid
              </span>
              <input
                id="sdg-calc-infaq-toggle"
                type="checkbox"
                checked={includeMasjidInfaq}
                onChange={(e) => {
                  sounds.playToggle();
                  setActivePresetId('custom');
                  setIncludeMasjidInfaq(e.target.checked);
                }}
                className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
              />
            </label>
          </div>

          <div className="pt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              id="sdg-calc-copy-btn"
              type="button"
              onClick={() => void handleCopyResults()}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Hasil Simulasi</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right 7 cols: Real-Time Economic Uplift & Carbon Offset Readout */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
          {/* Top 2 Dominant Impact Panels */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Economic Uplift Card */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200/80 dark:border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold">Total Perputaran Ekonomi Halal</span>
                <TrendingUp className="w-4 h-4 text-emerald-500 shrink-0" />
              </div>

              <div>
                <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatIdr(results.totalEconomicVelocity)}
                </div>
                <div className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                  +{formatIdr(results.economicUplift)} nilai tambah ekonomi UMKM
                </div>
              </div>

              {/* Clean Ratio Bar: Principal vs Uplift */}
              <div className="space-y-1.5 pt-1">
                <svg
                  viewBox="0 0 100 4"
                  preserveAspectRatio="none"
                  className="h-2 w-full rounded-full overflow-hidden block"
                  aria-label="Rasio modal pokok dibanding uplift ekonomi UMKM"
                >
                  <rect x="0" y="0" width="100" height="4" className="fill-emerald-500" />
                  <rect
                    x="0"
                    y="0"
                    width={Math.min(100, Math.max(0, results.upliftSharePct))}
                    height="4"
                    className="fill-slate-400 dark:fill-slate-500 transition-all duration-200"
                  />
                </svg>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  <span>Pokok: {formatIdr(results.principalVolume)}</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    Uplift {multiplier.toFixed(1)}x
                  </span>
                </div>
              </div>
            </div>

            {/* Carbon Offset Card */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200/80 dark:border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold">Carbon Offset Penerbitan Paperless</span>
                <Leaf className="w-4 h-4 text-emerald-500 shrink-0" />
              </div>

              <div>
                <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  {results.totalCo2eKg >= 1000
                    ? `${results.totalCo2eTons.toFixed(2)} ton CO₂e`
                    : `${results.totalCo2eKg.toFixed(1)} kg CO₂e`}
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 mt-0.5">
                  {results.totalSheetsSaved.toLocaleString('id-ID')} lembar kertas terhindarkan
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-white/[0.06] flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Trees className="w-3.5 h-3.5 text-emerald-500" />
                  Setara serapan pohon:
                </span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  ~{results.treesSaved.toFixed(2)} pohon
                </span>
              </div>
            </div>
          </div>

          {/* Bottom 3 Secondary Environmental & Social Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200/80 dark:border-white/[0.06] space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>Massa Limbah Kertas</span>
                <FileCheck2 className="w-3.5 h-3.5 text-teal-500" />
              </div>
              <div className="text-base font-black font-mono tabular-nums text-slate-900 dark:text-white">
                {results.paperWeightKg.toFixed(1)} kg
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Kupon fisik &amp; copy e-KYC
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200/80 dark:border-white/[0.06] space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>Efisiensi Biaya Cetak</span>
                <Coins className="w-3.5 h-3.5 text-amber-500" />
              </div>
              <div className="text-base font-black font-mono tabular-nums text-slate-900 dark:text-white">
                {formatIdr(results.paperPrintingCostSavedIdr)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Hemat cetak &amp; distribusi
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200/80 dark:border-white/[0.06] space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>Infaq Masjid (100% Fee)</span>
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              </div>
              <div className="text-base font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatIdr(results.masjidInfaqGenerated)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {includeMasjidInfaq ? 'Rp 1.500 × volume voucher' : 'Konversi nonaktif'}
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2 pt-1">
            <span>
              Metodologi: {CO2E_GRAMS_PER_SHEET}g CO₂e/lembar kertas (produksi + cetak) &amp; {CO2E_GRAMS_LOGISTICS_PER_VOUCHER}g CO₂e logistik distribusi per voucher.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
