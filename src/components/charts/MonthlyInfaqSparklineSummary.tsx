import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { InfaqTransactionRecord, Language } from '../../types';
import { sounds } from '../../utils/soundEffects';

interface MonthlyInfaqSparklineSummaryProps {
  currentLang: Language;
  infaqHistory: InfaqTransactionRecord[];
  baseMosquePoolTotal?: number;
}

type SparklineMetricMode = 'total_infaq' | 'admin_fee';

interface SparklinePoint {
  bucketLabel: string;
  currentCumulative: number;
  previousCumulative: number;
  currentIncrement: number;
  previousIncrement: number;
}

interface SparklineTooltipPayload {
  payload?: SparklinePoint;
}

interface SparklineTooltipProps {
  active?: boolean;
  payload?: SparklineTooltipPayload[];
}

const formatFullIdr = (amount: number): string =>
  `Rp ${Math.round(amount).toLocaleString('id-ID')}`;

const formatCompactIdr = (amount: number): string => {
  if (amount >= 1_000_000_000) return `Rp ${(amount / 1_000_000_000).toFixed(2)}M`;
  if (amount >= 1_000_000) return `Rp ${(amount / 1_000_000).toFixed(1)}Jt`;
  if (amount >= 1_000) return `Rp ${(amount / 1_000).toFixed(0)}rb`;
  return `Rp ${amount.toLocaleString('id-ID')}`;
};

