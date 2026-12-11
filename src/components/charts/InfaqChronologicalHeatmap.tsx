import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  Flame,
  Clock,
  Calendar,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Info
} from 'lucide-react';
import { InfaqTransactionRecord } from '../../types';
import { sounds } from '../../utils/soundEffects';

interface InfaqChronologicalHeatmapProps {
  records: InfaqTransactionRecord[];
}

interface HeatmapCell {
  dayIndex: number; // 0 (Sen) .. 6 (Min)
  dayLabel: string;
  hour: number; // 0 .. 23
  hourLabel: string;
  txCount: number;
  infaqAmount: number;
  prayerWindow: string;
}

const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const FULL_DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

const getPrayerWindowLabel = (hour: number, dayIndex: number): string => {
  if (hour >= 4 && hour <= 5) return 'Waktu Subuh';
  if (hour >= 6 && hour <= 10) return 'Pagi / Dhuha';
  if (dayIndex === 4 && hour >= 11 && hour <= 13) return 'Puncak Sholat Jumat';
  if (hour >= 11 && hour <= 13) return 'Waktu Dzuhur';
  if (hour >= 14 && hour <= 16) return 'Waktu Ashar';
  if (hour >= 17 && hour <= 18) return 'Waktu Maghrib';
  if (hour >= 19 && hour <= 20) return 'Waktu Isya & Kajian';
  if (hour >= 21 || hour <= 3) return 'Malam / Qiyamul Lail';
  return 'Aktivitas Reguler';
};

// Baseline weekly mosque traffic distribution to contextualize historical Smart MasjidPay patterns
const BASELINE_DAY_WEIGHTS = [0.85, 0.8, 0.9, 1.05, 1.85, 1.15, 1.1];
const getBaselineHourWeight = (hour: number, dayIdx: number): number => {
  // Friday Jummah surge (dayIdx === 4)
  if (dayIdx === 4 && (hour === 11 || hour === 12 || hour === 13)) {
    return hour === 12 ? 32 : 22;
  }
  // Subuh peak (04:00 - 05:59)
  if (hour === 4 || hour === 5) return hour === 5 ? 14 : 9;
  // Morning Dhuha / market activity (08:00 - 10:59)
  if (hour >= 8 && hour <= 10) return 8 + (hour - 8) * 2;
  // Dzuhur peak (12:00 - 13:59)
  if (hour === 12 || hour === 13) return 15;
  // Ashar peak (15:00 - 16:59)
  if (hour === 15 || hour === 16) return 12;
  // Maghrib & Isya evening peak (18:00 - 20:59)
  if (hour >= 18 && hour <= 20) return hour === 19 ? 20 : 16;
  // Late night / early morning low traffic
  if (hour >= 0 && hour <= 3) return 1;
  return 5;
};

