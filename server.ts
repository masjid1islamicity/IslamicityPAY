import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type SupportedLang = 'id' | 'en' | 'ar';
type ThinkingLevel = 'low' | 'medium' | 'high';

interface ChatHistoryEntry {
  role: 'user' | 'assistant';
  text: string;
}

interface PlatformContextSnapshot {
  activeTab: string;
  totalVouchers: number;
  activeVouchers: number;
  totalLiquidityIdr: number;
  totalTransactions: number;
  totalTxVolumeIdr: number;
  totalUjrahInfaqIdr: number;
  recurringScheduleCount: number;
  monthlyVerifiedScheduleCount: number;
  auditLogCount: number;
  e2eeActive: boolean;
  twoFactorEnabled: boolean;
  isOffline: boolean;
  pendingOfflineCount: number;
  topVouchers: Array<{
    code: string;
    title: string;
    category: string;
    shariaContract: string;
    remainingBalance: number;
    status: string;
  }>;
}

function getGeminiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeNumber(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : 0;
}

function sanitizeHistory(raw: unknown): ChatHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: ChatHistoryEntry[] = [];
  for (const item of raw.slice(-12)) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const role = record.role === 'assistant' ? 'assistant' : record.role === 'user' ? 'user' : null;
    const text = sanitizeText(record.text, 2400);
    if (role && text) {
      cleaned.push({ role, text });
    }
  }
  return cleaned;
}

function sanitizeContext(raw: unknown): PlatformContextSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  const rawTopVouchers = Array.isArray(record.topVouchers) ? record.topVouchers : [];
  const topVouchers = rawTopVouchers.slice(0, 6).map((v) => {
    const item = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
    return {
      code: sanitizeText(item.code, 40),
      title: sanitizeText(item.title, 100),
      category: sanitizeText(item.category, 40),
      shariaContract: sanitizeText(item.shariaContract, 50),
      remainingBalance: sanitizeNumber(item.remainingBalance),
      status: sanitizeText(item.status, 24),
    };
  });

  return {
    activeTab: sanitizeText(record.activeTab, 40) || 'dashboard',
    totalVouchers: sanitizeNumber(record.totalVouchers),
    activeVouchers: sanitizeNumber(record.activeVouchers),
    totalLiquidityIdr: sanitizeNumber(record.totalLiquidityIdr),
    totalTransactions: sanitizeNumber(record.totalTransactions),
    totalTxVolumeIdr: sanitizeNumber(record.totalTxVolumeIdr),
    totalUjrahInfaqIdr: sanitizeNumber(record.totalUjrahInfaqIdr),
    recurringScheduleCount: sanitizeNumber(record.recurringScheduleCount),
    monthlyVerifiedScheduleCount: sanitizeNumber(record.monthlyVerifiedScheduleCount),
    auditLogCount: sanitizeNumber(record.auditLogCount),
    e2eeActive: Boolean(record.e2eeActive),
    twoFactorEnabled: Boolean(record.twoFactorEnabled),
    isOffline: Boolean(record.isOffline),
    pendingOfflineCount: sanitizeNumber(record.pendingOfflineCount),
    topVouchers,
  };
}

function formatIdr(value: number): string {
  return `Rp ${value.toLocaleString('id-ID')}`;
}

