import React, { useMemo, useState } from 'react';
import {
  Globe2,
  Compass,
  Building2,
  Cpu,
  Leaf,
  ShieldCheck,
  Handshake,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Check,
  Maximize2,
  X,
  FileCode2,
  Presentation,
  Layers,
  Lock,
  Printer,
} from 'lucide-react';
import { Language, NavigationTab, Transaction, Voucher } from '../../types';
import { sounds } from '../../utils/soundEffects';
import { SdgImpactCalculator } from '../SdgImpactCalculator';

interface SdgInfrastructureTabProps {
  currentLang: Language;
  vouchers: Voucher[];
  transactions: Transaction[];
  onNavigateTab: (tab: NavigationTab) => void;
  onShowToast: (message: string) => void;
}

type BrochureArtifactKey = 'vh_500k' | 'pegadaian_amanah' | 'halalcity_ibo' | 'property_dirham';
type WorkspaceTrack = 'architecture' | 'proposal';
type PartnerAudience = 'investor_esg' | 'pegadaian_bank' | 'ziswaf_regulator';

interface BrochureArtifact {
  id: BrochureArtifactKey;
  title: string;
  sdgTags: string;
  legacySnippet: string;
  legacyLimitation: string;
  digitalSolution: string;
  targetTab: NavigationTab;
  targetLabel: string;
}

const BROCHURE_ARTIFACTS: BrochureArtifact[] = [
  {
    id: 'vh_500k',
    title: 'Voucher Perdana VH. 500.000 & Seminar',
    sdgTags: 'SDG 9 · SDG 12',
    legacySnippet:
      'Voucher kertas fisik senilai Rp 500.000,- dengan kode/ID cetak (global.voucher.islamicity.tv) yang wajib dibawa fisik saat menghadiri acara.',
    legacyLimitation:
      'Biaya cetak tinggi, rentan hilang atau rusak, serta sulit melacak validitas kepemilikan saat penukaran.',
    digitalSolution:
      'Tokenisasi voucher digital dengan QR dinamis terenkripsi AES-256-GCM, pencatatan saldo real-time, dan validasi instan melalui Dompet Digital Mobile.',
    targetTab: 'vouchers',
    targetLabel: 'Buka Kelola Voucher',
  },
  {
    id: 'pegadaian_amanah',
    title: 'Pembiayaan Voucher Haji Pegadaian Syariah Amanah',
    sdgTags: 'SDG 1 · SDG 10 · SDG 16',
    legacySnippet:
      'Pinjaman Voucher Haji (VH 50–200 Juta) dan Pembiayaan 5–450 Juta (tenor 12–60 bulan, Mu’nah 0,8%) dengan syarat copy KTP, KK, Slip Gaji, SKU, dan estimasi cair 3 hari.',
    legacyLimitation:
      'Verifikasi berkas fisik memperlambat persetujuan analis & deputi bisnis, serta membatasi jangkauan pengusaha mikro di luar area outlet.',
    digitalSolution:
      'Integrasi e-KYC digital menggantikan fotokopi berkas fisik, mempercepat underwriting amanah syariah, dan membuka akses pembiayaan bagi segmen unbanked/underbanked.',
    targetTab: 'security',
    targetLabel: 'Buka Keamanan & e-KYC',
  },
  {
    id: 'halalcity_ibo',
    title: 'IBO HalalCity Franchise & Agen Distributor Halal',
    sdgTags: 'SDG 8 · SDG 12',
    legacySnippet:
      'Rekrutmen Agen Distributor Pedagang Halal (HalalCity Franchise Business Opportunity · Stand 212 Menara UKM Smesco) untuk ritel barang dan jasa halal.',
    legacyLimitation:
      'Pencatatan komisi agen manual dan sulit memastikan voucher benar-benar dibelanjakan pada rantai pasok pedagang halal tersertifikasi.',
    digitalSolution:
      'Merchant whitelisting berbasis kategori produk halal, skema closed-loop & open-loop settlement QRIS Syariah, serta pembagian insentif/ujrah agen otomatis.',
    targetTab: 'mobile_wallet',
    targetLabel: 'Buka Dompet & POS Halal',
  },
  {
    id: 'property_dirham',
    title: 'Subsidi Voucher Properti, Global 313 & 10 Dirham',
    sdgTags: 'SDG 9 · SDG 17',
    legacySnippet:
      'Integrasi lintas program mulai dari Subsidi Gratis Voucher Property, perjalanan ibadah (Arminareka / Global 313), hingga nilai lindung 10 Dirham (29,75 gr).',
    legacyLimitation:
      'Unit bisnis perjalanan, properti, ritel, dan lembaga keuangan berjalan terfragmentasi tanpa satu buku besar terpadu.',
    digitalSolution:
      'Satu arsitektur Open API (SNAP-BI & BI-FAST) dengan kontrak akad terverifikasi (Wakalah, Wadiah, Mudharabah, Hibah) dalam ekosistem IslamiCityPay.',
    targetTab: 'banking_api',
    targetLabel: 'Buka Gateway API Syariah',
  },
];

