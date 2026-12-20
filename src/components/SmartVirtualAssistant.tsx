import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  X,
  Send,
  RotateCcw,
  Copy,
  Check,
  Maximize2,
  ArrowUpRight,
  AlertCircle,
  Square,
  MessageSquare,
} from 'lucide-react';
import {
  AuditLog,
  Language,
  NavigationTab,
  RecurringVoucherSchedule,
  SecurityStatus,
  Transaction,
  Voucher,
} from '../types';
import {
  AssistantThinkingLevel,
  buildAssistantContext,
  detectRelevantModuleLinks,
  streamAssistantMessage,
} from '../utils/assistantClient';
import { AssistantMessageText } from './AssistantMessageText';
import { sounds } from '../utils/soundEffects';

interface SmartVirtualAssistantProps {
  activeTab: NavigationTab;
  currentLang: Language;
  vouchers: Voucher[];
  transactions: Transaction[];
  recurringSchedules: RecurringVoucherSchedule[];
  auditLogs: AuditLog[];
  securityStatus: SecurityStatus;
  isOffline: boolean;
  pendingOfflineCount: number;
  onNavigateTab: (tab: NavigationTab) => void;
  onShowToast: (message: string) => void;
}

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  error?: string;
}

const STORAGE_KEY = 'islamicity_virtual_assistant_v1';

const TAB_LABELS: Record<NavigationTab, string> = {
  dashboard: 'Analitik Real-Time',
  content: 'Konten & CMS',
  vouchers: 'Kelola Voucher',
  security: 'Keamanan & Enkripsi',
  banking_api: 'Gateway API Syariah',
  audit_log: 'Audit Log & Regulasi',
  mobile_wallet: 'Dompet Digital Mobile',
  ai_advisor: 'AI Sharia & Anomali',
  masjid_pay: 'Smart MasjidPay',
  sdg_impact: 'Peta SDGs & ESG',
  settings: 'Pengaturan',
};

function getContextualPrompts(tab: NavigationTab, lang: Language): string[] {
  if (lang === 'en') {
    switch (tab) {
      case 'vouchers':
        return [
          'Summarize our active vouchers and Sharia contracts',
          'How does monthly Zakat & Infaq DSN-MUI scheduling work?',
        ];
      case 'sdg_impact':
        return [
          'Draft 3 bullet points pitching IslamiCityPay to ESG investors',
          'How does paperless issuance reduce our CO2e footprint?',
        ];
      case 'masjid_pay':
        return [
          'Explain how automated recurring Infaq benefits DKM mosques',
          'Check our total Ujrah & Infaq collected so far',
        ];
      default:
        return [
          'Give an executive summary of our live voucher ledger',
          'Verify DSN-MUI Fatwa No. 116 alignment for digital vouchers',
        ];
    }
  }

  if (lang === 'ar') {
    return [
      'لخّص حالة القسائم الرقمية والسيولة الحالية',
      'وضّح توافق عقود الزكاة والإنفاق مع معايير الشريعة',
    ];
  }

  switch (tab) {
    case 'vouchers':
      return [
        'Ringkas daftar voucher aktif dan akad syariahnya',
        'Bagaimana cara verifikasi akad DSN-MUI untuk jadwal Zakat bulanan?',
      ];
    case 'masjid_pay':
      return [
        'Berapa total Ujrah & Infaq terkumpul saat ini dan cara optimasinya?',
        'Jelaskan skema akad infaq otomatis mingguan/bulanan ke rekening masjid',
      ];
    case 'sdg_impact':
      return [
        'Bantu susun poin utama pitch untuk investor dampak ESG & SDGs',
        'Bagaimana cara menghitung dampak carbon offset dari voucher paperless?',
      ];
    case 'security':
    case 'audit_log':
      return [
        'Evaluasi kesiapan keamanan AES-256, 2FA, dan audit SHA-256 saat ini',
        'Apa langkah mitigasi anti double-spending pada voucher digital?',
      ];
    case 'banking_api':
      return [
        'Ringkas kesiapan integrasi SNAP-BI, BI-FAST Syariah, dan QRIS',
        'Bagaimana alur split-settlement komisi agen & infaq admin?',
      ];
    case 'mobile_wallet':
      return [
        'Panduan memverifikasi keaslian QR voucher via kamera',
        'Apa fungsi antrean offline IndexedDB saat koneksi UMKM melemah?',
      ];
    default:
      return [
        'Berikan ringkasan eksekutif kondisi ledger IslamiCityPay hari ini',
        'Jelaskan kepatuhan Fatwa DSN-MUI No. 116 untuk voucher digital',
      ];
  }
}