function buildSystemInstruction(lang: SupportedLang, ctx: PlatformContextSnapshot | null): string {
  const langDirective =
    lang === 'en'
      ? 'Respond clearly in natural, executive English.'
      : lang === 'ar'
      ? 'أجب بوضوح واحترافية باللغة العربية الفصحى المعاصرة.'
      : 'Jawab dengan bahasa Indonesia yang jernih, ramah, profesional, dan mudah dipahami.';

  const contextBlock = ctx
    ? `
Data Kondisi Langsung Platform (Snapshot Ledger Saat Ini):
- Modul Aktif: ${ctx.activeTab}
- Voucher: ${ctx.totalVouchers} total (${ctx.activeVouchers} aktif), Likuiditas Total: ${formatIdr(ctx.totalLiquidityIdr)}
- Transaksi: ${ctx.totalTransactions} tercatat, Volume: ${formatIdr(ctx.totalTxVolumeIdr)}, Total Ujrah/Infaq Terkumpul: ${formatIdr(ctx.totalUjrahInfaqIdr)}
- Jadwal Zakat/Infaq Berulang: ${ctx.recurringScheduleCount} jadwal (${ctx.monthlyVerifiedScheduleCount} bulanan terverifikasi DSN-MUI)
- Audit Log: ${ctx.auditLogCount} entri
- Keamanan: E2EE AES-256-GCM ${ctx.e2eeActive ? 'Aktif' : 'Nonaktif'}, 2FA TOTP ${ctx.twoFactorEnabled ? 'Aktif' : 'Nonaktif'}
- Konektivitas: ${ctx.isOffline ? `Offline (${ctx.pendingOfflineCount} transaksi antre di IndexedDB)` : 'Online tersinkronisasi'}
${
  ctx.topVouchers.length > 0
    ? `- Sampel Voucher Utama:\n${ctx.topVouchers
        .map(
          (v) =>
            `  * ${v.code} — ${v.title} | Kategori: ${v.category} | Akad: ${v.shariaContract} | Saldo: ${formatIdr(v.remainingBalance)} | Status: ${v.status}`
        )
        .join('\n')}`
    : ''
}`
    : '';

  return `Anda adalah Asisten Virtual Cerdas resmi untuk **IslamiCityPay Digital Voucher Infrastructure**.
${langDirective}

Peran & Keahlian Utama Anda:
1. **Kepatuhan Syariah & Fatwa DSN-MUI**: Menjelaskan keabsahan akad (Hibah/Tabarru, Wakalah bil Ujrah, Wadiah Yad Dhamanah, Mudharabah), rujukan Fatwa DSN-MUI (No. 116/IX/2017 Uang Elektronik Syariah, No. 113/IX/2017 Wakalah bil Ujrah, No. 86/XII/2012 Wadiah, No. 115/IX/2017 Mudharabah, No. 14/IX/2000), prinsip tamlik zakat 8 Asnaf (QS. At-Taubah: 60), serta pencegahan riba, gharar, dan maysir.
2. **Operasional Voucher Digital & Keamanan**: Memandu penerbitan voucher, verifikasi QR code kamera di Mobile Wallet, enkripsi AES-256-GCM, hash integritas SHA-256, anti-double-spend nonce, 2FA TOTP, antrean Offline IndexedDB, serta ekspor ledger CSV/PDF/Excel.
3. **Smart MasjidPay & Penjadwalan Otomatis**: Membantu pengaturan transfer infaq otomatis mingguan/bulanan ke rekening DKM masjid, serta penjadwalan otomatis voucher Zakat & Infaq bulanan dengan verifikasi akad DSN-MUI.
4. **SDGs, ESG & Kemitraan Investor**: Menjelaskan transformasi brosur fisik (Voucher Perdana VH 500.000, Voucher Haji/Umrah, Subsidi Voucher Properti, jaringan IBO HalalCity Franchise, Pegadaian Syariah Amanah e-KYC) ke infrastruktur berbasis SDGs (SDG 1, 8, 9, 10, 12, 16, 17), kalkulasi carbon offset paperless, proyeksi finansial MDR/SaaS/e-KYC, dan penyusunan narasi proposal/pitch deck untuk investor maupun mitra bank/ZISWAF.
5. **Integrasi Perbankan Syariah**: Membahas kesiapan protokol SNAP-BI, BI-FAST Syariah, ISO 20022, dan QRIS Syariah (BSI, Bank Muamalat, BCA Syariah, CIMB Niaga Syariah, Aladin Syariah).

Pedoman Jawaban:
- Selalu gunakan angka nyata dari Snapshot Ledger jika pengguna menanyakan statistik platform saat ini; jika suatu data tidak tersedia di snapshot, katakan secara jujur.
- Berikan struktur yang rapi (poin ringkas, bold pada istilah penting, atau langkah bernomor) agar mudah dipindai pada jendela asisten.
- Sertakan rujukan Fatwa DSN-MUI atau nama modul aplikasi (misal: Kelola Voucher, Smart MasjidPay, Dompet Digital, Peta SDGs & ESG, Audit Log & Regulasi, Gateway API Syariah) bila relevan.
- Jaga jawaban tetap fokus, akurat, dan praktis (umumnya 120–350 kata kecuali pengguna meminta draf lengkap atau analisis mendalam).
- Jangan pernah menyebutkan kunci API, detail internal server, atau memalsukan hasil transaksi yang belum dilakukan.
${contextBlock}`;
}

