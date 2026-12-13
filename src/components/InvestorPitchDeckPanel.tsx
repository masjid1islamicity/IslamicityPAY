import React, { useMemo, useState } from 'react';
import {
  Presentation,
  FileText,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Printer,
  Download,
  Building2,
  ShieldCheck,
  Leaf,
  Users,
  Coins,
  Layers,
  ArrowRight,
  Compass,
} from 'lucide-react';
import { Language, Transaction, Voucher } from '../types';
import { sounds } from '../utils/soundEffects';

interface InvestorPitchDeckPanelProps {
  currentLang: Language;
  vouchers: Voucher[];
  transactions: Transaction[];
  onShowToast: (message: string) => void;
  onZoomInfographic?: () => void;
}

type DeckMode = 'pitch_deck' | 'formal_proposal' | 'financial_projection';
type PartnerAudience = 'investor_esg' | 'pegadaian_bank' | 'travel_property' | 'ziswaf_regulator';
type AskAudience = 'investor' | 'partner';

interface SlideMeta {
  num: number;
  shortTitle: string;
  title: string;
  subtitle: string;
}

const SLIDES: SlideMeta[] = [
  {
    num: 1,
    shortTitle: 'Cover',
    title: 'IslamiCityPay: Membangun Infrastruktur Voucher Digital Syariah Berbasis SDGs',
    subtitle:
      'Transformasi Ekosistem Komunitas, Perjalanan Ibadah, UMKM Halal, dan Pembiayaan Syariah ke dalam Satu Arsitektur Digital Terintegrasi',
  },
  {
    num: 2,
    shortTitle: 'The Problem',
    title: 'Latar Belakang & Masalah Ekosistem Konvensional',
    subtitle:
      'Hambatan operasional pada distribusi voucher brosur fisik, pencatatan komisi manual, dan verifikasi pembiayaan syariah.',
  },
  {
    num: 3,
    shortTitle: 'The Solution',
    title: 'IslamiCityPay Programmable Digital Voucher Infrastructure',
    subtitle:
      'Mendigitalisasi seluruh rantai nilai melalui Smart Digital Voucher, Super-Ecosystem Halal, dan e-KYC otomatis.',
  },
  {
    num: 4,
    shortTitle: 'SDGs Core',
    title: 'Fondasi Strategis Berbasis Sustainable Development Goals (SDGs)',
    subtitle:
      'Menjadikan metrik keberlanjutan global (SDG 1, 8, 9, 10, 12, 16, 17) sebagai inti arsitektur produk & investasi.',
  },
  {
    num: 5,
    shortTitle: 'How It Works',
    title: 'Alur Kerja Ekosistem End-to-End',
    subtitle:
      'Empat tahap terotomasi dari penerbitan terprogram hingga split-settlement lintas merchant halal & agen.',
  },
  {
    num: 6,
    shortTitle: 'Market & Traction',
    title: 'Potensi Pasar Ekonomi Syariah & Aset Ekosistem Eksisting',
    subtitle:
      'Likuiditas closed-loop bernilai tinggi pada sektor Haji/Umrah, Properti, dan UMKM HalalCity Franchise.',
  },
  {
    num: 7,
    shortTitle: 'Business Model',
    title: 'Empat Mesin Pendapatan Berkelanjutan (Revenue Streams)',
    subtitle:
      'Kombinasi MDR transaksi, B2B SaaS white-label, fee pembiayaan syariah e-KYC, dan onboarding franchise.',
  },
  {
    num: 8,
    shortTitle: 'Roadmap',
    title: 'Peta Jalan Pengembangan Produk 12 Bulan',
    subtitle:
      'Eksekusi bertahap dari migrasi voucher fisik MVP hingga integrasi QRIS Open-Loop & ESG Impact Dashboard.',
  },
  {
    num: 9,
    shortTitle: 'The Ask',
    title: 'Penawaran Kemitraan Strategis & Alokasi Investasi',
    subtitle:
      'Struktur pendanaan berdampak (Seed / Strategic) dan skema sinergi langsung bagi mitra institusional syariah.',
  },
];

const SDG_ARCH_TABLE = [
  {
    pillar: 'SDG 1 & SDG 10',
    theme: 'Tanpa Kemiskinan & Berkurangnya Kesenjangan',
    implementation:
      'Digitalisasi pembiayaan mikro syariah dan distribusi voucher subsidi/produktif bagi pelaku usaha mikro serta komunitas underbanked.',
    metrics: 'Jumlah UMKM mikro terakses modal & rasio inklusi keuangan komunitas',
  },
  {
    pillar: 'SDG 8',
    theme: 'Pekerjaan Layak & Pertumbuhan Ekonomi',
    implementation:
      'Otomatisasi insentif jaringan agen, distributor, dan pedagang HalalCity melalui sistem referral dan settlement digital.',
    metrics: 'Pertumbuhan omzet merchant halal & pendapatan bersih mitra agen',
  },
  {
    pillar: 'SDG 9',
    theme: 'Industri, Inovasi, & Infrastruktur',
    implementation:
      'Transisi kupon kertas ke arsitektur API cloud-native, tokenisasi voucher QR dinamis, dan integrasi pembayaran nasional (QRIS).',
    metrics: 'Efisiensi biaya operasional & waktu settlement (hari menjadi detik)',
  },
  {
    pillar: 'SDG 12',
    theme: 'Konsumsi & Produksi Bertanggung Jawab',
    implementation:
      'Programmable voucher dengan merchant whitelisting untuk menjamin kepatuhan sertifikasi halal sekaligus menghilangkan limbah cetak.',
    metrics: '100% kepatuhan rantai pasok halal & reduksi emisi karbon kertas',
  },
  {
    pillar: 'SDG 16 & SDG 17',
    theme: 'Tata Kelola & Kemitraan',
    implementation:
      'Jejak audit SHA-256 real-time untuk tata kelola transparan serta integrasi terbuka dengan perbankan syariah, ZISWAF, dan regulator.',
    metrics: 'Akurasi pelaporan keuangan & jumlah kemitraan institusional aktif',
  },
];