export const InfaqChronologicalHeatmap: React.FC<InfaqChronologicalHeatmapProps> = ({
  records,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [viewGranularity, setViewGranularity] = useState<'week' | 'day'>('week');
  const [metricMode, setMetricMode] = useState<'txCount' | 'infaqAmount'>('txCount');
  const [dataSourceMode, setDataSourceMode] = useState<'combined' | 'liveOnly'>('combined');
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [containerWidth, setContainerWidth] = useState<number>(820);

  const [hoveredCell, setHoveredCell] = useState<{
    cell: HeatmapCell;
    x: number;
    y: number;
  } | null>(null);

  // Track responsive container width
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        const w = containerRef.current.clientWidth;
        if (w > 0) setContainerWidth(w);
      }
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    window.addEventListener('resize', updateWidth);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, [isExpanded]);

  // Aggregate live Infaq records + optional historical baseline into 7x24 matrix
  const { weeklyCells, dailyCells, peakSummary } = useMemo(() => {
    const matrix: HeatmapCell[][] = DAYS.map((dayLabel, dayIndex) =>
      HOURS.map((hour) => {
        const baselineCount =
          dataSourceMode === 'combined'
            ? Math.round(getBaselineHourWeight(hour, dayIndex) * BASELINE_DAY_WEIGHTS[dayIndex])
            : 0;
        return {
          dayIndex,
          dayLabel,
          hour,
          hourLabel: `${hour.toString().padStart(2, '0')}:00`,
          txCount: baselineCount,
          infaqAmount: baselineCount * 1500,
          prayerWindow: getPrayerWindowLabel(hour, dayIndex),
        };
      })
    );

    // Fold real recorded transactions from Infaq history onto the chronological grid
    records.forEach((rec) => {
      const parsedDate = new Date(rec.timestamp);
      if (!isNaN(parsedDate.getTime())) {
        // Convert JS getDay() (0=Sun..6=Sat) -> 0=Mon..6=Sun
        const jsDay = parsedDate.getDay();
        const dayIndex = jsDay === 0 ? 6 : jsDay - 1;
        const hour = parsedDate.getHours();
        const cell = matrix[dayIndex]?.[hour];
        if (cell) {
          cell.txCount += 1;
          cell.infaqAmount += rec.infaqAdminFee;
        }
      }
    });

    const flatWeekly = matrix.flat();

    // Daily aggregated view (24 hours summed across the week)
    const daily: HeatmapCell[] = HOURS.map((hour) => {
      const hourSlices = matrix.map((dayRow) => dayRow[hour]);
      const txSum = hourSlices.reduce((acc, c) => acc + c.txCount, 0);
      const infaqSum = hourSlices.reduce((acc, c) => acc + c.infaqAmount, 0);
      return {
        dayIndex: 0,
        dayLabel: 'Semua Hari',
        hour,
        hourLabel: `${hour.toString().padStart(2, '0')}:00`,
        txCount: txSum,
        infaqAmount: infaqSum,
        prayerWindow: getPrayerWindowLabel(hour, 4),
      };
    });

    const activeDataset = viewGranularity === 'week' ? flatWeekly : daily;
    const peakCell =
      d3.greatest(activeDataset, (d) =>
        metricMode === 'txCount' ? d.txCount : d.infaqAmount
      ) || activeDataset[0];

    const totalTx = activeDataset.reduce((acc, c) => acc + c.txCount, 0);
    const totalInfaq = activeDataset.reduce((acc, c) => acc + c.infaqAmount, 0);

    return {
      weeklyCells: flatWeekly,
      dailyCells: daily,
      peakSummary: {
        peakCell,
        totalTx,
        totalInfaq,
      },
    };
  }, [records, dataSourceMode, viewGranularity, metricMode]);

  // Render D3 heatmap SVG
  useEffect(() => {
    if (!isExpanded || !svgRef.current) return;

    const svgEl = d3.select(svgRef.current);
    svgEl.selectAll('*').remove();

    const margin =
      viewGranularity === 'week'
        ? { top: 28, right: 16, bottom: 18, left: 42 }
        : { top: 28, right: 16, bottom: 48, left: 42 };

    const effectiveWidth = Math.max(540, containerWidth);
    const innerWidth = effectiveWidth - margin.left - margin.right;
    const cellHeight = viewGranularity === 'week' ? 28 : 72;
    const yRows = viewGranularity === 'week' ? DAYS : ['Agregat'];
    const innerHeight = yRows.length * cellHeight;
    const totalHeight = innerHeight + margin.top + margin.bottom;

    svgEl
      .attr('width', effectiveWidth)
      .attr('height', totalHeight)
      .attr('viewBox', `0 0 ${effectiveWidth} ${totalHeight}`);

    const g = svgEl
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const dataset = viewGranularity === 'week' ? weeklyCells : dailyCells;

    // X Scale (24 hours)
    const xScale = d3
      .scaleBand<string>()
      .domain(HOURS.map((h) => h.toString()))
      .range([0, innerWidth])
      .padding(0.08);

    // Y Scale (Days of week or Single Aggregated Day Row)
    const yScale = d3
      .scaleBand<string>()
      .domain(yRows)
      .range([0, innerHeight])
      .padding(0.12);

    // Color Scale using D3 sequential interpolation
    const maxValue: number =
      d3.max<HeatmapCell, number>(dataset, (d) =>
        metricMode === 'txCount' ? d.txCount : d.infaqAmount
      ) || 1;

    const colorScale = d3
      .scaleSequential<string>()
      .domain([0, maxValue])
      .interpolator(
        d3.interpolateRgbBasis([
          '#ecfdf5', // emerald-50
          '#a7f3d0', // emerald-200
          '#34d399', // emerald-400
          '#059669', // emerald-600
          '#065f46', // emerald-800
          '#d97706', // amber-600 (peak hot spot highlight)
        ])
      );

    // Top X-Axis (Hours)
    const xAxis = d3
      .axisTop(xScale)
      .tickFormat((val) => {
        const h = parseInt(val, 10);
        if (effectiveWidth < 680 && h % 2 !== 0) return '';
        return `${h.toString().padStart(2, '0')}`;
      })
      .tickSize(0);

    const xAxisGroup = g
      .append('g')
      .call(xAxis)
      .call((sel) => sel.select('.domain').remove());

    xAxisGroup
      .selectAll('text')
      .attr('class', 'fill-slate-500 dark:fill-slate-400 font-mono text-[10px] font-semibold')
      .attr('dy', '-4');

    // Left Y-Axis (Days)
    const yAxis = d3.axisLeft(yScale).tickSize(0);
    const yAxisGroup = g
      .append('g')
      .call(yAxis)
      .call((sel) => sel.select('.domain').remove());

    yAxisGroup
      .selectAll('text')
      .attr('class', 'fill-slate-600 dark:fill-slate-300 font-sans text-[11px] font-bold')
      .attr('dx', '-6');

    // Draw Heatmap Cells
    const rects = g
      .selectAll('rect.heatmap-cell')
      .data<HeatmapCell>(dataset)
      .join('rect');

    rects
      .attr('class', 'heatmap-cell cursor-pointer transition-opacity')
      .attr('x', (d: HeatmapCell) => xScale(d.hour.toString()) ?? 0)
      .attr('y', (d: HeatmapCell) =>
        viewGranularity === 'week'
          ? (yScale(d.dayLabel) ?? 0)
          : (yScale('Agregat') ?? 0)
      )
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('rx', 4)
      .attr('ry', 4)
      .attr('fill', (d: HeatmapCell) => {
        const v = metricMode === 'txCount' ? d.txCount : d.infaqAmount;
        if (v === 0) return 'rgba(148, 163, 184, 0.14)';
        return colorScale(v);
      })
      .attr('stroke', (d: HeatmapCell) => {
        const v = metricMode === 'txCount' ? d.txCount : d.infaqAmount;
        return v >= maxValue * 0.85 ? '#f59e0b' : 'rgba(255,255,255,0.08)';
      })
      .attr('stroke-width', (d: HeatmapCell) => {
        const v = metricMode === 'txCount' ? d.txCount : d.infaqAmount;
        return v >= maxValue * 0.85 ? 1.5 : 0.75;
      })
      .on('mouseenter', function (event: MouseEvent, d: HeatmapCell) {
        d3.select(this).attr('stroke', '#10b981').attr('stroke-width', 2);
        const rectBounds = svgRef.current?.getBoundingClientRect();
        const mouseX = rectBounds ? event.clientX - rectBounds.left : 0;
        const mouseY = rectBounds ? event.clientY - rectBounds.top : 0;
        setHoveredCell({ cell: d, x: mouseX, y: mouseY });
      })
      .on('mousemove', function (event: MouseEvent, d: HeatmapCell) {
        const rectBounds = svgRef.current?.getBoundingClientRect();
        const mouseX = rectBounds ? event.clientX - rectBounds.left : 0;
        const mouseY = rectBounds ? event.clientY - rectBounds.top : 0;
        setHoveredCell({ cell: d, x: mouseX, y: mouseY });
      })
      .on('mouseleave', function (_event: MouseEvent, d: HeatmapCell) {
        const v = metricMode === 'txCount' ? d.txCount : d.infaqAmount;
        d3.select(this)
          .attr('stroke', v >= maxValue * 0.85 ? '#f59e0b' : 'rgba(255,255,255,0.08)')
          .attr('stroke-width', v >= maxValue * 0.85 ? 1.5 : 0.75);
        setHoveredCell(null);
      });

    // In Daily view, also overlay value labels inside cells + prayer window annotations below
    if (viewGranularity === 'day') {
      const valueLabels = g
        .selectAll('text.cell-val')
        .data<HeatmapCell>(dataset)
        .join('text');

      valueLabels
        .attr('class', 'cell-val pointer-events-none font-mono font-bold text-[9px]')
        .attr('x', (d: HeatmapCell) => (xScale(d.hour.toString()) ?? 0) + xScale.bandwidth() / 2)
        .attr('y', (yScale('Agregat') ?? 0) + yScale.bandwidth() / 2 + 3)
        .attr('text-anchor', 'middle')
        .attr('fill', (d: HeatmapCell) => {
          const v = metricMode === 'txCount' ? d.txCount : d.infaqAmount;
          return v > maxValue * 0.5 ? '#ffffff' : '#0f172a';
        })
        .text((d: HeatmapCell) => {
          const v = metricMode === 'txCount' ? d.txCount : d.infaqAmount;
          if (v === 0) return '-';
          if (metricMode === 'txCount') return `${v}`;
          return v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`;
        });

      const prayerMarkers = [
        { hour: 4, label: 'Subuh' },
        { hour: 12, label: 'Dzuhur / Jumat' },
        { hour: 15, label: 'Ashar' },
        { hour: 18, label: 'Maghrib' },
        { hour: 19, label: 'Isya' },
      ];

      prayerMarkers.forEach((m) => {
        const xPos = (xScale(m.hour.toString()) ?? 0) + xScale.bandwidth() / 2;
        g.append('text')
          .attr('x', xPos)
          .attr('y', innerHeight + 18)
          .attr('text-anchor', 'middle')
          .attr('class', 'fill-emerald-600 dark:fill-emerald-400 font-sans text-[9px] font-bold')
          .text(m.label);
      });
    }
  }, [
    isExpanded,
    containerWidth,
    weeklyCells,
    dailyCells,
    viewGranularity,
    metricMode,
  ]);

  return (
    <div
      id="infaq-chronological-heatmap"
      className="bg-white dark:bg-[#121215] rounded-2xl border border-slate-200 dark:border-white/[0.08] p-5 shadow-sm space-y-4 transition-all"
    >
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-white/[0.08]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
                <span>Peta Panas Kronologis Waktu Puncak Infaq (D3 Heatmap)</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Visualisasi intensitas transaksi & infaq kas masjid per jam dan hari untuk mengidentifikasi periode trafik tinggi.
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Granularity: Week vs Day */}
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-white/[0.04] p-1 border border-slate-200 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setViewGranularity('week');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
                viewGranularity === 'week'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Calendar className="w-3 h-3" />
              <span>7 Hari × 24 Jam</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setViewGranularity('day');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
                viewGranularity === 'day'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Clock className="w-3 h-3" />
              <span>Profil Harian</span>
            </button>
          </div>

          {/* Metric Switcher: Count vs Rupiah */}
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-white/[0.04] p-1 border border-slate-200 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setMetricMode('txCount');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                metricMode === 'txCount'
                  ? 'bg-slate-800 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Frekuensi Tx
            </button>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setMetricMode('infaqAmount');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                metricMode === 'infaqAmount'
                  ? 'bg-slate-800 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Nominal Infaq (Rp)
            </button>
          </div>

          {/* Data Scope Toggle */}
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setDataSourceMode((prev) => (prev === 'combined' ? 'liveOnly' : 'combined'));
            }}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
              dataSourceMode === 'combined'
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
            }`}
            title="Beralih antara pola trafik historis + live vs hanya transaksi tercatat saat ini"
          >
            {dataSourceMode === 'combined' ? 'Pola Historis + Live' : `Hanya Live (${records.length} Tx)`}
          </button>

          {/* Collapse/Expand Button */}
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setIsExpanded((prev) => !prev);
            }}
            className="p-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors"
            title={isExpanded ? 'Ciutkan heatmap' : 'Tampilkan heatmap'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-4 animate-fade-in">
          {/* Peak Insights Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">
                  Waktu Puncak Tertinggi
                </span>
                <div className="font-extrabold text-slate-900 dark:text-white">
                  {viewGranularity === 'week'
                    ? `${FULL_DAYS[peakSummary.peakCell.dayIndex]}, ${peakSummary.peakCell.hourLabel}`
                    : `Pukul ${peakSummary.peakCell.hourLabel} WIB`}
                </div>
                <span className="text-[10px] text-amber-700/90 dark:text-amber-300/90 font-medium">
                  {peakSummary.peakCell.prayerWindow}
                </span>
              </div>
              <div className="text-right font-mono">
                <div className="text-sm font-black text-amber-600 dark:text-amber-400">
                  {peakSummary.peakCell.txCount} Tx
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Rp {peakSummary.peakCell.infaqAmount.toLocaleString('id-ID')}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                  Total Sampel Trafik
                </span>
                <div className="font-extrabold text-slate-900 dark:text-white font-mono">
                  {peakSummary.totalTx.toLocaleString('id-ID')} Transaksi
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  {dataSourceMode === 'combined' ? 'Mingguan + Mutasi Live' : 'Dari Buku Kas Tercatat'}
                </span>
              </div>
              <TrendingUp className="w-5 h-5 text-emerald-500 shrink-0" />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Rekomendasi Operasional DKM
                </span>
                <div className="font-bold text-slate-800 dark:text-slate-200 text-[11px] leading-snug">
                  Siapkan QRIS Tromol prioritas saat{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    Sholat Jumat (11:00–13:00) & Maghrib-Isya
                  </strong>
                </div>
              </div>
              <Sparkles className="w-5 h-5 text-amber-400 shrink-0 ml-2" />
            </div>
          </div>

          {/* D3 SVG Canvas Wrapper with Interactive Tooltip */}
          <div
            ref={containerRef}
            className="relative w-full overflow-x-auto rounded-xl bg-slate-50/70 dark:bg-[#0B0B0E] border border-slate-200/80 dark:border-white/[0.06] p-3"
          >
            <svg ref={svgRef} className="block select-none" />

            {/* Floating Interactive Tooltip */}
            {hoveredCell && (
              <div
                className="pointer-events-none absolute z-20 px-3 py-2 rounded-xl bg-slate-900/95 text-white border border-emerald-500/40 shadow-xl text-xs min-w-[190px] backdrop-blur-xs"
                style={{
                  left: Math.min(Math.max(12, hoveredCell.x + 14), containerWidth - 210),
                  top: Math.max(8, hoveredCell.y - 68),
                }}
              >
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-white/10">
                  <span className="font-extrabold text-emerald-300">
                    {viewGranularity === 'week'
                      ? `${FULL_DAYS[hoveredCell.cell.dayIndex]}, ${hoveredCell.cell.hourLabel}`
                      : `Pukul ${hoveredCell.cell.hourLabel}–${hoveredCell.cell.hour.toString().padStart(2, '0')}:59`}
                  </span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-semibold">
                    {hoveredCell.cell.prayerWindow}
                  </span>
                </div>
                <div className="pt-1.5 space-y-0.5 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Frekuensi:</span>
                    <span className="font-bold text-white">{hoveredCell.cell.txCount} Transaksi</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Infaq Masuk:</span>
                    <span className="font-bold text-emerald-400">
                      Rp {hoveredCell.cell.infaqAmount.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Color Scale Legend & Info Footer */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
            <div className="flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>
                Arahkan kursor ke sel jam untuk melihat rincian waktu sholat & volume Infaq. Transaksi baru otomatis memperbarui heatmap.
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] font-semibold">Rendah</span>
              <div className="flex items-center gap-1">
                {[
                  'rgba(148, 163, 184, 0.25)',
                  '#a7f3d0',
                  '#34d399',
                  '#059669',
                  '#065f46',
                  '#d97706',
                ].map((bg, i) => (
                  <span
                    key={i}
                    className="w-4 h-3 rounded-xs border border-black/10 dark:border-white/10"
                    style={{ backgroundColor: bg }}
                  />
                ))}
              </div>
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">Puncak</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