const SDG_MATRIX_ROWS: {
  pillar: string;
  focus: string;
  legacyProblem: string;
  digitalSolution: string;
  moduleTab: NavigationTab;
  moduleLabel: string;
}[] = [
  {
    pillar: 'SDG 1 & 8',
    focus: 'Ekonomi & UMKM Halal',
    legacyProblem:
      'Distribusi voucher terbatas pada event atau seminar fisik; pencatatan komisi agen distributor masih manual.',
    digitalSolution:
      'Sistem referral & insentif ujrah agen otomatis, pembayaran QRIS Syariah, dan micro-voucher modal kerja pedagang halal.',
    moduleTab: 'masjid_pay',
    moduleLabel: 'Smart MasjidPay',
  },
  {
    pillar: 'SDG 9',
    focus: 'Infrastruktur Digital',
    legacyProblem:
      'Voucher kertas VH 500.000 rentan hilang/rusak; verifikasi dokumen pembiayaan Pegadaian Syariah memerlukan berkas fotokopi fisik.',
    digitalSolution:
      'Tokenisasi voucher digital berbasis cloud, validasi QR AES-256-GCM, integrasi e-KYC, dan settlement real-time lembaga keuangan.',
    moduleTab: 'vouchers',
    moduleLabel: 'Kelola Voucher',
  },
  {
    pillar: 'SDG 12',
    focus: 'Konsumsi Halal & Nol Limbah',
    legacyProblem:
      'Sulit memantau apakah voucher benar-benar dibelanjakan pada merchant halal serta tingginya limbah cetak brosur dan kupon.',
    digitalSolution:
      'Programmable voucher dengan merchant whitelisting kategori halal, pelacakan transaksi end-to-end, dan penghapusan kupon kertas.',
    moduleTab: 'mobile_wallet',
    moduleLabel: 'Dompet Digital',
  },
  {
    pillar: 'SDG 16 & 17',
    focus: 'Tata Kelola & Kemitraan',
    legacyProblem:
      'Fragmentasi antar unit travel Haji, properti, ritel, bank syariah, dan lembaga ZISWAF serta keterlambatan audit pencairan.',
    digitalSolution:
      'Audit trail SHA-256 real-time, kepatuhan akad DSN-MUI & regulasi BI/OJK, serta integrasi kemitraan ZISWAF multi-pihak.',
    moduleTab: 'audit_log',
    moduleLabel: 'Audit Log & Regulasi',
  },
];

const formatIdr = (value: number): string =>
  `Rp ${Math.round(value).toLocaleString('id-ID')}`;