function getWelcomeMessage(lang: Language): ChatEntry {
  const time = new Date().toTimeString().slice(0, 5);
  if (lang === 'en') {
    return {
      id: 'welcome',
      role: 'assistant',
      text: "Assalamu'alaikum! I am the **IslamiCityPay Virtual Assistant**. I can analyze your live voucher ledger, verify **DSN-MUI contracts**, assist with **Zakat/Infaq scheduling**, or help draft **ESG & investor proposals**.",
      timestamp: time,
    };
  }
  if (lang === 'ar') {
    return {
      id: 'welcome',
      role: 'assistant',
      text: 'السلام عليكم! أنا **المساعد الافتراضي لمنصة IslamiCityPay**. أستطيع تحليل دفتر القسائم المباشر، وتوضيح ضوابط الشريعة، ومساعدتك في جدولة الزكاة والإنفاق وإعداد عروض المستثمرين.',
      timestamp: time,
    };
  }
  return {
    id: 'welcome',
    role: 'assistant',
    text: "Assalamu'alaikum! Saya **Asisten Virtual IslamiCityPay**. Saya dapat membaca ringkasan ledger langsung Anda, menjawab pertanyaan **Fatwa DSN-MUI & akad fikih**, membantu **penjadwalan Zakat/Infaq bulanan**, hingga menyusun strategi **SDGs & pitch investor**.",
    timestamp: time,
  };
}

