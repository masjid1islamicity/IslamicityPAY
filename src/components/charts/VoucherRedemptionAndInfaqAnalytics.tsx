import React, { useMemo, useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import {
  Activity,
  BarChart3,
  TrendingUp,
  HeartHandshake,
  Ticket,
  Coins,
  ArrowUpRight,
  Clock,
  Calendar,
} from 'lucide-react';
import { Voucher, Transaction, Language } from '../../types';
import { sounds } from '../../utils/soundEffects';
import { loadRecurringTransferRules } from '../../utils/recurringInfaqTransfers';

interface VoucherRedemptionAndInfaqAnalyticsProps {
  currentLang: Language;
  vouchers: Voucher[];
  transactions: Transaction[];
  onOpenRedeemModal?: () => void;
  onOpenSmartMasjidPay?: () => void;
}

type TimeWindow = 'intraday' | '7d';
type RedemptionMetric = 'volume' | 'count';
type InfaqViewMode = 'breakdown' | 'target';

interface RedemptionPoint {
  slot: string;
  volume: number;
  count: number;
  targetVolume: number;
  targetCount: number;
  avgTicket: number;
  topChannel: string;
}

interface InfaqMonthPoint {
  month: string;
  masjidOps: number;
  ziswafProductive: number;
  ujrahInfaq: number;
  totalDistributed: number;
  monthlyTarget: number;
  achievementPct: number;
}

interface CustomTooltipPayloadItem<T> {
  payload?: T;
  name?: string;
  value?: number;
  color?: string;
}

interface CustomTooltipProps<T> {
  active?: boolean;
  payload?: CustomTooltipPayloadItem<T>[];
  label?: string;
}

const formatCompactIdr = (value: number): string => {
  if (value >= 1_000_000_000) return `Rp ${(value / 1_000_000_000).toFixed(1)}M`;
  if (value >= 1_000_000) return `Rp ${(value / 1_000_000).toFixed(1)}Jt`;
  if (value >= 1_000) return `Rp ${(value / 1_000).toFixed(0)}rb`;
  return `Rp ${value.toLocaleString('id-ID')}`;
};

const formatFullIdr = (value: number): string =>
  `Rp ${Math.round(value).toLocaleString('id-ID')}`;

const RedemptionCustomTooltip: React.FC<
  CustomTooltipProps<RedemptionPoint> & { metric: RedemptionMetric }
> = ({ active, payload, metric }) => {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }
  const point = payload[0].payload;

  return (
    <div className="p-3 rounded-xl bg-white dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.12] shadow-xl text-xs min-w-[210px] space-y-2">
      <div className="flex items-center justify-between gap-3 pb-1.5 border-b border-slate-100 dark:border-white/[0.08]">
        <span className="font-bold text-slate-900 dark:text-white">{point.slot}</span>
        <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
          {point.topChannel}
        </span>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">
            {metric === 'volume' ? 'Volume Penebusan' : 'Jumlah Penebusan'}
          </span>
          <span className="font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
            {metric === 'volume' ? formatFullIdr(point.volume) : `${point.count} Tx`}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">
            {metric === 'volume' ? 'Frekuensi Transaksi' : 'Nominal Terserap'}
          </span>
          <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
            {metric === 'volume' ? `${point.count} Tx` : formatFullIdr(point.volume)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Rerata Tiket</span>
          <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-300">
            {formatFullIdr(point.avgTicket)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100 dark:border-white/[0.06]">
          <span className="text-slate-500 dark:text-slate-400">Proyeksi Baseline</span>
          <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400 font-semibold">
            {metric === 'volume' ? formatFullIdr(point.targetVolume) : `${point.targetCount} Tx`}
          </span>
        </div>
      </div>
    </div>
  );
};

const InfaqCustomTooltip: React.FC<
  CustomTooltipProps<InfaqMonthPoint> & { viewMode: InfaqViewMode }
> = ({ active, payload, viewMode }) => {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }
  const item = payload[0].payload;

  return (
    <div className="p-3 rounded-xl bg-white dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.12] shadow-xl text-xs min-w-[230px] space-y-2">
      <div className="flex items-center justify-between gap-3 pb-1.5 border-b border-slate-100 dark:border-white/[0.08]">
        <span className="font-bold text-slate-900 dark:text-white">Periode {item.month}</span>
        <span className="text-[10px] font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
          {item.achievementPct.toFixed(0)}% Target
        </span>
      </div>

      {viewMode === 'breakdown' ? (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Kas Masjid & Yatim
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
              {formatFullIdr(item.masjidOps)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span className="w-2 h-2 rounded-full bg-teal-500" />
              ZISWAF & Pendidikan
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
              {formatFullIdr(item.ziswafProductive)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Infaq Fee & Otomatis
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
              {formatFullIdr(item.ujrahInfaq)}
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500 dark:text-slate-400">Realisasi Penyaluran</span>
            <span className="font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
              {formatFullIdr(item.totalDistributed)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500 dark:text-slate-400">Target Bulanan</span>
            <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
              {formatFullIdr(item.monthlyTarget)}
            </span>
          </div>
        </div>
      )}

      <div className="pt-1.5 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
        <span className="font-semibold text-slate-600 dark:text-slate-300">Total Distribusi</span>
        <span className="font-mono tabular-nums font-extrabold text-emerald-600 dark:text-emerald-400">
          {formatFullIdr(item.totalDistributed)}
        </span>
      </div>
    </div>
  );
};

const INTRADAY_SLOTS = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', 'Terkini'];

const INTRADAY_BASELINE: Omit<RedemptionPoint, 'avgTicket'>[] = [
  { slot: '08:00', volume: 3400000, count: 6, targetVolume: 3000000, targetCount: 5, topChannel: 'BSI Syariah' },
  { slot: '10:00', volume: 8250000, count: 14, targetVolume: 7500000, targetCount: 12, topChannel: 'QRIS Syariah' },
  { slot: '12:00', volume: 19400000, count: 29, targetVolume: 16500000, targetCount: 25, topChannel: 'QRIS Syariah' },
  { slot: '14:00', volume: 14100000, count: 21, targetVolume: 14000000, targetCount: 20, topChannel: 'Muamalat' },
  { slot: '16:00', volume: 22800000, count: 34, targetVolume: 19000000, targetCount: 29, topChannel: 'BI-FAST' },
  { slot: '18:00', volume: 26300000, count: 41, targetVolume: 22000000, targetCount: 35, topChannel: 'QRIS Syariah' },
  { slot: '20:00', volume: 15900000, count: 24, targetVolume: 15000000, targetCount: 22, topChannel: 'BCA Syariah' },
  { slot: 'Terkini', volume: 11200000, count: 16, targetVolume: 10500000, targetCount: 15, topChannel: 'Real-Time' },
];

export const VoucherRedemptionAndInfaqAnalytics: React.FC<
  VoucherRedemptionAndInfaqAnalyticsProps
> = ({
  currentLang,
  vouchers,
  transactions,
  onOpenRedeemModal,
  onOpenSmartMasjidPay,
}) => {
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('intraday');
  const [redemptionMetric, setRedemptionMetric] = useState<RedemptionMetric>('volume');
  const [infaqViewMode, setInfaqViewMode] = useState<InfaqViewMode>('breakdown');
  const [recurringMonthlyEquivalent, setRecurringMonthlyEquivalent] = useState<number>(0);

  // Sync persisted admin recurring Infaq rules into analytics
  useEffect(() => {
    const syncRecurring = () => {
      try {
        const rules = loadRecurringTransferRules();
        const activeRulesMonthly = rules
          .filter((r) => r.status === 'ACTIVE')
          .reduce((sum, r) => {
            const perRun = r.amountPerAccount * Math.max(1, r.beneficiaryAccountIds.length);
            const monthlyFactor = r.frequency === 'WEEKLY' ? 4 : 1;
            return sum + perRun * monthlyFactor + Math.round(r.totalTransferred * 0.15);
          }, 0);
        setRecurringMonthlyEquivalent(activeRulesMonthly);
      } catch {
        setRecurringMonthlyEquivalent(0);
      }
    };

    syncRecurring();
    window.addEventListener('storage', syncRecurring);
    return () => window.removeEventListener('storage', syncRecurring);
  }, [transactions.length, vouchers.length]);

  const labels = useMemo(() => {
    if (currentLang === 'en') {
      return {
        sectionTitle: 'Voucher Redemption & Monthly Infaq Analytics',
        sectionSub: 'Live settlement stream paired with 6-month ZISWAF & Mosque Infaq distribution performance',
        redemptionTitle: 'Real-Time Voucher Redemption Trends',
        redemptionSub: 'Live voucher redemption volume & transaction velocity across Sharia channels',
        infaqTitle: 'Monthly Infaq Distribution Stats',
        infaqSub: 'Cumulative 6-month Infaq allocation across masjid operations, ZISWAF & fee-to-Infaq',
        kpiLiveRedeem: 'Live Redemptions',
        kpiRedeemRate: 'Voucher Redemption Rate',
        kpiMonthInfaq: 'Current Month Infaq',
        kpiMomGrowth: 'MoM Infaq Growth',
      };
    }
    if (currentLang === 'ar') {
      return {
        sectionTitle: 'تحليلات استرداد القسائم وتوزيع الإنفاق الشهري',
        sectionSub: 'متابعة فورية لاسترداد القسائم مع إحصاءات توزيع الإنفاق خلال 6 أشهر',
        redemptionTitle: 'اتجاهات استرداد القسائم المباشرة',
        redemptionSub: 'حجم ومعدل استرداد القسائم عبر القنوات المصرفية الإسلامية',
        infaqTitle: 'إحصاءات توزيع الإنفاق الشهري',
        infaqSub: 'توزيع الإنفاق التراكمي على المساجد والزكاة ورسوم الخدمة المحولة للخير',
        kpiLiveRedeem: 'الاسترداد المباشر',
        kpiRedeemRate: 'معدل استخدام القسائم',
        kpiMonthInfaq: 'إنفاق هذا الشهر',
        kpiMomGrowth: 'النمو الشهري للإنفاق',
      };
    }
    return {
      sectionTitle: 'Analitik Penebusan Voucher & Distribusi Infaq',
      sectionSub: 'Pemantauan tren penebusan voucher real-time & performa penyaluran Infaq bulanan',
      redemptionTitle: 'Tren Penebusan Voucher Real-Time',
      redemptionSub: 'Volume & frekuensi penebusan voucher di jaringan QRIS & Bank Syariah',
      infaqTitle: 'Statistik Distribusi Infaq Bulanan',
      infaqSub: 'Realisasi penyaluran 6 bulan (Kas Masjid, ZISWAF & Konversi Fee Admin)',
      kpiLiveRedeem: 'Penebusan Real-Time',
      kpiRedeemRate: 'Rasio Penebusan Voucher',
      kpiMonthInfaq: 'Distribusi Infaq Bulan Ini',
      kpiMomGrowth: 'Pertumbuhan MoM Infaq',
    };
  }, [currentLang]);

  // 1. Live Voucher & Redemption Summary Metrics
  const liveRedemptionSummary = useMemo(() => {
    const redeemTxs = transactions.filter(
      (tx) => tx.type === 'REDEEM' || tx.type === 'DISBURSE'
    );
    const liveRedeemVolume = redeemTxs.reduce((sum, tx) => sum + tx.amount, 0);
    const liveRedeemCount = redeemTxs.length;

    const totalFaceValue = vouchers.reduce((sum, v) => sum + v.faceValue, 0);
    const totalRemaining = vouchers.reduce((sum, v) => sum + v.remainingBalance, 0);
    const utilizedValue = Math.max(0, totalFaceValue - totalRemaining);
    const redemptionRatePct =
      totalFaceValue > 0 ? Math.min(100, (utilizedValue / totalFaceValue) * 100) : 0;

    const redeemedVoucherCount = vouchers.filter(
      (v) => v.status === 'REDEEMED' || v.remainingBalance < v.faceValue
    ).length;

    return {
      redeemTxs,
      liveRedeemVolume,
      liveRedeemCount,
      utilizedValue,
      redemptionRatePct,
      redeemedVoucherCount,
    };
  }, [transactions, vouchers]);

  // 2. Real-Time Voucher Redemption Series (Intraday OR 7-Day)
  const redemptionSeries: RedemptionPoint[] = useMemo(() => {
    const redeemTxs = liveRedemptionSummary.redeemTxs;

    if (timeWindow === 'intraday') {
      const slotBuckets = INTRADAY_BASELINE.map((base) => ({ ...base }));

      redeemTxs.forEach((tx, idx) => {
        // Parse hour from ISO timestamp or assign newest transactions into 'Terkini'
        const hourMatch = tx.timestamp.match(/T(\d{2}):/);
        const hour = hourMatch ? parseInt(hourMatch[1], 10) : 12;

        let targetIdx = 7; // Default to 'Terkini' for freshly triggered transactions
        if (idx >= 3) {
          if (hour < 10) targetIdx = 0;
          else if (hour < 12) targetIdx = 1;
          else if (hour < 14) targetIdx = 2;
          else if (hour < 16) targetIdx = 3;
          else if (hour < 18) targetIdx = 4;
          else if (hour < 20) targetIdx = 5;
          else targetIdx = 6;
        }

        slotBuckets[targetIdx].volume += tx.amount;
        slotBuckets[targetIdx].count += 1;
        if (idx === 0) {
          slotBuckets[targetIdx].topChannel = tx.bankChannel.replace(/_/g, ' ');
        }
      });

      return slotBuckets.map((item) => ({
        ...item,
        avgTicket: item.count > 0 ? Math.round(item.volume / item.count) : 0,
      }));
    }

    // Trailing 7 Days Series
    const now = new Date();
    const dayWeights = [0.68, 0.74, 0.85, 0.79, 1.18, 0.94, 1.05];
    const dayChannels = [
      'BSI Syariah',
      'Muamalat',
      'QRIS Syariah',
      'BCA Syariah',
      'QRIS Syariah',
      'BI-FAST',
      'Real-Time',
    ];

    const formatter = new Intl.DateTimeFormat(
      currentLang === 'en' ? 'en-US' : currentLang === 'ar' ? 'ar-SA' : 'id-ID',
      { weekday: 'short', day: 'numeric' }
    );

    const dailySeries = dayWeights.map((weight, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (6 - i));
      const isoDate = d.toISOString().slice(0, 10);

      const baseVol = Math.round(78_000_000 * weight);
      const baseCnt = Math.round(115 * weight);

      const matchingTxs = redeemTxs.filter((tx) => tx.timestamp.startsWith(isoDate));
      // Fold unmatched recent redeem txs into today (last index)
      const fallbackTxs =
        i === 6
          ? redeemTxs.filter(
              (tx) => !dayWeights.some((_, j) => {
                const checkD = new Date(now);
                checkD.setDate(now.getDate() - (6 - j));
                return tx.timestamp.startsWith(checkD.toISOString().slice(0, 10));
              })
            )
          : [];

      const combinedTxs = [...matchingTxs, ...fallbackTxs];
      const addedVol = combinedTxs.reduce((sum, tx) => sum + tx.amount, 0);
      const totalVol = baseVol + addedVol;
      const totalCnt = baseCnt + combinedTxs.length;

      return {
        slot: i === 6 ? 'Hari Ini' : formatter.format(d),
        volume: totalVol,
        count: totalCnt,
        targetVolume: Math.round(75_000_000 * (weight > 1 ? 1.08 : 0.95)),
        targetCount: Math.round(110 * (weight > 1 ? 1.06 : 0.95)),
        avgTicket: totalCnt > 0 ? Math.round(totalVol / totalCnt) : 0,
        topChannel:
          combinedTxs.length > 0
            ? combinedTxs[0].bankChannel.replace(/_/g, ' ')
            : dayChannels[i],
      };
    });

    return dailySeries;
  }, [liveRedemptionSummary.redeemTxs, timeWindow, currentLang]);

  // 3. Monthly Infaq Distribution Series (Trailing 6 Months + Live Current Month)
  const infaqMonthlyData = useMemo(() => {
    const now = new Date();
    const monthFormatter = new Intl.DateTimeFormat(
      currentLang === 'en' ? 'en-US' : currentLang === 'ar' ? 'ar-SA' : 'id-ID',
      { month: 'short' }
    );

    const historicalProfiles = [
      { masjidOps: 28_500_000, ziswafProductive: 22_000_000, ujrahInfaq: 4_800_000, target: 52_000_000 },
      { masjidOps: 31_200_000, ziswafProductive: 24_500_000, ujrahInfaq: 5_400_000, target: 58_000_000 },
      { masjidOps: 34_800_000, ziswafProductive: 26_900_000, ujrahInfaq: 6_150_000, target: 64_000_000 },
      { masjidOps: 33_400_000, ziswafProductive: 29_200_000, ujrahInfaq: 6_500_000, target: 66_000_000 },
      { masjidOps: 38_900_000, ziswafProductive: 31_800_000, ujrahInfaq: 7_300_000, target: 74_000_000 },
    ];

    // Calculate live current-month Infaq contributions from vouchers, transactions & recurring rules
    const liveZiswafAndMasjidVouchers = vouchers
      .filter(
        (v) =>
          v.category === 'ziswaf' ||
          v.category === 'masjid_community' ||
          v.category === 'islamic_education' ||
          v.category === 'qurban_aqiqah'
      )
      .reduce((sum, v) => sum + v.faceValue, 0);

    const liveMasjidCommunityPortion = vouchers
      .filter((v) => v.category === 'masjid_community')
      .reduce((sum, v) => sum + v.faceValue, 0);

    const liveZiswafPortion = Math.max(0, liveZiswafAndMasjidVouchers - liveMasjidCommunityPortion);

    const liveUjrahToInfaq = transactions.reduce((sum, tx) => sum + tx.feeUjrah, 0);
    const liveInfaqTransfers = transactions
      .filter((tx) => tx.type === 'TRANSFER' || tx.type === 'DISBURSE')
      .reduce((sum, tx) => sum + tx.amount, 0);

    const months: InfaqMonthPoint[] = [];

    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const label = monthFormatter.format(d);

      if (offset > 0) {
        const prof = historicalProfiles[5 - offset];
        const total = prof.masjidOps + prof.ziswafProductive + prof.ujrahInfaq;
        months.push({
          month: label,
          masjidOps: prof.masjidOps,
          ziswafProductive: prof.ziswafProductive,
          ujrahInfaq: prof.ujrahInfaq,
          totalDistributed: total,
          monthlyTarget: prof.target,
          achievementPct: (total / prof.target) * 100,
        });
      } else {
        const masjidOps = 36_500_000 + Math.round(liveMasjidCommunityPortion * 0.45) + Math.round(liveInfaqTransfers * 0.35);
        const ziswafProductive = 27_400_000 + Math.round(liveZiswafPortion * 0.22);
        const ujrahInfaq = 6_800_000 + liveUjrahToInfaq + Math.round(recurringMonthlyEquivalent * 0.65);
        const total = masjidOps + ziswafProductive + ujrahInfaq;
        const target = 82_000_000;
        months.push({
          month: `${label} *`,
          masjidOps,
          ziswafProductive,
          ujrahInfaq,
          totalDistributed: total,
          monthlyTarget: target,
          achievementPct: (total / target) * 100,
        });
      }
    }

    const currentMonth = months[months.length - 1];
    const previousMonth = months[months.length - 2];
    const momGrowthPct =
      previousMonth && previousMonth.totalDistributed > 0
        ? ((currentMonth.totalDistributed - previousMonth.totalDistributed) /
            previousMonth.totalDistributed) *
          100
        : 0;

    return {
      months,
      currentMonthTotal: currentMonth.totalDistributed,
      currentMonthTarget: currentMonth.monthlyTarget,
      currentAchievementPct: currentMonth.achievementPct,
      momGrowthPct,
    };
  }, [vouchers, transactions, recurringMonthlyEquivalent, currentLang]);

  const lastUpdatedStr = useMemo(() => {
    const latest = transactions[0]?.timestamp;
    if (latest && latest.length >= 19) {
      return latest.substring(11, 19);
    }
    return new Date().toTimeString().slice(0, 8);
  }, [transactions]);

  return (
    <section
      id="dashboard-redemption-infaq-analytics"
      className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] shadow-sm space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white tracking-tight">
              {labels.sectionTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {labels.sectionSub}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#18181D] border border-slate-200 dark:border-white/[0.06]">
            <Clock className="w-3.5 h-3.5 text-emerald-500" />
            Sinkronisasi {lastUpdatedStr}
          </span>
          {onOpenRedeemModal && (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onOpenRedeemModal();
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>Tukar Voucher</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Summary KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#18181D] border border-slate-200/80 dark:border-white/[0.06] space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">{labels.kpiLiveRedeem}</span>
            <Activity className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">
            {formatFullIdr(liveRedemptionSummary.liveRedeemVolume)}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-medium">
            {liveRedemptionSummary.liveRedeemCount} penebusan terekam
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#18181D] border border-slate-200/80 dark:border-white/[0.06] space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">{labels.kpiRedeemRate}</span>
            <Ticket className="w-3.5 h-3.5 text-teal-500" />
          </div>
          <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">
            {liveRedemptionSummary.redemptionRatePct.toFixed(1)}%
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {liveRedemptionSummary.redeemedVoucherCount} dari {vouchers.length} voucher terpakai
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#18181D] border border-slate-200/80 dark:border-white/[0.06] space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">{labels.kpiMonthInfaq}</span>
            <HeartHandshake className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">
            {formatFullIdr(infaqMonthlyData.currentMonthTotal)}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-medium">
            {infaqMonthlyData.currentAchievementPct.toFixed(1)}% dari target {formatCompactIdr(infaqMonthlyData.currentMonthTarget)}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#18181D] border border-slate-200/80 dark:border-white/[0.06] space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">{labels.kpiMomGrowth}</span>
            <Coins className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-lg font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <span>
              {infaqMonthlyData.momGrowthPct >= 0 ? '+' : ''}
              {infaqMonthlyData.momGrowthPct.toFixed(1)}%
            </span>
            <ArrowUpRight className="w-4 h-4" />
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Termasuk konversi Ujrah 100% ke kas masjid
          </div>
        </div>
      </div>

      {/* Dual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Chart (7 cols): Real-Time Voucher Redemption Trends */}
        <div className="lg:col-span-7 p-4 rounded-xl bg-slate-50/70 dark:bg-[#16161A] border border-slate-200/80 dark:border-white/[0.06] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-500" />
                <span>{labels.redemptionTitle}</span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {labels.redemptionSub}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {/* Time Window Filter */}
              <div className="inline-flex p-0.5 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08]">
                <button
                  type="button"
                  id="analytics-window-intraday"
                  onClick={() => {
                    sounds.playClick();
                    setTimeWindow('intraday');
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    timeWindow === 'intraday'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  id="analytics-window-7d"
                  onClick={() => {
                    sounds.playClick();
                    setTimeWindow('7d');
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    timeWindow === '7d'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  7 Hari
                </button>
              </div>

              {/* Metric Switcher */}
              <div className="inline-flex p-0.5 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08]">
                <button
                  type="button"
                  id="analytics-metric-volume"
                  onClick={() => {
                    sounds.playClick();
                    setRedemptionMetric('volume');
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    redemptionMetric === 'volume'
                      ? 'bg-slate-900 dark:bg-white/15 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Nominal
                </button>
                <button
                  type="button"
                  id="analytics-metric-count"
                  onClick={() => {
                    sounds.playClick();
                    setRedemptionMetric('count');
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    redemptionMetric === 'count'
                      ? 'bg-slate-900 dark:bg-white/15 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Frekuensi
                </button>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={redemptionSeries}
                margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="redemptionEmeraldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148, 163, 184, 0.2)"
                />
                <XAxis
                  dataKey="slot"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={58}
                  tickFormatter={(val: number) =>
                    redemptionMetric === 'volume' ? formatCompactIdr(val) : `${val} Tx`
                  }
                />
                <Tooltip
                  content={<RedemptionCustomTooltip metric={redemptionMetric} />}
                />
                <Area
                  type="monotone"
                  dataKey={redemptionMetric === 'volume' ? 'volume' : 'count'}
                  name={redemptionMetric === 'volume' ? 'Volume Penebusan' : 'Jumlah Transaksi'}
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#redemptionEmeraldFill)"
                  activeDot={{ r: 5, fill: '#10b981', stroke: '#ffffff', strokeWidth: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey={redemptionMetric === 'volume' ? 'targetVolume' : 'targetCount'}
                  name="Baseline Proyeksi"
                  stroke="#f59e0b"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-emerald-500 rounded-full" />
                Realisasi Penebusan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-500" />
                Baseline Proyeksi
              </span>
            </div>
            <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
              {timeWindow === 'intraday' ? 'Jendela Intraday Real-Time' : 'Rekap 7 Hari Terakhir'}
            </span>
          </div>
        </div>

        {/* Right Chart (5 cols): Monthly Infaq Distribution Stats */}
        <div className="lg:col-span-5 p-4 rounded-xl bg-slate-50/70 dark:bg-[#16161A] border border-slate-200/80 dark:border-white/[0.06] flex flex-col justify-between space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
            <div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-emerald-500" />
                <span>{labels.infaqTitle}</span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {labels.infaqSub}
              </p>
            </div>

            <div className="inline-flex p-0.5 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] shrink-0 self-start">
              <button
                type="button"
                id="infaq-chart-view-breakdown"
                onClick={() => {
                  sounds.playClick();
                  setInfaqViewMode('breakdown');
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  infaqViewMode === 'breakdown'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Per Program
              </button>
              <button
                type="button"
                id="infaq-chart-view-target"
                onClick={() => {
                  sounds.playClick();
                  setInfaqViewMode('target');
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  infaqViewMode === 'target'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                vs Target
              </button>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={infaqMonthlyData.months}
                margin={{ top: 8, right: 8, left: 2, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148, 163, 184, 0.2)"
                />
                <XAxis
                  dataKey="month"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={54}
                  tickFormatter={(val: number) => formatCompactIdr(val)}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(16, 185, 129, 0.08)' }}
                  content={<InfaqCustomTooltip viewMode={infaqViewMode} />}
                />
                {infaqViewMode === 'breakdown' ? (
                  <>
                    <Bar
                      dataKey="masjidOps"
                      stackId="infaq"
                      name="Kas Masjid & Yatim"
                      fill="#10b981"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="ziswafProductive"
                      stackId="infaq"
                      name="ZISWAF & Pendidikan"
                      fill="#14b8a6"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="ujrahInfaq"
                      stackId="infaq"
                      name="Infaq Fee & Otomatis"
                      fill="#f59e0b"
                      radius={[5, 5, 0, 0]}
                    />
                  </>
                ) : (
                  <>
                    <Bar
                      dataKey="totalDistributed"
                      name="Realisasi Penyaluran"
                      fill="#10b981"
                      radius={[5, 5, 0, 0]}
                    />
                    <Bar
                      dataKey="monthlyTarget"
                      name="Target Bulanan"
                      fill="#64748b"
                      fillOpacity={0.45}
                      radius={[5, 5, 0, 0]}
                    />
                  </>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Legend & Action Footer */}
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              {infaqViewMode === 'breakdown' ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                    Kas Masjid
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-teal-500" />
                    ZISWAF Produktif
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                    Fee → Infaq
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                    Realisasi Penyaluran
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-slate-500/60" />
                    Target Bulanan
                  </span>
                </>
              )}
            </div>

            <div className="p-2.5 rounded-lg bg-white dark:bg-[#121215] border border-slate-200/80 dark:border-white/[0.06] flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Calendar className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Bulan berjalan ditandai (*) dengan data live</span>
              </span>
              {onOpenSmartMasjidPay && (
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    onOpenSmartMasjidPay();
                  }}
                  className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 flex items-center gap-0.5"
                >
                  <span>Kelola Infaq</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