const SparklineTooltip: React.FC<SparklineTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }
  const p = payload[0].payload;
  const diff = p.currentCumulative - p.previousCumulative;
  const diffPct =
    p.previousCumulative > 0 ? (diff / p.previousCumulative) * 100 : 0;

  return (
    <div className="p-2.5 rounded-xl bg-white dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.12] shadow-lg text-xs min-w-[205px] space-y-1.5">
      <div className="font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/[0.08] pb-1 flex items-center justify-between gap-3">
        <span>{p.bucketLabel}</span>
        <span
          className={`font-mono tabular-nums text-[11px] font-semibold ${
            diff >= 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {diff >= 0 ? '+' : ''}
          {diffPct.toFixed(1)}%
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          Bulan Ini
        </span>
        <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
          {formatFullIdr(p.currentCumulative)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-slate-400" />
          Bulan Lalu
        </span>
        <span className="font-mono tabular-nums font-medium text-slate-600 dark:text-slate-300">
          {formatFullIdr(p.previousCumulative)}
        </span>
      </div>
    </div>
  );
};

const BUCKET_LABELS = ['Tgl 1–5', 'Tgl 6–10', 'Tgl 11–15', 'Tgl 16–20', 'Tgl 21–25', 'Tgl 26–30'];
const PREV_WEIGHTS = [0.14, 0.16, 0.18, 0.17, 0.19, 0.16];
const CURR_WEIGHTS = [0.13, 0.15, 0.19, 0.17, 0.20, 0.16];

export const MonthlyInfaqSparklineSummary: React.FC<MonthlyInfaqSparklineSummaryProps> = ({
  currentLang,
  infaqHistory,
  baseMosquePoolTotal = 76800000,
}) => {
  const [metricMode, setMetricMode] = useState<SparklineMetricMode>('total_infaq');

  const analytics = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const prevDate = new Date(currentYear, currentMonth - 1, 1);

    const locale = currentLang === 'en' ? 'en-US' : currentLang === 'ar' ? 'ar-SA' : 'id-ID';
    const monthFmt = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
    const shortMonthFmt = new Intl.DateTimeFormat(locale, { month: 'short' });

    const currentMonthName = monthFmt.format(now);
    const prevMonthName = monthFmt.format(prevDate);
    const currentMonthShort = shortMonthFmt.format(now);
    const prevMonthShort = shortMonthFmt.format(prevDate);

    const currentPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
    const prevPrefix = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

    const getVal = (rec: InfaqTransactionRecord) =>
      metricMode === 'admin_fee' ? rec.infaqAdminFee : rec.totalAmount;

    const currentMonthRecords = infaqHistory.filter((r) => r.timestamp.startsWith(currentPrefix));
    const prevMonthRecords = infaqHistory.filter((r) => r.timestamp.startsWith(prevPrefix));

    const liveCurrentMonthSum = currentMonthRecords.reduce((acc, r) => acc + getVal(r), 0);
    const livePrevMonthSum = prevMonthRecords.reduce((acc, r) => acc + getVal(r), 0);

    // Baseline historical monthly pools so chart & MoM comparison stay rich and realistic
    // while reflecting every newly executed transaction in real time.
    const prevBaseTotal =
      metricMode === 'admin_fee'
        ? 11_450_000 + livePrevMonthSum
        : Math.round(baseMosquePoolTotal * 0.86) + livePrevMonthSum;

    const currentBaseTotal =
      metricMode === 'admin_fee'
        ? 13_280_000 + liveCurrentMonthSum
        : Math.round(baseMosquePoolTotal * 0.96) + liveCurrentMonthSum;

    const currentTxCount =
      (metricMode === 'admin_fee' ? 8850 : 1420) + currentMonthRecords.length;
    const prevTxCount =
      (metricMode === 'admin_fee' ? 7630 : 1245) + prevMonthRecords.length;

    // Distribute baseline across 6 buckets, folding live current-month records into their date bucket
    const bucketLiveAdditions = [0, 0, 0, 0, 0, 0];
    currentMonthRecords.forEach((rec) => {
      const dayMatch = rec.timestamp.match(/^\d{4}-\d{2}-(\d{2})/);
      const dayNum = dayMatch ? parseInt(dayMatch[1], 10) : now.getDate();
      const idx = Math.min(5, Math.max(0, Math.floor((dayNum - 1) / 5)));
      bucketLiveAdditions[idx] += getVal(rec);
    });

    const currBaselineOnly = currentBaseTotal - liveCurrentMonthSum;
    let runningCurr = 0;
    let runningPrev = 0;

    const sparklinePoints: SparklinePoint[] = BUCKET_LABELS.map((bucketLabel, idx) => {
      const prevInc = Math.round(prevBaseTotal * PREV_WEIGHTS[idx]);
      const currInc = Math.round(currBaselineOnly * CURR_WEIGHTS[idx]) + bucketLiveAdditions[idx];
      runningPrev += prevInc;
      runningCurr += currInc;

      // Align final point cleanly to totals
      if (idx === BUCKET_LABELS.length - 1) {
        runningPrev = prevBaseTotal;
        runningCurr = currentBaseTotal;
      }

      return {
        bucketLabel,
        currentCumulative: runningCurr,
        previousCumulative: runningPrev,
        currentIncrement: currInc,
        previousIncrement: prevInc,
      };
    });

    const deltaAmount = currentBaseTotal - prevBaseTotal;
    const deltaPct = prevBaseTotal > 0 ? (deltaAmount / prevBaseTotal) * 100 : 0;

    const daysElapsed = Math.max(1, now.getDate());
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const projectedEndOfMonth = Math.round((currentBaseTotal / daysElapsed) * daysInMonth);
    const avgPerTx = currentTxCount > 0 ? Math.round(currentBaseTotal / currentTxCount) : 0;

    return {
      currentMonthName,
      prevMonthName,
      currentMonthShort,
      prevMonthShort,
      currentTotal: currentBaseTotal,
      prevTotal: prevBaseTotal,
      deltaAmount,
      deltaPct,
      currentTxCount,
      prevTxCount,
      avgPerTx,
      projectedEndOfMonth,
      sparklinePoints,
      isPositive: deltaAmount >= 0,
    };
  }, [infaqHistory, metricMode, baseMosquePoolTotal, currentLang]);

  const copy = useMemo(() => {
    if (currentLang === 'en') {
      return {
        kicker: 'Monthly Infaq Collection Summary',
        thisMonth: 'Collected This Month',
        lastMonth: 'Previous Month',
        allInfaq: 'All Infaq',
        adminFeeOnly: 'Admin Fee Pool',
        deltaLabel: 'MoM Variance',
        txLabel: 'Transactions',
        projectionLabel: 'Month-End Run Rate',
      };
    }
    if (currentLang === 'ar') {
      return {
        kicker: 'ملخص تحصيل الإنفاق الشهري',
        thisMonth: 'المحصّل هذا الشهر',
        lastMonth: 'الشهر السابق',
        allInfaq: 'إجمالي الإنفاق',
        adminFeeOnly: 'رسوم الإدارة للمسجد',
        deltaLabel: 'الفرق الشهري',
        txLabel: 'المعاملات',
        projectionLabel: 'التوقع لنهاية الشهر',
      };
    }
    return {
      kicker: 'Ringkasan Pengumpulan Infaq Bulanan',
      thisMonth: 'Total Infaq Bulan Ini',
      lastMonth: 'Bulan Sebelumnya',
      allInfaq: 'Total Infaq',
      adminFeeOnly: 'Fee Admin Masjid',
      deltaLabel: 'Selisih Bulan ke Bulan',
      txLabel: 'Frekuensi Transaksi',
      projectionLabel: 'Proyeksi Akhir Bulan',
    };
  }, [currentLang]);

  return (
    <section
      id="smart-masjidpay-monthly-sparkline-summary"
      className="rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] p-5 shadow-sm"
    >
      {/* Top Row: Quiet Metadata + Interactive Metric Segmented Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/[0.06]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {copy.kicker}
          </span>
          <span aria-hidden="true">·</span>
          <span>{analytics.currentMonthName}</span>
          <span aria-hidden="true">vs</span>
          <span>{analytics.prevMonthName}</span>
        </div>

        <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#18181D] border border-slate-200 dark:border-white/[0.08] self-start sm:self-auto shrink-0">
          <button
            id="sparkline-metric-total-btn"
            type="button"
            onClick={() => {
              sounds.playClick();
              setMetricMode('total_infaq');
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              metricMode === 'total_infaq'
                ? 'bg-white dark:bg-[#25252D] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {copy.allInfaq}
          </button>
          <button
            id="sparkline-metric-fee-btn"
            type="button"
            onClick={() => {
              sounds.playClick();
              setMetricMode('admin_fee');
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              metricMode === 'admin_fee'
                ? 'bg-white dark:bg-[#25252D] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {copy.adminFeeOnly}
          </button>
        </div>
      </div>

      {/* Main 3-Zone Grid separated cleanly with hairlines */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4 items-center">
        {/* Zone 1: Primary Month-over-Month Headline Comparison (4 cols) */}
        <div className="lg:col-span-4 space-y-2.5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.thisMonth} ({analytics.currentMonthShort})
          </div>

          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-2xl sm:text-3xl font-black font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
              {formatFullIdr(analytics.currentTotal)}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-xs font-mono tabular-nums font-bold ${
                analytics.isPositive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {analytics.isPositive ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              <span>
                {analytics.isPositive ? '+' : ''}
                {analytics.deltaPct.toFixed(1)}%
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
            <span>
              {copy.lastMonth} ({analytics.prevMonthShort}):{' '}
              <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatFullIdr(analytics.prevTotal)}
              </strong>
            </span>
          </div>
        </div>

        {/* Zone 2: Recharts Sparkline Trend Chart (5 cols) */}
        <div className="lg:col-span-5 lg:px-5 lg:border-x border-slate-200/80 dark:border-white/[0.08] space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-medium">Tren Akumulasi Bulan Ini vs Bulan Lalu</span>
            <div className="flex items-center gap-3 shrink-0">
              <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 font-medium">
                <span className="w-2.5 h-0.5 bg-emerald-500 rounded-full" />
                {analytics.currentMonthShort}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-0.5 border-t border-dashed border-slate-400" />
                {analytics.prevMonthShort}
              </span>
            </div>
          </div>

          <div className="h-24 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={analytics.sparklinePoints}
                margin={{ top: 6, right: 6, left: 2, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="masjidPayMonthlySparkFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="bucketLabel"
                  hide
                />
                <YAxis
                  hide
                  domain={[
                    (dataMin: number) => Math.floor(dataMin * 0.85),
                    (dataMax: number) => Math.ceil(dataMax * 1.06),
                  ]}
                />
                <Tooltip content={<SparklineTooltip />} />
                <Line
                  type="monotone"
                  dataKey="previousCumulative"
                  stroke="#94a3b8"
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                  dot={false}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="currentCumulative"
                  stroke="#10b981"
                  strokeWidth={2.25}
                  fill="url(#masjidPayMonthlySparkFill)"
                  activeDot={{ r: 4, fill: '#10b981', stroke: '#ffffff', strokeWidth: 1.5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
            <span>Tgl 1</span>
            <span>Tgl 15</span>
            <span>Akhir Bulan</span>
          </div>
        </div>

        {/* Zone 3: Supporting Comparison Metrics (3 cols) */}
        <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">{copy.deltaLabel}</span>
            <span
              className={`font-mono tabular-nums font-bold inline-flex items-center gap-0.5 ${
                analytics.isPositive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {analytics.isPositive ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              )}
              {analytics.isPositive ? '+' : ''}
              {formatCompactIdr(Math.abs(analytics.deltaAmount))}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">{copy.txLabel}</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
              {analytics.currentTxCount.toLocaleString('id-ID')} Tx
              <span className="text-slate-400 font-normal">
                {' '}
                (vs {analytics.prevTxCount.toLocaleString('id-ID')})
              </span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 col-span-2 lg:col-span-1 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
            <span className="text-slate-500 dark:text-slate-400">{copy.projectionLabel}</span>
            <span className="font-mono tabular-nums font-bold text-teal-600 dark:text-teal-400">
              {formatCompactIdr(analytics.projectedEndOfMonth)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