function classifyGeminiError(err: unknown): { status: number; message: string } {
  const errObj = err && typeof err === 'object' ? (err as Record<string, unknown>) : {};
  const rawStatus = Number(errObj.status ?? errObj.statusCode ?? 0);
  const rawMsg =
    typeof errObj.message === 'string'
      ? errObj.message
      : err instanceof Error
      ? err.message
      : 'Terjadi kesalahan saat menghubungi layanan AI.';
  const upper = rawMsg.toUpperCase();

  if (
    rawStatus === 401 ||
    rawStatus === 403 ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('UNAUTHENTICATED')
  ) {
    return {
      status: 403,
      message:
        'Akses layanan AI ditolak atau kunci API tidak valid. Silakan periksa API key pada panel Settings > Secrets.',
    };
  }

  if (rawStatus === 429 || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA')) {
    return {
      status: 429,
      message:
        'Kuota permintaan layanan AI sedang penuh (rate limit). Tunggu beberapa saat lalu coba kembali, atau periksa kuota API key di Settings > Secrets.',
    };
  }

  if (rawStatus === 404 || upper.includes('NOT_FOUND')) {
    return {
      status: 502,
      message:
        'Model asisten tidak ditemukan pada endpoint saat ini. Silakan coba kembali beberapa saat lagi.',
    };
  }

  return {
    status: 502,
    message: 'Layanan Asisten Virtual sedang tidak dapat merespons. Silakan coba kembali.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/assistant/health', (_req, res) => {
    res.json({
      configured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      model: 'gemini-helium',
    });
  });

  app.post('/api/assistant/chat', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const message = sanitizeText(body.message, 4000);
    if (!message) {
      res.status(400).json({ error: 'Pesan pertanyaan tidak boleh kosong.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Kunci API Gemini belum dikonfigurasi. Silakan tambahkan GEMINI_API_KEY melalui panel Settings > Secrets.',
      });
      return;
    }

    const language: SupportedLang =
      body.language === 'en' ? 'en' : body.language === 'ar' ? 'ar' : 'id';
    const thinkingLevel: ThinkingLevel =
      body.thinkingLevel === 'low'
        ? 'low'
        : body.thinkingLevel === 'high'
        ? 'high'
        : 'medium';

    const history = sanitizeHistory(body.history);
    const context = sanitizeContext(body.context);
    const systemInstruction = buildSystemInstruction(language, context);

    const interactionInput =
      history.length > 0
        ? [
            ...history.map((turn) => ({
              type: turn.role === 'user' ? ('user_input' as const) : ('model_output' as const),
              content: [{ type: 'text' as const, text: turn.text }],
            })),
            {
              type: 'user_input' as const,
              content: [{ type: 'text' as const, text: message }],
            },
          ]
        : message;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const ai = getGeminiClient();
      const stream = await ai.interactions.create({
        model: 'gemini-helium',
        input: interactionInput,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: thinkingLevel,
        },
        stream: true,
        store: false,
      });

      let emittedChars = 0;
      for await (const event of stream) {
        if (res.writableEnded) break;
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          emittedChars += event.delta.text.length;
          sendEvent({ type: 'delta', text: event.delta.text });
        }
      }

      if (emittedChars === 0 && !res.writableEnded) {
        sendEvent({
          type: 'error',
          error: 'Model tidak menghasilkan teks jawaban. Silakan coba rumuskan ulang pertanyaan Anda.',
        });
      } else if (!res.writableEnded) {
        sendEvent({ type: 'done' });
      }
    } catch (err) {
      const classified = classifyGeminiError(err);
      console.error('Assistant API error:', err instanceof Error ? err.message : err);
      if (!res.writableEnded) {
        sendEvent({ type: 'error', status: classified.status, error: classified.message });
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (IS_PROD) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IslamiCityPay server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
