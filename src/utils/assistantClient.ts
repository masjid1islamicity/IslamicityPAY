import {
  AuditLog,
  Language,
  NavigationTab,
  RecurringVoucherSchedule,
  SecurityStatus,
  Transaction,
  Voucher,
} from '../types';

export type AssistantThinkingLevel = 'low' | 'medium' | 'high';

export interface AssistantHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

export interface AssistantContextPayload {
  activeTab: NavigationTab;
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

export interface BuildContextParams {
  activeTab: NavigationTab;
  vouchers: Voucher[];
  transactions: Transaction[];
  recurringSchedules?: RecurringVoucherSchedule[];
  auditLogs?: AuditLog[];
  securityStatus?: SecurityStatus;
  isOffline?: boolean;
  pendingOfflineCount?: number;
}

export function buildAssistantContext(params: BuildContextParams): AssistantContextPayload {
  const {
    activeTab,
    vouchers,
    transactions,
    recurringSchedules = [],
    auditLogs = [],
    securityStatus,
    isOffline = false,
    pendingOfflineCount = 0,
  } = params;

  const activeVouchers = vouchers.filter((v) => v.status === 'ACTIVE').length;
  const totalLiquidityIdr = vouchers.reduce((sum, v) => sum + v.faceValue, 0);
  const totalTxVolumeIdr = transactions.reduce((sum, t) => sum + t.amount, 0);
  const totalUjrahInfaqIdr = transactions.reduce((sum, t) => sum + (t.feeUjrah || 0), 0);
  const monthlyVerifiedScheduleCount = recurringSchedules.filter(
    (s) => s.frequency === 'MONTHLY' && s.dsnMuiVerified
  ).length;

  return {
    activeTab,
    totalVouchers: vouchers.length,
    activeVouchers,
    totalLiquidityIdr,
    totalTransactions: transactions.length,
    totalTxVolumeIdr,
    totalUjrahInfaqIdr,
    recurringScheduleCount: recurringSchedules.length,
    monthlyVerifiedScheduleCount,
    auditLogCount: auditLogs.length,
    e2eeActive: securityStatus?.e2eeActive ?? true,
    twoFactorEnabled: securityStatus?.twoFactorEnabled ?? true,
    isOffline,
    pendingOfflineCount,
    topVouchers: vouchers.slice(0, 6).map((v) => ({
      code: v.code,
      title: v.title,
      category: v.category,
      shariaContract: v.shariaContract,
      remainingBalance: v.remainingBalance,
      status: v.status,
    })),
  };
}

export interface StreamAssistantParams {
  message: string;
  history: AssistantHistoryItem[];
  language: Language;
  thinkingLevel: AssistantThinkingLevel;
  context: AssistantContextPayload;
  signal?: AbortSignal;
  onDelta: (chunk: string) => void;
}

export async function streamAssistantMessage(params: StreamAssistantParams): Promise<string> {
  const response = await fetch('/api/assistant/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: params.message,
      history: params.history,
      language: params.language,
      thinkingLevel: params.thinkingLevel,
      context: params.context,
    }),
    signal: params.signal,
  });

  if (!response.ok) {
    let message = 'Gagal terhubung ke layanan Asisten Virtual.';
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(message);
  }

  if (!response.body) {
    throw new Error('Aliran respons tidak tersedia dari server.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';

    for (const frame of frames) {
      const lines = frame.split('\n');
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const raw = line.slice(5).trim();
        if (!raw) continue;

        let parsed: { type?: string; text?: string; error?: string };
        try {
          parsed = JSON.parse(raw) as { type?: string; text?: string; error?: string };
        } catch {
          continue;
        }

        if (parsed.type === 'delta' && parsed.text) {
          fullText += parsed.text;
          params.onDelta(parsed.text);
        } else if (parsed.type === 'error') {
          throw new Error(parsed.error || 'Terjadi kesalahan saat memproses jawaban.');
        }
      }
    }
  }

  return fullText;
}

export interface SuggestedModuleLink {
  tab: NavigationTab;
  label: string;
}

export function detectRelevantModuleLinks(text: string): SuggestedModuleLink[] {
  const lower = text.toLowerCase();
  const links: SuggestedModuleLink[] = [];
  const push = (tab: NavigationTab, label: string) => {
    if (!links.some((l) => l.tab === tab) && links.length < 3) {
      links.push({ tab, label });
    }
  };

  if (lower.includes('jadwal') || lower.includes('zakat') || lower.includes('kelola voucher')) {
    push('vouchers', 'Buka Kelola Voucher');
  }
  if (lower.includes('masjid') || lower.includes('infaq')) {
    push('masjid_pay', 'Smart MasjidPay');
  }
  if (lower.includes('sdg') || lower.includes('esg') || lower.includes('investor') || lower.includes('pitch')) {
    push('sdg_impact', 'Peta SDGs & ESG');
  }
  if (lower.includes('qr') || lower.includes('dompet')) {
    push('mobile_wallet', 'Dompet Digital');
  }
  if (lower.includes('snap') || lower.includes('bi-fast') || lower.includes('api')) {
    push('banking_api', 'Gateway API Syariah');
  }
  if (lower.includes('audit') || lower.includes('sha-256')) {
    push('audit_log', 'Audit Log');
  }
  if (lower.includes('e-kyc') || lower.includes('2fa') || lower.includes('aes-256')) {
    push('security', 'Keamanan & Enkripsi');
  }

  return links;
}