export const SmartVirtualAssistant: React.FC<SmartVirtualAssistantProps> = ({
  activeTab,
  currentLang,
  vouchers,
  transactions,
  recurringSchedules,
  auditLogs,
  securityStatus,
  isOffline,
  pendingOfflineCount,
  onNavigateTab,
  onShowToast,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [thinkingLevel, setThinkingLevel] = useState<AssistantThinkingLevel>('medium');
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastPromptFailed, setLastPromptFailed] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.slice(-30);
        }
      }
    } catch {
      // ignore storage errors
    }
    return [getWelcomeMessage(currentLang)];
  });

  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // ignore quota errors
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [isOpen, messages.length]);

  useEffect(() => {
    if (isStreaming) {
      endRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [messages, isStreaming]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const contextPayload = useMemo(
    () =>
      buildAssistantContext({
        activeTab,
        vouchers,
        transactions,
        recurringSchedules,
        auditLogs,
        securityStatus,
        isOffline,
        pendingOfflineCount,
      }),
    [
      activeTab,
      vouchers,
      transactions,
      recurringSchedules,
      auditLogs,
      securityStatus,
      isOffline,
      pendingOfflineCount,
    ]
  );

  const contextualPrompts = useMemo(
    () => getContextualPrompts(activeTab, currentLang),
    [activeTab, currentLang]
  );

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const handleSend = async (presetText?: string) => {
    const query = (presetText ?? inputValue).trim();
    if (!query || isStreaming) return;

    sounds.playClick();
    setLastPromptFailed(null);
    if (!presetText) setInputValue('');

    const userId = `u-${Date.now()}`;
    const assistantId = `a-${Date.now() + 1}`;
    const timestamp = new Date().toTimeString().slice(0, 5);

    const historyForRequest = messages
      .filter((m) => !m.error && m.text.trim().length > 0 && m.id !== 'welcome')
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      { id: userId, role: 'user', text: query, timestamp },
      { id: assistantId, role: 'assistant', text: '', timestamp },
    ]);

    setIsStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamAssistantMessage({
        message: query,
        history: historyForRequest,
        language: currentLang,
        thinkingLevel,
        context: contextPayload,
        signal: controller.signal,
        onDelta: (chunk) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, text: m.text + chunk } : m
            )
          );
        },
      });
      sounds.playSuccess();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId && !m.text
              ? { ...m, text: 'Respons dihentikan oleh pengguna.' }
              : m
          )
        );
      } else {
        const message =
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat menghubungi layanan Asisten Virtual.';
        setLastPromptFailed(query);
        sounds.playAlert();
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, error: message } : m
          )
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleReset = () => {
    handleStop();
    sounds.playClick();
    setLastPromptFailed(null);
    setMessages([getWelcomeMessage(currentLang)]);
    onShowToast('Riwayat percakapan Asisten Virtual dibersihkan.');
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      sounds.playClick();
      onShowToast('Jawaban asisten disalin ke clipboard.');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      onShowToast('Gagal menyalin otomatis.');
    }
  };

  const uiText =
    currentLang === 'en'
      ? {
          launcher: 'Virtual Assistant',
          title: 'IslamiCityPay Virtual Assistant',
          placeholder: 'Ask about vouchers, DSN-MUI contracts, Zakat, or SDGs...',
          send: 'Send',
          retry: 'Retry',
          openFull: 'Full AI Advisor',
          levels: { low: 'Fast', medium: 'Balanced', high: 'Deep' },
        }
      : currentLang === 'ar'
      ? {
          launcher: 'المساعد الذكي',
          title: 'المساعد الافتراضي IslamiCityPay',
          placeholder: 'اسأل عن القسائم أو الفتاوى أو الزكاة أو الاستثمار...',
          send: 'إرسال',
          retry: 'إعادة المحاولة',
          openFull: 'المستشار الكامل',
          levels: { low: 'سريع', medium: 'متوازن', high: 'عميق' },
        }
      : {
          launcher: 'Asisten Virtual',
          title: 'Asisten Virtual IslamiCityPay',
          placeholder: 'Tanya voucher, fatwa DSN-MUI, zakat bulanan, atau SDGs...',
          send: 'Kirim',
          retry: 'Coba Lagi',
          openFull: 'Buka Penuh',
          levels: { low: 'Ringkas', medium: 'Standar', high: 'Mendalam' },
        };

  return (
    <div id="smart-virtual-assistant-root" className="fixed bottom-5 right-5 z-40">
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          id="open-virtual-assistant-btn"
          type="button"
          onClick={() => {
            sounds.playClick();
            setIsOpen(true);
          }}
          className="h-12 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/25 border border-emerald-400/30 flex items-center gap-2.5 text-xs font-bold transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap"
          aria-label={uiText.launcher}
        >
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span>{uiText.launcher}</span>
        </button>
      )}

      {/* Docked Floating Chat Panel */}
      {isOpen && (
        <div
          id="virtual-assistant-panel"
          role="dialog"
          aria-label={uiText.title}
          className="w-[420px] max-w-[calc(100vw-24px)] h-[600px] max-h-[82vh] rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.1] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {uiText.title}
                </h3>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono tabular-nums">
                  {TAB_LABELS[activeTab]} · {vouchers.length} vch · {transactions.length} tx
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setIsOpen(false);
                  onNavigateTab('ai_advisor');
                }}
                title={uiText.openFull}
                className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-200/70 dark:hover:bg-white/[0.08] transition-colors"
                aria-label={uiText.openFull}
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleReset}
                title="Bersihkan percakapan"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/[0.08] transition-colors"
                aria-label="Bersihkan percakapan"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                id="close-virtual-assistant-btn"
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setIsOpen(false);
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/[0.08] transition-colors"
                aria-label="Tutup asisten virtual"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Reasoning Depth Selector Strip */}
          <div className="px-4 py-2 border-b border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2 bg-white dark:bg-[#121215]">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Mode Penalaran
            </span>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-[#18181D] border border-slate-200 dark:border-white/[0.08]">
              {(['low', 'medium', 'high'] as AssistantThinkingLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setThinkingLevel(lvl);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    thinkingLevel === lvl
                      ? 'bg-white dark:bg-[#26262F] text-emerald-700 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {uiText.levels[lvl]}
                </button>
              ))}
            </div>
          </div>

          {/* Conversation Stream */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const links = !isUser && !msg.error && msg.text.length > 60 && msg.id !== 'welcome'
                ? detectRelevantModuleLinks(msg.text)
                : [];

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs ${
                      isUser
                        ? 'bg-emerald-600 text-white rounded-tr-sm'
                        : msg.error
                        ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-500/30 rounded-tl-sm'
                        : 'bg-slate-100 dark:bg-[#18181D] text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-white/[0.06] rounded-tl-sm'
                    }`}
                  >
                    {msg.error ? (
                      <div className="space-y-2">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                          <span className="leading-relaxed">{msg.error}</span>
                        </div>
                        {lastPromptFailed && (
                          <button
                            type="button"
                            onClick={() => void handleSend(lastPromptFailed)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold"
                          >
                            {uiText.retry}
                          </button>
                        )}
                      </div>
                    ) : isUser ? (
                      <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>
                    ) : msg.text ? (
                      <AssistantMessageText text={msg.text} />
                    ) : (
                      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                        <span className="w-3.5 h-3.5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                        <span>Menyusun jawaban...</span>
                      </div>
                    )}
                  </div>

                  {/* Subtle Message Meta & Quick Actions */}
                  {!isUser && !msg.error && msg.text && (
                    <div className="mt-1 px-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                      <span className="font-mono tabular-nums">{msg.timestamp}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(msg.id, msg.text)}
                        className="inline-flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                      {links.map((link) => (
                        <button
                          key={link.tab}
                          type="button"
                          onClick={() => {
                            sounds.playClick();
                            onNavigateTab(link.tab);
                          }}
                          className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                        >
                          <span>{link.label}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}

                  {isUser && (
                    <span className="mt-1 px-1 text-[10px] font-mono tabular-nums text-slate-400">
                      {msg.timestamp}
                    </span>
                  )}
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          {/* Contextual Prompt Suggestions */}
          {!isStreaming && messages.length <= 2 && (
            <div className="px-4 py-2 border-t border-slate-100 dark:border-white/[0.06] space-y-1.5 bg-slate-50/70 dark:bg-[#141418]">
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                Saran Konteks {TAB_LABELS[activeTab]}
              </div>
              <div className="flex flex-col gap-1.5">
                {contextualPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void handleSend(prompt)}
                    className="w-full text-left px-3 py-1.5 rounded-lg bg-white dark:bg-[#18181D] border border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Composer Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-3 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] flex items-end gap-2"
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder={uiText.placeholder}
              className="flex-1 resize-none max-h-24 px-3 py-2 rounded-xl bg-white dark:bg-[#121215] border border-slate-300 dark:border-white/[0.1] text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/35"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={handleStop}
                className="h-9 px-3 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1 shrink-0 whitespace-nowrap"
                title="Hentikan jawaban"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                id="virtual-assistant-send-btn"
                type="submit"
                disabled={!inputValue.trim()}
                className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{uiText.send}</span>
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
};