export const SdgInfrastructureTab: React.FC<SdgInfrastructureTabProps> = ({
  currentLang,
  vouchers,
  transactions,
  onNavigateTab,
  onShowToast,
}) => {
  const [selectedArtifactId, setSelectedArtifactId] =
    useState<BrochureArtifactKey>('vh_500k');
  const [workspaceTrack, setWorkspaceTrack] =
    useState<WorkspaceTrack>('architecture');
  const [partnerAudience, setPartnerAudience] =
    useState<PartnerAudience>('investor_esg');
  const [isBrochureZoomed, setIsBrochureZoomed] = useState(false);
  const [brochureLoadError, setBrochureLoadError] = useState(false);
  const [copiedDoc, setCopiedDoc] = useState<'arch' | 'proposal' | null>(null);

  const selectedArtifact = useMemo(
    () =>
      BROCHURE_ARTIFACTS.find((a) => a.id === selectedArtifactId) ||
      BROCHURE_ARTIFACTS[0],
    [selectedArtifactId]
  );

  // Compute live SDG metrics directly from active vouchers & transactions
  const liveMetrics = useMemo(() => {
    const totalVoucherLiquidity = vouchers.reduce(
      (sum, v) => sum + v.faceValue,
      0
    );
    const totalTxVolume = transactions.reduce((sum, tx) => sum + tx.amount, 0);
    const totalUjrahAndInfaq = transactions.reduce(
      (sum, tx) => sum + tx.feeUjrah,
      0
    );
    const ziswafAndHajjCount = vouchers.filter(
      (v) =>
        v.category === 'ziswaf' ||
        v.category === 'umrah_hajj' ||
        v.category === 'halal_mart'
    ).length;

    // Estimated paper sheets saved: voucher printouts + physical KTP/KK/Slip Gaji forms replaced
    const estimatedPaperSavedSheets =
      vouchers.length * 4 + transactions.length * 2;
    const tamperProofCount = transactions.filter((t) => t.isTamperProof).length;

    return {
      totalVoucherLiquidity,
      totalTxVolume,
      totalUjrahAndInfaq,
      ziswafAndHajjCount,
      estimatedPaperSavedSheets,
      tamperProofCount,
    };
  }, [vouchers, transactions]);

  const architectureSpecMarkdown = useMemo(() => {
    return `# Cetak Biru Arsitektur Teknis: IslamiCityPay Digital Voucher (Berbasis SDGs)

## 1. Lapisan Tokenisasi & Smart Voucher (SDG 9 & SDG 12)
- Pengganti Voucher Fisik (VH. 500.000, Voucher Haji, Voucher Properti) menjadi token digital terenkripsi AES-256-GCM.
- Programmable Money Guardrail: Validasi kategori merchant halal (halal_mart, umrah_hajj, ziswaf, islamic_education, masjid_community).
- Anti-Double Spend Nonce & QR Payload terverifikasi kriptografi secara real-time di POS merchant maupun Mobile Wallet.

## 2. Lapisan Inklusi & Biometric e-KYC (SDG 1, SDG 10 & SDG 16)
- Menggantikan berkas fotokopi fisik (KTP, KK, Slip Gaji, SKU) pada skema pembiayaan Pegadaian Syariah Amanah / Bank Syariah.
- Dukungan pembiayaan mikro pengusaha halal (tenor 12-60 bulan, plafon 5-450 Juta) tanpa hambatan geografis.
- Mode Offline-First IndexedDB dengan sinkronisasi tertunda saat koneksi jaringan pelaku UMKM pulih.

## 3. Lapisan Interoperabilitas & Settlement Syariah (SDG 8 & SDG 17)
- Gateway terstandar SNAP-BI, BI-FAST Syariah, ISO 20022, dan QRIS Nasional (BSI, Muamalat, BCA Syariah, Pegadaian Syariah).
- Routing otomatis pembagian komisi agen/IBO HalalCity serta penyaluran 100% admin fee transaksi menjadi Infaq Masjid (Smart MasjidPay).

## 4. Lapisan Audit Trail & Tata Kelola DSN-MUI (SDG 16)
- Buku besar immutable dengan tanda tangan SHA-256 pada setiap siklus ISSUE, REDEEM, TRANSFER, dan DISBURSE (${liveMetrics.tamperProofCount} transaksi tersegel aktif).
- Metrik Dampak Saat Ini: ${vouchers.length} voucher beredar (likuiditas ${formatIdr(
      liveMetrics.totalVoucherLiquidity
    )}), ${liveMetrics.estimatedPaperSavedSheets} lembar dokumen kertas terhemat.`;
  }, [liveMetrics, vouchers.length]);

  const proposalDraftText = useMemo(() => {
    const audienceHeader: Record<PartnerAudience, string> = {
      investor_esg:
        'PROPOSAL KEMITRAAN STRATEGIS & INVESTASI IMPACT FINTECH (SDGs & ESG ALIGNED)',
      pegadaian_bank:
        'PROPOSAL INTEGRASI DIGITAL VOUCHER & PEMBIAYAAN SYARIAH (BANKING / PEGADAIAN SYARIAH)',
      ziswaf_regulator:
        'DOKUMEN PENYELARASAN PENYALURAN ZISWAF DIGITAL TERPROGRAM & TATA KELOLA REGTECH',
    };

    const audienceFocus: Record<PartnerAudience, string> = {
      investor_esg:
        'Menghubungkan pertumbuhan ekonomi riil jaringan IBO HalalCity Franchise dan transaksi ibadah Haji/Umrah dengan standar terukur ESG & SDGs (SDG 1, 8, 9, 10, 12, 16, 17).',
      pegadaian_bank:
        'Mendigitalkan alur pembiayaan Voucher Haji (VH 50-200 Juta) dan pembiayaan mikro (5-450 Juta) dari proses berkas fisik 3 hari menjadi verifikasi e-KYC & pencairan voucher real-time.',
      ziswaf_regulator:
        'Memastikan 100% dana ZISWAF dan donasi Infaq admin fee tersalurkan melalui programmable voucher yang hanya dapat dibelanjakan pada merchant halal & rekening masjid terverifikasi.',
    };

    return `${audienceHeader[partnerAudience]}
Platform: IslamiCityPay Digital Voucher Infrastructure

1. Latar Belakang Transformasi
Menjawab keterbatasan sistem voucher brosur konvensional (Voucher Perdana VH. 500.000, IBO HalalCity Franchise, Subsidi Voucher Properti, dan skema Pegadaian Syariah Amanah), IslamiCityPay membangun infrastruktur voucher digital end-to-end berbasis kepatuhan Syariah DSN-MUI dan kerangka kerja Sustainable Development Goals (SDGs).

2. Fokus Nilai Tambah Mitra
${audienceFocus[partnerAudience]}

3. Traksi & Metrik Dampak Live Platform
- Total Likuiditas Voucher Digital: ${formatIdr(liveMetrics.totalVoucherLiquidity)} (${vouchers.length} voucher aktif/terkelola)
- Volume Transaksi Terselesaikan: ${formatIdr(liveMetrics.totalTxVolume)} (${transactions.length} transaksi tercatat)
- Kontribusi Ujrah & Infaq Kas Masjid: ${formatIdr(liveMetrics.totalUjrahAndInfaq)}
- Efisiensi Zero-Paper (SDG 12): ±${liveMetrics.estimatedPaperSavedSheets} lembar voucher & berkas fisik tereduksi
- Integritas Audit (SDG 16): ${liveMetrics.tamperProofCount}/${transactions.length} transaksi tersegel SHA-256 & E2EE AES-256-GCM

4. Peta Jalan Kolaborasi 90 Hari
- Fase 1 (Hari 1-30): Integrasi Sandbox API (SNAP-BI / QRIS) dan onboarding katalog merchant halal IBO & DKM Masjid mitra.
- Fase 2 (Hari 31-60): Piloting e-KYC digital untuk pembiayaan mikro & voucher Haji/Umrah tanpa fotokopi berkas fisik.
- Fase 3 (Hari 61-90): Peluncuran laporan dampak ESG/SDGs otomatis untuk manajemen eksekutif, regulator (BI/OJK), dan Dewan Syariah.`;
  }, [partnerAudience, liveMetrics, vouchers.length, transactions.length]);

  const handleCopyText = async (content: string, kind: 'arch' | 'proposal') => {
    sounds.playClick();
    try {
      await navigator.clipboard.writeText(content);
      setCopiedDoc(kind);
      onShowToast(
        kind === 'arch'
          ? 'Spesifikasi arsitektur teknis berhasil disalin ke clipboard.'
          : 'Draf proposal kemitraan SDGs berhasil disalin ke clipboard.'
      );
      setTimeout(() => setCopiedDoc(null), 2500);
    } catch {
      onShowToast('Gagal menyalin otomatis. Silakan blok teks untuk menyalin manual.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" id="sdg-infrastructure-tab">
      {/* Top Strategic Header & 4 Live SDG Impact KPI Strip */}
      <section className="rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-white/[0.06]">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                Peta Jalan SDGs &amp; ESG
              </span>
              <span aria-hidden="true">·</span>
              <span>Transformasi Brosur Fisik ke Smart Digital Voucher</span>
              <span aria-hidden="true">·</span>
              <span>Kepatuhan DSN-MUI &amp; RegTech</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Peranan SDGs dalam Infrastruktur IslamiCityPay Digital Voucher
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Menyelaraskan warisan ekosistem bisnis IslamiCity—mulai dari Voucher Perdana VH 500.000, pembiayaan Haji Pegadaian Syariah Amanah, hingga jaringan IBO HalalCity Franchise—menjadi infrastruktur keuangan inklusif terukur dampaknya.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setWorkspaceTrack('architecture');
                document
                  .getElementById('sdg-strategy-workspace')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#18181D] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-800 dark:text-slate-100 text-xs font-semibold border border-slate-200 dark:border-white/[0.08] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <FileCode2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Arsitektur Teknis</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setWorkspaceTrack('proposal');
                document
                  .getElementById('sdg-strategy-workspace')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>Draf Proposal Mitra</span>
            </button>
          </div>
        </div>

        {/* 4-Column Live SDG KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sdg-metric-card-enter sdg-stagger-0 group p-4 rounded-xl bg-slate-50 dark:bg-[#18181D] border border-slate-200/80 dark:border-white/[0.06] hover:border-emerald-500/40 dark:hover:border-emerald-500/40 hover:scale-[1.025] hover:-translate-y-0.5 hover:shadow-md transition-[transform,border-color,box-shadow] duration-200 ease-out space-y-1 cursor-default will-change-transform">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>SDG 1, 8 &amp; 10 · Inklusi UMKM &amp; Haji</span>
              <Handshake className="w-4 h-4 text-emerald-500 shrink-0 transition-transform duration-200 group-hover:scale-110" />
            </div>
            <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">
              {formatIdr(liveMetrics.totalVoucherLiquidity)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {liveMetrics.ziswafAndHajjCount} instrumen ZISWAF, Haji &amp; UMKM
            </div>
          </div>

          <div className="sdg-metric-card-enter sdg-stagger-1 group p-4 rounded-xl bg-slate-50 dark:bg-[#18181D] border border-slate-200/80 dark:border-white/[0.06] hover:border-teal-500/40 dark:hover:border-teal-500/40 hover:scale-[1.025] hover:-translate-y-0.5 hover:shadow-md transition-[transform,border-color,box-shadow] duration-200 ease-out space-y-1 cursor-default will-change-transform">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>SDG 9 · Smart Tokenization</span>
              <Cpu className="w-4 h-4 text-teal-500 shrink-0 transition-transform duration-200 group-hover:scale-110" />
            </div>
            <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">
              {vouchers.length} Smart Token
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              AES-256-GCM &amp; QR Dinamis Aktif
            </div>
          </div>

          <div className="sdg-metric-card-enter sdg-stagger-2 group p-4 rounded-xl bg-slate-50 dark:bg-[#18181D] border border-slate-200/80 dark:border-white/[0.06] hover:border-emerald-500/40 dark:hover:border-emerald-500/40 hover:scale-[1.025] hover:-translate-y-0.5 hover:shadow-md transition-[transform,border-color,box-shadow] duration-200 ease-out space-y-1 cursor-default will-change-transform">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>SDG 12 · Pengurangan Limbah Kertas</span>
              <Leaf className="w-4 h-4 text-emerald-500 shrink-0 transition-transform duration-200 group-hover:scale-110" />
            </div>
            <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">
              ~{liveMetrics.estimatedPaperSavedSheets} Lembar
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Tanpa brosur kupon &amp; fotokopi KTP/KK
            </div>
          </div>

          <div className="sdg-metric-card-enter sdg-stagger-3 group p-4 rounded-xl bg-slate-50 dark:bg-[#18181D] border border-slate-200/80 dark:border-white/[0.06] hover:border-amber-500/40 dark:hover:border-amber-500/40 hover:scale-[1.025] hover:-translate-y-0.5 hover:shadow-md transition-[transform,border-color,box-shadow] duration-200 ease-out space-y-1 cursor-default will-change-transform">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>SDG 16 &amp; 17 · Audit &amp; Kemitraan</span>
              <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0 transition-transform duration-200 group-hover:scale-110" />
            </div>
            <div className="text-lg font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              {liveMetrics.tamperProofCount}/{transactions.length} Tervalidasi
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Audit trail SHA-256 real-time
            </div>
          </div>
        </div>
      </section>

      {/* Interactive SDG Impact Calculator: Micro-Voucher Economic Uplift & Paperless Carbon Offset */}
      <SdgImpactCalculator
        currentLang={currentLang}
        defaultVoucherCount={Math.max(1000, vouchers.length * 250)}
        onShowToast={onShowToast}
      />

      {/* Split Section: Heritage Brochure vs Interactive Digitization Mapping */}
      <section className="rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-white/[0.06]">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-500" />
              <span>Digitalisasi Brosur Warisan ke Infrastruktur IslamiCityPay</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Klik komponen brosur untuk memetakan proses manual lama ke modul digital IslamiCityPay.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setIsBrochureZoomed(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#18181D] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-white/[0.08] self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Perbesar Brosur Asli</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 items-stretch">
          {/* Left 5 cols: Attached Brochure Preview */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] overflow-hidden">
            {!brochureLoadError ? (
              <div
                onClick={() => {
                  sounds.playClick();
                  setIsBrochureZoomed(true);
                }}
                className="relative flex-1 min-h-[340px] cursor-zoom-in group bg-slate-900/5 dark:bg-black/30 flex items-center justify-center p-3"
              >
                <img
                  src="/assets/aistudio/image_3ff713f4.png"
                  alt="Brosur IslamiCityPay IBO HalalCity Franchise, Voucher Perdana VH 500.000, dan Model Bisnis Pegadaian Syariah Amanah"
                  referrerPolicy="no-referrer"
                  onError={() => setBrochureLoadError(true)}
                  className="w-full h-full max-h-[460px] object-contain rounded-lg transition-transform duration-200 group-hover:scale-[1.01]"
                />
              </div>
            ) : (
              <div className="flex-1 min-h-[340px] p-6 flex flex-col items-center justify-center text-center space-y-2">
                <Globe2 className="w-8 h-8 text-emerald-500" />
                <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Arsip Brosur Fisik IslamiCityPay
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                  IBO HalalCity Franchise · Voucher Perdana VH 500.000 · Subsidi Voucher Property · Pegadaian Syariah Amanah
                </p>
              </div>
            )}

            <div className="px-4 py-3 border-t border-slate-200 dark:border-white/[0.06] text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
              <span>Arsip Brosur Konvensional (VH. 500.000 &amp; Pegadaian Amanah)</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">
                Referensi Primer
              </span>
            </div>
          </div>

          {/* Right 7 cols: Interactive Vertical Digitization Inspector */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
            {/* Artifact Switcher Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BROCHURE_ARTIFACTS.map((item) => {
                const isActive = item.id === selectedArtifactId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setSelectedArtifactId(item.id);
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors space-y-1 ${
                      isActive
                        ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-500/60'
                        : 'bg-slate-50/70 dark:bg-[#16161A] border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.18]'
                    }`}
                  >
                    <div className="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      {item.sdgTags}
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {item.title}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Artifact Detail Breakdown */}
            <div className="flex-1 p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-white/[0.06]">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {selectedArtifact.title}
                  </h4>
                  <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                    {selectedArtifact.sdgTags}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Kondisi pada Brosur Lama
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {selectedArtifact.legacySnippet}
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                    Keterbatasan Sistem Manual
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedArtifact.legacyLimitation}
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    Solusi Infrastruktur Digital IslamiCityPay
                  </div>
                  <p className="text-xs text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
                    {selectedArtifact.digitalSolution}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-white/[0.06] flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Terimplementasi aktif di modul sistem:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    onNavigateTab(selectedArtifact.targetTab);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span>{selectedArtifact.targetLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Peta Integrasi SDGs ke Fitur IslamiCityPay */}
      <section className="rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-500" />
            <span>Peta Integrasi SDGs ke Fitur IslamiCityPay</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Matriks keterkaitan pilar pembangunan berkelanjutan dengan kapabilitas teknis aplikasi.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/[0.08] text-slate-500 dark:text-slate-400">
                <th className="py-3 pr-4 font-semibold whitespace-nowrap">Pilar SDGs</th>
                <th className="py-3 px-4 font-semibold">Masalah pada Sistem Lama (Brosur Fisik)</th>
                <th className="py-3 px-4 font-semibold">Solusi Infrastruktur IslamiCityPay</th>
                <th className="py-3 pl-4 font-semibold text-right whitespace-nowrap">Modul Live</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
              {SDG_MATRIX_ROWS.map((row) => (
                <tr
                  key={row.pillar}
                  className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors"
                >
                  <td className="py-3.5 pr-4 align-top whitespace-nowrap">
                    <div className="font-bold font-mono text-emerald-700 dark:text-emerald-400">
                      {row.pillar}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {row.focus}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 align-top text-slate-600 dark:text-slate-300 leading-relaxed max-w-xs">
                    {row.legacyProblem}
                  </td>
                  <td className="py-3.5 px-4 align-top text-slate-800 dark:text-slate-100 leading-relaxed max-w-md font-medium">
                    {row.digitalSolution}
                  </td>
                  <td className="py-3.5 pl-4 align-top text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        onNavigateTab(row.moduleTab);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
                    >
                      <span>{row.moduleLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Dual Strategic Workspace: Technical Architecture Blueprint vs Partner/Investor Proposal Draft */}
      <section
        id="sdg-strategy-workspace"
        className="rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] p-5 sm:p-6 shadow-sm space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-white/[0.06]">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-500" />
              <span>Ruang Kerja Strategis: Arsitektur Teknis &amp; Draf Proposal Mitra</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pilih fokus antara penyusunan cetak biru teknis sistem atau draf proposal siap kirim untuk mitra perbankan &amp; investor ESG.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#18181D] border border-slate-200 dark:border-white/[0.08] self-start md:self-auto shrink-0">
            <button
              id="sdg-track-architecture-btn"
              type="button"
              onClick={() => {
                sounds.playClick();
                setWorkspaceTrack('architecture');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                workspaceTrack === 'architecture'
                  ? 'bg-white dark:bg-[#25252D] text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>Arsitektur Teknis</span>
            </button>
            <button
              id="sdg-track-proposal-btn"
              type="button"
              onClick={() => {
                sounds.playClick();
                setWorkspaceTrack('proposal');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                workspaceTrack === 'proposal'
                  ? 'bg-white dark:bg-[#25252D] text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>Draf Proposal &amp; Investor</span>
            </button>
          </div>
        </div>

        {workspaceTrack === 'architecture' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">
                    01. Smart Voucher &amp; Programmable Money Core
                  </span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400">
                    SDG 9 · 12
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Tokenisasi Voucher VH. 500.000, Haji, &amp; Properti dengan payload AES-256-GCM, nonce anti-double spend, serta aturan merchant whitelisting halal otomatis saat transaksi QR.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">
                    02. Biometric e-KYC &amp; Offline IndexedDB Queue
                  </span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400">
                    SDG 1 · 10 · 16
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Menggantikan fotokopi KTP, KK, dan slip gaji pada pembiayaan mikro/Haji Pegadaian Syariah Amanah, lengkap dengan antrean IndexedDB lokal agar merchant di area lemah sinyal tetap bertransaksi.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">
                    03. Open API Gateway &amp; Smart MasjidPay Split
                  </span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400">
                    SDG 8 · 17
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Standar SNAP-BI, BI-FAST Syariah, dan QRIS untuk settlement lintas bank syariah sekaligus memisahkan pembagian ujrah agen IBO HalalCity dan 100% infaq admin ke kas masjid.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">
                    04. Immutable Audit Ledger &amp; DSN-MUI Seal
                  </span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400">
                    SDG 16
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Setiap siklus penerbitan dan penebusan menghasilkan hash SHA-256 dan ID audit syariah yang siap diaudit oleh Bank Indonesia, OJK, maupun Dewan Pengawas Syariah.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-500" />
                <span>Ringkasan arsitektur tersinkronisasi dengan metrik transaksi langsung aplikasi.</span>
              </span>
              <button
                type="button"
                onClick={() => void handleCopyText(architectureSpecMarkdown, 'arch')}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {copiedDoc === 'arch' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Cetak Biru (Markdown)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Target Partner Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">
                  Target Audiens:
                </span>
                {(
                  [
                    { id: 'investor_esg', label: 'Investor Dampak & ESG' },
                    { id: 'pegadaian_bank', label: 'Pegadaian & Bank Syariah' },
                    { id: 'ziswaf_regulator', label: 'Lembaga ZISWAF & Regulator' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setPartnerAudience(item.id);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                      partnerAudience === item.id
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-[#16161A] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    window.print();
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#18181D] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-white/[0.08] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyText(proposalDraftText, 'proposal')}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  {copiedDoc === 'proposal' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Proposal Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Draf Proposal</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <pre className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
              {proposalDraftText}
            </pre>

            <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Draf proposal ini menyertakan angka traksi langsung dari ledger aplikasi ({vouchers.length} voucher &amp; {transactions.length} transaksi).
              </span>
            </div>
          </div>
        )}
      </section>

      {/* High-Resolution Brochure Zoom Modal */}
      {isBrochureZoomed && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsBrochureZoomed(false)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] bg-white dark:bg-[#121215] rounded-2xl border border-slate-200 dark:border-white/[0.12] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-white/[0.08]">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Brosur Fisik Referensi · IslamiCityPay &amp; Pegadaian Syariah Amanah
              </span>
              <button
                type="button"
                onClick={() => setIsBrochureZoomed(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08]"
                aria-label="Tutup pratinjau brosur"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-auto p-4 flex items-center justify-center bg-slate-100 dark:bg-[#0D0D10]">
              <img
                src="/assets/aistudio/image_3ff713f4.png"
                alt="Brosur Lengkap IslamiCityPay Digital Voucher dan Pegadaian Syariah"
                referrerPolicy="no-referrer"
                className="max-w-full h-auto rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