const FUND_ALLOCATION = [
  { label: 'Pengembangan Teknologi, API & Keamanan e-KYC', pct: 45, barClass: 'fill-emerald-600' },
  { label: 'Akuisisi & Digitalisasi Jaringan Agen / UMKM Halal', pct: 30, barClass: 'fill-teal-500' },
  { label: 'Kepatuhan Regulasi, Lisensi BI/OJK & Audit DSN-MUI', pct: 20, barClass: 'fill-amber-500' },
  { label: 'Operasional Inti & Dukungan Ekosistem', pct: 5, barClass: 'fill-slate-500' },
];

const formatIdr = (value: number): string =>
  `Rp ${Math.round(value).toLocaleString('id-ID')}`;

export const InvestorPitchDeckPanel: React.FC<InvestorPitchDeckPanelProps> = ({
  vouchers,
  transactions,
  onShowToast,
  onZoomInfographic,
}) => {
  const [deckMode, setDeckMode] = useState<DeckMode>('pitch_deck');
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [askAudience, setAskAudience] = useState<AskAudience>('investor');

  // Formal Proposal customizer state
  const [partnerAudience, setPartnerAudience] = useState<PartnerAudience>('investor_esg');
  const [partnerOrgName, setPartnerOrgName] = useState<string>('Calon Mitra Strategis / Impact Investor');
  const [proposalSigner, setProposalSigner] = useState<string>('Tim Pengembang Infrastruktur IslamiCityPay');

  // Financial & SDG Projection interactive parameters
  const [monthlyVoucherVolume, setMonthlyVoucherVolume] = useState<number>(5000);
  const [avgTicketIdr, setAvgTicketIdr] = useState<number>(350000);
  const [mdrRatePct, setMdrRatePct] = useState<number>(1.2);
  const [b2bClientsCount, setB2bClientsCount] = useState<number>(8);
  const [monthlyEkycReferrals, setMonthlyEkycReferrals] = useState<number>(180);
  const [newAgentsPerMonth, setNewAgentsPerMonth] = useState<number>(45);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [infographicError, setInfographicError] = useState(false);

  const liveMetrics = useMemo(() => {
    const totalLiquidity = vouchers.reduce((s, v) => s + v.faceValue, 0);
    const totalTxVolume = transactions.reduce((s, t) => s + t.amount, 0);
    const totalInfaq = transactions.reduce((s, t) => s + t.feeUjrah, 0);
    const paperSaved = vouchers.length * 4 + transactions.length * 2;
    return { totalLiquidity, totalTxVolume, totalInfaq, paperSaved };
  }, [vouchers, transactions]);

  const financialModel = useMemo(() => {
    const monthlyGtv = monthlyVoucherVolume * avgTicketIdr;
    const annualGtv = monthlyGtv * 12;

    const monthlyMdrRev = monthlyGtv * (mdrRatePct / 100);
    const monthlySaasRev = b2bClientsCount * 12500000; // Rp 12.5jt/bln B2B SaaS / white-label
    const monthlyReferralRev = monthlyEkycReferrals * 275000; // Rp 275rb origination/referral fee pembiayaan syariah
    const monthlyFranchiseRev = newAgentsPerMonth * 750000; // Rp 750rb digital IBO onboarding kit

    const totalMonthlyRev = monthlyMdrRev + monthlySaasRev + monthlyReferralRev + monthlyFranchiseRev;
    const totalAnnualRev = totalMonthlyRev * 12;

    // SDG quantitative metrics over 12 months
    const annualVouchers = monthlyVoucherVolume * 12;
    const sheetsSavedAnnual = annualVouchers * 6; // average 6 physical sheets replaced
    const co2eAvoidedTons = (sheetsSavedAnnual * 4.64 + annualVouchers * 8.5) / 1_000_000;
    const annualMasjidInfaq = annualVouchers * 1500;
    const estimatedUmkmUplift = Math.round(annualGtv * 2.6);

    return {
      monthlyGtv,
      annualGtv,
      monthlyMdrRev,
      monthlySaasRev,
      monthlyReferralRev,
      monthlyFranchiseRev,
      totalMonthlyRev,
      totalAnnualRev,
      annualVouchers,
      sheetsSavedAnnual,
      co2eAvoidedTons,
      annualMasjidInfaq,
      estimatedUmkmUplift,
    };
  }, [
    monthlyVoucherVolume,
    avgTicketIdr,
    mdrRatePct,
    b2bClientsCount,
    monthlyEkycReferrals,
    newAgentsPerMonth,
  ]);

  const fullPitchDeckMarkdown = useMemo(() => {
    return `# DRAF PITCH DECK & PROPOSAL: ISLAMICITYPAY DIGITAL VOUCHER INFRASTRUCTURE

## Slide 1: Halaman Judul (Cover)
- Judul: IslamiCityPay: Membangun Infrastruktur Voucher Digital Syariah Berbasis SDGs
- Subjudul: Transformasi Ekosistem Komunitas, Perjalanan Ibadah, UMKM Halal, dan Pembiayaan Syariah ke dalam Satu Arsitektur Digital Terintegrasi
- Tagline: Impact-Driven Islamic Fintech | Inklusif, Terukur, dan Berkelanjutan

## Slide 2: Latar Belakang & Masalah (The Problem)
1. Fragmentasi Transaksi: Voucher fisik (Voucher Perdana VH 500.000, Voucher Haji, Voucher Properti) terpisah antar-lini bisnis dan sulit dilacak konversinya secara real-time.
2. Inefisiensi Biaya & Birokrasi: Penukaran kupon cetak, komisi agen manual, serta verifikasi fotokopi KTP, KK, dan slip gaji memakan waktu (hingga 3 hari kerja) dan biaya cetak tinggi.
3. Keterbatasan Jangkauan Inklusi: Promosi dan akses pembiayaan mikro masih bergantung pada kehadiran fisik seminar/event.

## Slide 3: Solusi Kami (The Solution)
- Smart Digital Voucher: Mengonversi voucher fisik menjadi token digital berbasis QR dinamis AES-256-GCM anti-pemalsuan.
- Ekosistem Terpadu (Super-Ecosystem): Menghubungkan konsumen, agen HalalCity Franchise, merchant halal, biro travel, dan lembaga pembiayaan syariah.
- Otomatisasi & e-KYC: Mempercepat underwriting pembiayaan mikro/syariah dan distribusi komisi keagenan real-time.

## Slide 4: Fondasi Strategis Berbasis SDGs
${SDG_ARCH_TABLE.map((r) => `- ${r.pillar} (${r.theme}): ${r.implementation} [Metrik: ${r.metrics}]`).join('\n')}

## Slide 5: Cara Kerja Ekosistem (How It Works)
1. Penerbitan (Issuance): Mitra menerbitkan voucher digital terprogram (DP Haji, Modal UMKM Halal, ZISWAF).
2. Distribusi & Aktivasi: Agen dan distributor HalalCity menyalurkan QR/tautan digital ke calon jamaah atau nasabah.
3. Penukaran & Pembiayaan: Pengguna menebus voucher di merchant terverifikasi atau menggunakannya sebagai DP terhubung e-KYC mitra pembiayaan.
4. Settlement Otomatis: Split-payment mendistribusikan dana pokok ke merchant dan komisi/ujrah ke dompet agen serta kas infaq masjid.

## Slide 6: Potensi Pasar & Aset Ekosistem (Live Ledger Proof)
- Pasar konsumen halal, Haji/Umrah, dan UMKM terbesar di Indonesia dipadukan dengan jaringan outlet pembiayaan syariah, travel resmi, dan komunitas Global 313.
- Likuiditas Terkelola Saat Ini: ${formatIdr(liveMetrics.totalLiquidity)} (${vouchers.length} voucher aktif) · Volume Transaksi: ${formatIdr(liveMetrics.totalTxVolume)}.

## Slide 7: Model Bisnis (Business Model)
1. Transaction & Settlement Fee (MDR ${mdrRatePct.toFixed(1)}%): ${formatIdr(financialModel.monthlyMdrRev)}/bulan pada proyeksi ${monthlyVoucherVolume.toLocaleString('id-ID')} voucher/bulan.
2. B2B SaaS & White-Label Voucher: ${formatIdr(financialModel.monthlySaasRev)}/bulan (${b2bClientsCount} mitra korporasi/ZISWAF).
3. Origination & Referral Fee Pembiayaan e-KYC: ${formatIdr(financialModel.monthlyReferralRev)}/bulan.
4. Franchise & Ecosystem Onboarding IBO HalalCity: ${formatIdr(financialModel.monthlyFranchiseRev)}/bulan.
- Total Proyeksi Pendapatan Tahunan: ${formatIdr(financialModel.totalAnnualRev)}.

## Slide 8: Peta Jalan Pengembangan (12 Bulan)
- Fase 1 (Bulan 1-3): Digitalisasi Inti & MVP (QR Voucher & migrasi VH 500.000 / Voucher Haji).
- Fase 2 (Bulan 4-6): Integrasi Ekosistem, Dashboard Komisi Agen, & Modul e-KYC pembiayaan syariah.
- Fase 3 (Bulan 7-12): Ekspansi Open-Loop QRIS, kanal ZISWAF, & SDG Impact Dashboard otomatis.

## Slide 9: Penawaran Kemitraan & Kebutuhan Investasi (The Ask)
- Alokasi Dana Investor (Seed/Strategic): 45% Teknologi & Keamanan (API/e-KYC), 30% Akuisisi Agen & UMKM Halal, 20% Kepatuhan Regulasi & DSN-MUI, 5% Operasional.
- Sinergi Mitra Strategis: Integrasi distribusi pembiayaan syariah, tabungan haji, dan penyaluran program sosial terukur SDGs.`;
  }, [
    liveMetrics.totalLiquidity,
    liveMetrics.totalTxVolume,
    vouchers.length,
    mdrRatePct,
    financialModel,
    monthlyVoucherVolume,
    b2bClientsCount,
  ]);

  const formalProposalText = useMemo(() => {
    const audienceLabel: Record<PartnerAudience, string> = {
      investor_esg: 'Investor Dampak & Modal Ventura (Impact / ESG & Islamic Fintech)',
      pegadaian_bank: 'Lembaga Pembiayaan & Perbankan Syariah (Pegadaian Syariah / BSI / Bank Syariah)',
      travel_property: 'Penyelenggara Perjalanan Haji/Umrah & Pengembang Properti Syariah',
      ziswaf_regulator: 'Lembaga ZISWAF Nasional & Pemangku Kebijakan Regulasi (BI / OJK / DSN-MUI)',
    };

    const synergyObjective: Record<PartnerAudience, string> = {
      investor_esg:
        'Menghadirkan peluang investasi Seed/Strategic pada infrastruktur fintech syariah berorientasi dampak SDGs terukur (SDG 1, 8, 9, 10, 12, 16, 17) dengan fondasi jaringan komunitas riil.',
      pegadaian_bank:
        'Mendigitalkan alur pengajuan Pembiayaan Voucher Haji (VH 50–200 Juta) dan Pembiayaan Mikro Amanah (5–450 Juta) melalui e-KYC instan tanpa berkas fotokopi fisik dan pencairan voucher terverifikasi.',
      travel_property:
        'Mengonversi Voucher Perdana VH 500.000 dan Subsidi Voucher Properti menjadi instrumen akuisisi jamaah dan pembeli properti yang terlacak penuh dari agen IBO hingga pelunasan DP.',
      ziswaf_regulator:
        'Menyediakan rel penyaluran dana Zakat, Infaq, dan Shadaqah terprogram (programmable voucher) yang menjamin dana 100% dibelanjakan pada merchant tersertifikasi halal dengan jejak audit SHA-256.',
    };

    return `PROPOSAL RESMI KEMITRAAN & PENGEMBANGAN INFRASTRUKTUR DIGITAL
======================================================================
Kepada Yth. : Pimpinan ${partnerOrgName}
Kategori     : ${audienceLabel[partnerAudience]}
Dari         : ${proposalSigner}
Tanggal      : ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
Perihal      : Penawaran Sinergi Infrastruktur IslamiCityPay Digital Voucher Berbasis SDGs

BISMILLAHIRRAHMAANIRRAHIIM

1. RINGKASAN EKSEKUTIF
IslamiCityPay Digital Voucher Infrastructure hadir mentransformasi sistem voucher konvensional ekosistem IslamiCity (Voucher Perdana VH. 500.000, Voucher Haji/Umrah, Voucher Properti, jaringan agen HalalCity Franchise, dan skema pembiayaan syariah) menjadi infrastruktur keuangan digital inklusif berstandar Sustainable Development Goals (SDGs) dan kepatuhan akad DSN-MUI.

2. TUJUAN KEMITRAAN KHUSUS
${synergyObjective[partnerAudience]}

3. ARSITEKTUR TEKNIS & JAMINAN KEPATUHAN SYARIAH
- Tokenisasi Smart Voucher (SDG 9 & 12): QR Code dinamis terenkripsi AES-256-GCM dengan anti-double spend nonce dan merchant whitelisting khusus kategori halal.
- Digital e-KYC & Offline Resilience (SDG 1, 10, 16): Menggantikan berkas fisik fotokopi KTP/KK/Slip Gaji serta mendukung antrean IndexedDB untuk wilayah dengan konektivitas terbatas.
- Open API & Split Settlement (SDG 8 & 17): Mendukung protokol SNAP-BI, BI-FAST Syariah, dan QRIS Syariah, lengkap dengan distribusi komisi agen real-time dan alokasi Infaq Masjid otomatis.
- Audit Trail Immutable (SDG 16): Penandatanganan kriptografis SHA-256 dan verifikasi akad Fatwa DSN-MUI (Hibah/Tabarru, Wakalah bil Ujrah, Wadiah Yad Dhamanah, Mudharabah).

4. DATA TRAKSI LIVE & PROYEKSI DAMPAK EKOSISTEM
A. Metrik Ledger Aplikasi Saat Ini:
   - Total Likuiditas Voucher Digital : ${formatIdr(liveMetrics.totalLiquidity)} (${vouchers.length} instrumen)
   - Volume Transaksi Terselesaikan   : ${formatIdr(liveMetrics.totalTxVolume)} (${transactions.length} transaksi)
   - Akumulasi Ujrah & Infaq Masjid   : ${formatIdr(liveMetrics.totalInfaq)}
   - Penghematan Berkas Kertas Fisik  : ±${liveMetrics.paperSaved} lembar

B. Proyeksi Skala Tahunan (Simulasi ${monthlyVoucherVolume.toLocaleString('id-ID')} Voucher/Bulan @ ${formatIdr(avgTicketIdr)}):
   - Total Nilai Transaksi Tahunan (GTV) : ${formatIdr(financialModel.annualGtv)}
   - Perputaran Ekonomi UMKM (2.6x)      : ${formatIdr(financialModel.estimatedUmkmUplift)}
   - Proyeksi Pendapatan Platform/Tahun  : ${formatIdr(financialModel.totalAnnualRev)}
   - Pengurangan Emisi Karbon Paperless  : ${financialModel.co2eAvoidedTons.toFixed(2)} ton CO2e (${financialModel.sheetsSavedAnnual.toLocaleString('id-ID')} lembar dihemat)
   - Potensi Infaq Kas Masjid Terhimpun  : ${formatIdr(financialModel.annualMasjidInfaq)}

5. RENCANA IMPLEMENTASI PILOTING 90 HARI
- Bulan 1 (Inisiasi & Sandbox API): Penyelarasan akad DSN-MUI dan koneksi sandbox SNAP-BI / QRIS dengan ${partnerOrgName}.
- Bulan 2 (Migrasi Voucher & e-KYC): Peluncuran batch perdana digital voucher VH 500.000 / ZISWAF serta onboarding agen IBO HalalCity.
- Bulan 3 (Evaluasi & Pelaporan SDGs): Penyerahan laporan audit transparansi transaksi real-time dan metrik dampak ESG/SDGs kepada dewan pimpinan.

Demikian proposal eksekutif ini kami sampaikan sebagai dasar penjajakan kerja sama strategis. Atas perhatian dan dukungan Bapak/Ibu dalam membangun ekonomi umat yang berkeadilan dan berkelanjutan, kami ucapkan jazakumullahu khairan katsiran.

Hormat kami,
${proposalSigner}`;
  }, [
    partnerOrgName,
    partnerAudience,
    proposalSigner,
    liveMetrics,
    vouchers.length,
    transactions.length,
    monthlyVoucherVolume,
    avgTicketIdr,
    financialModel,
  ]);

  const handleCopy = async (content: string, key: string, toastText: string) => {
    sounds.playClick();
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(key);
      onShowToast(toastText);
      setTimeout(() => setCopiedId(null), 2400);
    } catch {
      onShowToast('Gagal menyalin otomatis. Silakan blok teks untuk menyalin manual.');
    }
  };

  const handleDownloadMarkdown = (content: string, filename: string) => {
    sounds.playSuccess();
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onShowToast(`Berkas ${filename} berhasil diunduh.`);
  };

  const currentSlide = SLIDES[activeSlideIndex];

  return (
    <div id="investor-pitch-deck-panel" className="space-y-5">
      {/* Top Priority Mode Selector: Slide Deck vs Official Proposal vs Financial Simulation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/[0.06]">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#18181D] border border-slate-200 dark:border-white/[0.08]">
          <button
            id="deck-mode-slides-btn"
            type="button"
            onClick={() => {
              sounds.playClick();
              setDeckMode('pitch_deck');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              deckMode === 'pitch_deck'
                ? 'bg-white dark:bg-[#25252D] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>Pitch Deck Interaktif (9 Slide)</span>
          </button>

          <button
            id="deck-mode-proposal-btn"
            type="button"
            onClick={() => {
              sounds.playClick();
              setDeckMode('formal_proposal');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              deckMode === 'formal_proposal'
                ? 'bg-white dark:bg-[#25252D] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Draf Dokumen Proposal Resmi</span>
          </button>

          <button
            id="deck-mode-financial-btn"
            type="button"
            onClick={() => {
              sounds.playClick();
              setDeckMode('financial_projection');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              deckMode === 'financial_projection'
                ? 'bg-white dark:bg-[#25252D] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Proyeksi Finansial &amp; Metrik SDGs</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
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
            onClick={() =>
              handleDownloadMarkdown(
                deckMode === 'formal_proposal' ? formalProposalText : fullPitchDeckMarkdown,
                deckMode === 'formal_proposal'
                  ? 'Proposal_Kemitraan_IslamiCityPay_SDGs.md'
                  : 'PitchDeck_IslamiCityPay_SDGs.md'
              )
            }
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Dokumen</span>
          </button>
        </div>
      </div>

      {/* MODE 1: INTERACTIVE 9-SLIDE PITCH DECK */}
      {deckMode === 'pitch_deck' && (
        <div className="space-y-4">
          {/* Slide Selector Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {SLIDES.map((s, idx) => {
              const isCurrent = idx === activeSlideIndex;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setActiveSlideIndex(idx);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    isCurrent
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 dark:bg-[#16161A] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40'
                  }`}
                >
                  <span className="font-mono tabular-nums opacity-80">
                    {String(s.num).padStart(2, '0')}
                  </span>
                  <span>{s.shortTitle}</span>
                </button>
              );
            })}
          </div>

          {/* Slide Canvas */}
          <div className="rounded-2xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] p-5 sm:p-7 space-y-6">
            {/* Slide Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/[0.08]">
              <div className="space-y-1.5 max-w-3xl">
                <div className="text-xs font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                  Slide {String(currentSlide.num).padStart(2, '0')} / 09 · {currentSlide.shortTitle}
                </div>
                <h4 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {currentSlide.title}
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {currentSlide.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={activeSlideIndex === 0}
                  onClick={() => {
                    sounds.playClick();
                    setActiveSlideIndex((prev) => Math.max(0, prev - 1));
                  }}
                  className="p-2 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:border-emerald-500/40 transition-colors"
                  aria-label="Slide sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={activeSlideIndex === SLIDES.length - 1}
                  onClick={() => {
                    sounds.playClick();
                    setActiveSlideIndex((prev) => Math.min(SLIDES.length - 1, prev + 1));
                  }}
                  className="p-2 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:border-emerald-500/40 transition-colors"
                  aria-label="Slide berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Slide Body Content */}
            {activeSlideIndex === 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-between space-y-5 p-5 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08]">
                  <div className="space-y-4">
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Impact-Driven Islamic Fintech · Inklusif, Terukur, dan Berkelanjutan
                    </div>
                    <h5 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-snug">
                      Satu Infrastruktur Voucher Digital untuk Haji, Properti, UMKM Halal &amp; Pembiayaan Syariah
                    </h5>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Menghubungkan aset komunitas IslamiCity yang telah mapan pada brosur fisik dengan tata kelola Sustainable Development Goals (SDGs) dan kepatuhan akad DSN-MUI berstandar investasi global.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100 dark:border-white/[0.06]">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Likuiditas Aktif</div>
                      <div className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white">
                        {formatIdr(liveMetrics.totalLiquidity)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Proyeksi GTV Tahunan</div>
                      <div className="text-sm font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatIdr(financialModel.annualGtv)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] p-3 flex flex-col justify-between space-y-2">
                  {!infographicError ? (
                    <div
                      onClick={() => {
                        sounds.playClick();
                        onZoomInfographic?.();
                      }}
                      className="cursor-zoom-in overflow-hidden rounded-lg bg-slate-100 dark:bg-[#0D0D10] flex items-center justify-center max-h-[340px]"
                    >
                      <img
                        src="/assets/aistudio/IslamicityPAY_0e87162f.png"
                        alt="Infografis Peranan SDGs dalam Pengembangan IslamiCityPay Digital Voucher Infrastructure"
                        referrerPolicy="no-referrer"
                        onError={() => setInfographicError(true)}
                        className="w-full h-full max-h-[340px] object-contain"
                      />
                    </div>
                  ) : (
                    <div className="p-8 text-center text-xs text-slate-500 space-y-2">
                      <Compass className="w-7 h-7 text-emerald-500 mx-auto" />
                      <div>Infografis Arsitektur SDGs IslamiCityPay</div>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
                    <span>Peta Ekosistem SDGs (SDG 1, 8, 9, 10, 12, 16, 17)</span>
                    {onZoomInfographic && (
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          onZoomInfographic();
                        }}
                        className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                      >
                        Perbesar Gambar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeSlideIndex === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    idx: '01',
                    title: 'Fragmentasi Transaksi',
                    body: 'Voucher fisik (Voucher Perdana VH 500.000, Voucher Haji, dan Voucher Properti) berjalan terpisah antar-lini bisnis sehingga konversi penjualan dan penukaran sulit dilacak secara real-time.',
                  },
                  {
                    idx: '02',
                    title: 'Inefisiensi Biaya & Birokrasi',
                    body: 'Penukaran kupon cetak, pencatatan komisi agen distributor manual, serta verifikasi fotokopi KTP, KK, dan slip gaji pada pengajuan pembiayaan memakan waktu lama dan biaya cetak berulang.',
                  },
                  {
                    idx: '03',
                    title: 'Keterbatasan Jangkauan Inklusi',
                    body: 'Akses promosi dan pembiayaan mikro masih sangat bergantung pada kehadiran fisik di seminar atau outlet, menghambat ekspansi ke UMKM halal di luar wilayah kota utama.',
                  },
                ].map((item) => (
                  <div
                    key={item.idx}
                    className="p-5 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-2"
                  >
                    <div className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                      Masalah {item.idx}
                    </div>
                    <h5 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h5>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {activeSlideIndex === 2 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    tag: 'Smart Digital Voucher',
                    title: 'Tokenisasi Aset QR Dinamis',
                    body: 'Mengonversi voucher kertas Haji, Properti, dan Ritel Halal menjadi voucher digital terenkripsi AES-256-GCM yang dapat dilacak saldo dan keasliannya dalam hitungan detik.',
                  },
                  {
                    tag: 'Super-Ecosystem Hybrid',
                    title: 'Koneksi Closed & Open-Loop',
                    body: 'Menghubungkan jamaah/konsumen, agen HalalCity Franchise, merchant bersertifikat halal, biro travel resmi, dan lembaga pembiayaan syariah dalam satu dompet digital.',
                  },
                  {
                    tag: 'Otomatisasi & e-KYC',
                    title: 'Underwriting & Komisi Instan',
                    body: 'Memangkas proses verifikasi nasabah pembiayaan mikro/syariah dari hitungan hari menjadi verifikasi digital terstruktur sekaligus menyalurkan komisi agen secara otomatis.',
                  },
                ].map((item) => (
                  <div
                    key={item.tag}
                    className="p-5 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-2"
                  >
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {item.tag}
                    </div>
                    <h5 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h5>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {activeSlideIndex === 3 && (
              <div className="overflow-x-auto rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-white/[0.08] text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Pilar SDGs</th>
                      <th className="py-3 px-4 font-semibold">Implementasi Infrastruktur</th>
                      <th className="py-3 px-4 font-semibold">Dampak Terukur (Impact Metrics)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                    {SDG_ARCH_TABLE.map((row) => (
                      <tr key={row.pillar}>
                        <td className="py-3 px-4 align-top whitespace-nowrap">
                          <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {row.pillar}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {row.theme}
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top text-slate-700 dark:text-slate-200 leading-relaxed">
                          {row.implementation}
                        </td>
                        <td className="py-3 px-4 align-top font-medium text-slate-900 dark:text-white leading-relaxed">
                          {row.metrics}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeSlideIndex === 4 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    step: '01. Penerbitan (Issuance)',
                    desc: 'Mitra korporasi, lembaga keuangan syariah, atau ZISWAF menerbitkan voucher bertema (DP Haji, Modal UMKM Halal, Zakat/Infaq, atau Properti).',
                  },
                  {
                    step: '02. Distribusi & Aktivasi',
                    desc: 'Agen dan distributor HalalCity menyalurkan voucher melalui tautan atau QR code digital langsung ke ponsel calon jamaah atau pelaku UMKM.',
                  },
                  {
                    step: '03. Penukaran & e-KYC',
                    desc: 'Pengguna menukar voucher di merchant halal whitelisted atau memakainya sebagai DP terhubung analisis e-KYC mitra pembiayaan syariah.',
                  },
                  {
                    step: '04. Split-Settlement',
                    desc: 'Sistem melakukan penyelesaian otomatis: dana pokok masuk ke merchant/penyelenggara, komisi ke dompet agen, dan infaq admin ke kas masjid.',
                  },
                ].map((s, idx) => (
                  <div
                    key={s.step}
                    className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-2 flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center justify-between">
                        <span>{s.step}</span>
                        {idx < 3 && <ArrowRight className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {s.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeSlideIndex === 5 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-2">
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Pasar Ekonomi Syariah Indonesia
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Indonesia merupakan pasar konsumen halal dan perjalanan ibadah Haji/Umrah terbesar di dunia dengan jutaan UMKM membutuhkan akses modal syariah dan kanal pembayaran digital patuh akad.
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-2">
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Fondasi Jaringan Eksisting
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Didukung fondasi kemitraan nyata mencakup ribuan outlet lembaga pembiayaan syariah nasional, biro perjalanan Haji/Umrah resmi, jaringan agen IBO HalalCity, dan komunitas Global 313.
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-2">
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Retensi Likuiditas &amp; Traksi Live
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Berbeda dari e-wallet ritel umum, IslamiCityPay mengunci perputaran dana dalam ekosistem halal (closed-loop) bernilai transaksi per kapita tinggi. Saat ini tercatat{' '}
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {vouchers.length} smart voucher
                    </span>{' '}
                    senilai{' '}
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatIdr(liveMetrics.totalLiquidity)}
                    </span>
                    .
                  </p>
                </div>
              </div>
            )}

            {activeSlideIndex === 6 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    num: '01. Transaction & Settlement Fee (MDR)',
                    rev: `${formatIdr(financialModel.monthlyMdrRev)} / bulan`,
                    desc: `Biaya layanan kompetitif (${mdrRatePct.toFixed(1)}%) pada setiap penebusan voucher di merchant halal, travel umrah, maupun proyek properti rekanan.`,
                  },
                  {
                    num: '02. B2B SaaS & White-Label Voucher',
                    rev: `${formatIdr(financialModel.monthlySaasRev)} / bulan`,
                    desc: `Langganan infrastruktur programmable halal voucher bagi ${b2bClientsCount} mitra korporasi, lembaga ZISWAF, dan program bantuan sosial terarah.`,
                  },
                  {
                    num: '03. Origination & Referral Fee Pembiayaan',
                    rev: `${formatIdr(financialModel.monthlyReferralRev)} / bulan`,
                    desc: `Bagi hasil atau ujrah layanan dari penyaluran ${monthlyEkycReferrals} nasabah terverifikasi e-KYC per bulan ke bank syariah & lembaga gadai syariah.`,
                  },
                  {
                    num: '04. Franchise & Ecosystem Onboarding',
                    rev: `${formatIdr(financialModel.monthlyFranchiseRev)} / bulan`,
                    desc: `Aktivasi paket kemitraan digital agen & distributor IBO HalalCity lengkap dengan terminal QRIS POS dan pelatihan produk.`,
                  },
                ].map((m) => (
                  <div
                    key={m.num}
                    className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{m.num}</span>
                      <span className="text-xs font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {m.rev}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{m.desc}</p>
                  </div>
                ))}
              </div>
            )}

            {activeSlideIndex === 7 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    phase: 'Fase 1 · Bulan 1–3',
                    title: 'Digitalisasi Inti & MVP',
                    points: [
                      'Peluncuran penerbitan & penukaran Digital Voucher berbasis QR AES-256.',
                      'Migrasi voucher fisik eksisting (Voucher Perdana VH. 500.000 & Voucher Haji) ke buku besar digital.',
                      'Integrasi awal pemindaian QR kamera & penyimpanan offline IndexedDB.',
                    ],
                  },
                  {
                    phase: 'Fase 2 · Bulan 4–6',
                    title: 'Integrasi Ekosistem & e-KYC',
                    points: [
                      'Peluncuran Dashboard Agen IBO HalalCity untuk pelacakan komisi real-time.',
                      'Integrasi modul e-KYC dan API scoring awal guna mempercepat pengajuan pembiayaan syariah.',
                      'Penjadwalan otomatis voucher Zakat & Infaq bulanan terverifikasi DSN-MUI.',
                    ],
                  },
                  {
                    phase: 'Fase 3 · Bulan 7–12',
                    title: 'Open-Loop & Pelaporan SDGs',
                    points: [
                      'Ekspansi pembayaran standar nasional QRIS Syariah & integrasi gateway SNAP-BI / BI-FAST.',
                      'Integrasi penuh kanal ZISWAF institusional (Smart MasjidPay).',
                      'Peluncuran SDG & ESG Impact Dashboard otomatis bagi investor dan regulator.',
                    ],
                  },
                ].map((p) => (
                  <div
                    key={p.phase}
                    className="p-5 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-3"
                  >
                    <div>
                      <div className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {p.phase}
                      </div>
                      <h5 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                        {p.title}
                      </h5>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      {p.points.map((pt) => (
                        <li key={pt} className="leading-relaxed">
                          · {pt}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {activeSlideIndex === 8 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setAskAudience('investor');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        askAudience === 'investor'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Untuk Investor (Seed / Strategic)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setAskAudience('partner');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        askAudience === 'partner'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Untuk Mitra Strategis (Bank / Travel / ZISWAF)
                    </button>
                  </div>
                </div>

                {askAudience === 'investor' ? (
                  <div className="p-5 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                        Alokasi Penggunaan Dana Investasi &amp; Nilai Tambah ESG
                      </h5>
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Mandat ESG &amp; SDGs Global
                      </span>
                    </div>

                    {/* Stacked SVG allocation bar */}
                    <svg
                      viewBox="0 0 100 4"
                      preserveAspectRatio="none"
                      className="w-full h-3 rounded-full overflow-hidden block"
                      aria-label="Alokasi Dana Investasi Seed/Strategic"
                    >
                      <rect x="0" y="0" width="45" height="4" className="fill-emerald-600" />
                      <rect x="45" y="0" width="30" height="4" className="fill-teal-500" />
                      <rect x="75" y="0" width="20" height="4" className="fill-amber-500" />
                      <rect x="95" y="0" width="5" height="4" className="fill-slate-500" />
                    </svg>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {FUND_ALLOCATION.map((item) => (
                        <div
                          key={item.label}
                          className="p-3 rounded-lg bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.06] space-y-1"
                        >
                          <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">
                            {item.pct}%
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                            {item.label}
                          </div>
                        </div>
                      ))}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      Portofolio investasi yang selaras langsung dengan mandat keberlanjutan ESG/SDGs dengan unit economics ditopang oleh jaringan aset ekosistem nyata (Haji, Properti, UMKM Halal, dan ZISWAF).
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-1.5">
                      <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        Perbankan &amp; Pegadaian Syariah
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        Integrasi kanal distribusi produk pembiayaan mikro Amanah dan tabungan haji melalui jaringan agen IslamiCity dengan e-KYC instan tanpa berkas fotokopi fisik.
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-1.5">
                      <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        Travel Haji/Umrah &amp; Properti
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        Digitalisasi Voucher DP Haji dan Subsidi Voucher Properti dengan pelacakan konversi end-to-end serta pembayaran komisi agen otomatis via split-settlement.
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] space-y-1.5">
                      <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        Lembaga Filantropi &amp; ZISWAF
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        Penyaluran dana Zakat/Infaq bulanan berbasis programmable voucher yang hanya dapat ditebus di merchant halal whitelisted serta teraudit fatwa DSN-MUI.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Slide Footer Actions */}
            <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Gunakan tombol nomor slide di atas atau navigasi Prev/Next untuk presentasi langsung.
              </span>
              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    fullPitchDeckMarkdown,
                    'full_deck',
                    'Seluruh kerangka Pitch Deck 9 Slide disalin ke clipboard.'
                  )
                }
                className="px-3.5 py-2 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {copiedId === 'full_deck' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>9 Slide Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Salin Pitch Deck (9 Slide)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: FORMAL NARRATIVE PROPOSAL DRAFT */}
      {deckMode === 'formal_proposal' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08]">
            <div className="md:col-span-5 space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Kategori Mitra Tujuan
              </label>
              <select
                value={partnerAudience}
                onChange={(e) => {
                  sounds.playClick();
                  setPartnerAudience(e.target.value as PartnerAudience);
                }}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-900 dark:text-white outline-none"
              >
                <option value="investor_esg">Investor Dampak &amp; Modal Ventura (ESG / SDGs)</option>
                <option value="pegadaian_bank">Pegadaian Syariah &amp; Perbankan Syariah</option>
                <option value="travel_property">Mitra Travel Haji/Umrah &amp; Properti Syariah</option>
                <option value="ziswaf_regulator">Lembaga ZISWAF &amp; Regulator (BI/OJK/DSN-MUI)</option>
              </select>
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nama Institusi Mitra / Investor
              </label>
              <input
                type="text"
                value={partnerOrgName}
                onChange={(e) => setPartnerOrgName(e.target.value)}
                placeholder="Misal: PT Pegadaian Syariah / BSI / Impact Fund"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-900 dark:text-white outline-none"
              />
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Pengirim / Tim Penyusun
              </label>
              <input
                type="text"
                value={proposalSigner}
                onChange={(e) => setProposalSigner(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-900 dark:text-white outline-none"
              />
            </div>
          </div>

          <pre className="p-5 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed max-h-[520px] overflow-y-auto">
            {formalProposalText}
          </pre>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Dokumen mencakup data traksi langsung platform serta proyeksi tahunan terukur dari simulasi finansial.
            </span>

            <button
              id="copy-formal-proposal-btn"
              type="button"
              onClick={() =>
                void handleCopy(
                  formalProposalText,
                  'formal_proposal',
                  'Draf dokumen proposal resmi berhasil disalin ke clipboard.'
                )
              }
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {copiedId === 'formal_proposal' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Proposal Resmi Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Proposal Resmi</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* MODE 3: FINANCIAL PROJECTION & QUANTITATIVE SDGs METRICS SIMULATOR */}
      {deckMode === 'financial_projection' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left 5 Cols: Business Model Sliders */}
          <div className="lg:col-span-5 p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] space-y-4">
            <div className="space-y-0.5 pb-2 border-b border-slate-200 dark:border-white/[0.06]">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Asumsi Bisnis &amp; Volume Voucher Bulanan
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Sesuaikan parameter untuk melihat proyeksi pendapatan &amp; dampak ESG tahunan.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label htmlFor="proj-volume" className="font-semibold text-slate-700 dark:text-slate-200">
                  Volume Voucher / Bulan
                </label>
                <span className="font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                  {monthlyVoucherVolume.toLocaleString('id-ID')} voucher
                </span>
              </div>
              <input
                id="proj-volume"
                type="range"
                min={500}
                max={30000}
                step={500}
                value={monthlyVoucherVolume}
                onChange={(e) => setMonthlyVoucherVolume(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label htmlFor="proj-ticket" className="font-semibold text-slate-700 dark:text-slate-200">
                  Rata-Rata Nominal Voucher
                </label>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {formatIdr(avgTicketIdr)}
                </span>
              </div>
              <input
                id="proj-ticket"
                type="range"
                min={100000}
                max={2000000}
                step={50000}
                value={avgTicketIdr}
                onChange={(e) => setAvgTicketIdr(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label htmlFor="proj-mdr" className="font-semibold text-slate-700 dark:text-slate-200">
                  Take-Rate Settlement (MDR)
                </label>
                <span className="font-mono tabular-nums font-bold text-teal-600 dark:text-teal-400">
                  {mdrRatePct.toFixed(1)}%
                </span>
              </div>
              <input
                id="proj-mdr"
                type="range"
                min={0.5}
                max={2.5}
                step={0.1}
                value={mdrRatePct}
                onChange={(e) => setMdrRatePct(Number(e.target.value))}
                className="w-full accent-teal-600 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-slate-200 dark:border-white/[0.06]">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  Mitra B2B SaaS
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={b2bClientsCount}
                  onChange={(e) => setB2bClientsCount(Math.max(1, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] text-xs font-mono tabular-nums font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  e-KYC / Bln
                </label>
                <input
                  type="number"
                  min={10}
                  max={5000}
                  value={monthlyEkycReferrals}
                  onChange={(e) => setMonthlyEkycReferrals(Math.max(0, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] text-xs font-mono tabular-nums font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  Agen Baru / Bln
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={newAgentsPerMonth}
                  onChange={(e) => setNewAgentsPerMonth(Math.max(0, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] text-xs font-mono tabular-nums font-bold text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Right 7 Cols: Projected Annual Revenue & SDG Metrics Output */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] space-y-1">
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                  <span>Proyeksi Pendapatan Tahunan</span>
                  <Coins className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatIdr(financialModel.totalAnnualRev)}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {formatIdr(financialModel.totalMonthlyRev)} / bulan · GTV {formatIdr(financialModel.annualGtv)}/thn
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] space-y-1">
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                  <span>Dampak Ekonomi UMKM &amp; Carbon Offset</span>
                  <Leaf className="w-4 h-4 text-teal-500" />
                </div>
                <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-slate-900 dark:text-white">
                  {financialModel.co2eAvoidedTons.toFixed(2)} ton CO₂e
                </div>
                <div className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                  Sirkulasi UMKM {formatIdr(financialModel.estimatedUmkmUplift)}/thn
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/[0.08] text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-4 font-semibold">Sumber Pendapatan &amp; Dampak</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Bulanan</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Tahunan (12 Bln)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06] font-mono tabular-nums">
                  <tr>
                    <td className="py-2.5 px-4 font-sans font-medium text-slate-800 dark:text-slate-200">
                      1. Transaction &amp; Settlement Fee ({mdrRatePct.toFixed(1)}% MDR)
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-700 dark:text-slate-300">
                      {formatIdr(financialModel.monthlyMdrRev)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-slate-900 dark:text-white">
                      {formatIdr(financialModel.monthlyMdrRev * 12)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-sans font-medium text-slate-800 dark:text-slate-200">
                      2. B2B SaaS &amp; White-Label ({b2bClientsCount} Mitra)
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-700 dark:text-slate-300">
                      {formatIdr(financialModel.monthlySaasRev)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-slate-900 dark:text-white">
                      {formatIdr(financialModel.monthlySaasRev * 12)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-sans font-medium text-slate-800 dark:text-slate-200">
                      3. Origination e-KYC Pembiayaan ({monthlyEkycReferrals}/bln)
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-700 dark:text-slate-300">
                      {formatIdr(financialModel.monthlyReferralRev)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-slate-900 dark:text-white">
                      {formatIdr(financialModel.monthlyReferralRev * 12)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-sans font-medium text-slate-800 dark:text-slate-200">
                      4. Onboarding Agen IBO HalalCity ({newAgentsPerMonth}/bln)
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-700 dark:text-slate-300">
                      {formatIdr(financialModel.monthlyFranchiseRev)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-slate-900 dark:text-white">
                      {formatIdr(financialModel.monthlyFranchiseRev * 12)}
                    </td>
                  </tr>
                  <tr className="bg-emerald-500/10">
                    <td className="py-2.5 px-4 font-sans font-bold text-emerald-700 dark:text-emerald-300">
                      Dampak Sosial: Infaq Masjid Terhimpun (Smart MasjidPay)
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-emerald-700 dark:text-emerald-300">
                      {formatIdr(financialModel.annualMasjidInfaq / 12)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-black text-emerald-700 dark:text-emerald-300">
                      {formatIdr(financialModel.annualMasjidInfaq)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
