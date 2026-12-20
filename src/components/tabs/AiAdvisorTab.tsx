import React, { useState } from 'react';
import { 
  Bot, 
  Send, 
  ShieldCheck, 
  BookOpen, 
  Lightbulb,
  Calculator,
  ShieldAlert,
  Copy,
  Check,
  AlertCircle,
  Square,
  RotateCcw
} from 'lucide-react';
import { Voucher, Transaction, Language, RecurringVoucherSchedule, AuditLog, SecurityStatus } from '../../types';
import { sounds } from '../../utils/soundEffects';
import { SmartContractVerificationPanel } from './SmartContractVerificationPanel';
import { ZakatCalculatorModule } from './ZakatCalculatorModule';
import { AiRiskScoringModule } from './AiRiskScoringModule';
import {
  AssistantThinkingLevel,
  buildAssistantContext,
  streamAssistantMessage,
} from '../../utils/assistantClient';
import { AssistantMessageText } from '../AssistantMessageText';

interface AiAdvisorTabProps {
  currentLang: Language;
  vouchers: Voucher[];
  transactions: Transaction[];
  recurringSchedules?: RecurringVoucherSchedule[];
  auditLogs?: AuditLog[];
  securityStatus?: SecurityStatus;
  isOffline?: boolean;
  pendingOfflineCount?: number;
  onUpdateVoucher?: (updated: Voucher) => void;
  onShowToast?: (message: string) => void;
}

export const AiAdvisorTab: React.FC<AiAdvisorTabProps> = ({
  currentLang,
  vouchers,
  transactions,
  recurringSchedules = [],
  auditLogs = [],
  securityStatus,
  isOffline = false,
  pendingOfflineCount = 0,
  onUpdateVoucher,
  onShowToast,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'risk_scoring' | 'zakat_calculator' | 'smart_contract' | 'ai_chat'>('ai_chat');

  const [inputQuery, setInputQuery] = useState('');
  const [thinkingLevel, setThinkingLevel] = useState<AssistantThinkingLevel>('medium');
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  const [messages, setMessages] = useState<Array<{
    id: string;
    sender: 'user' | 'ai';
    text: string;
    timestamp: string;
    citation?: string;
    error?: string;
  }>>([
    {
      id: 'initial-welcome',
      sender: 'ai',
      text: "Assalamu'alaikum! Saya adalah **Asisten Virtual & Konsultan Syariah IslamiCityPay**. Saya terhubung langsung dengan ringkasan buku besar aktif Anda untuk membantu menganalisis keabsahan **akad fikih DSN-MUI**, **perhitungan Zakat & Infaq bulanan**, **integrasi perbankan syariah**, hingga **strategi SDGs & proposal investor**.",
      timestamp: new Date().toTimeString().substring(0, 5),
      citation: 'Fatwa DSN-MUI No. 116/DSN-MUI/IX/2017 tentang Uang Elektronik Syariah',
    },
  ]);
  const [isThinking, setIsThinking] = useState(false);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const quickPrompts = [
    'Ringkas performa likuiditas voucher & volume transaksi ledger hari ini',
    'Verifikasi keabsahan akad Wakalah bil Ujrah pada biaya administrasi voucher',
    'Audit fikih: Mengapa Zakat Maal wajib menggunakan akad Tabarru Tamlik?',
    'Hitung estimasi nisab zakat maal emas 85g dan alokasi 8 Asnaf',
    'Susun poin utama pitch investor ESG berbasis SDGs IslamiCityPay',
    'Rekomendasi integrasi SNAP-BI, BI-FAST Syariah, dan QRIS untuk UMKM halal',
  ];

  const handleStopStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsThinking(false);
  };

  const handleSend = async (textToSend?: string) => {
    const q = (textToSend || inputQuery).trim();
    if (!q || isThinking) return;

    sounds.playClick();
    const timestamp = new Date().toTimeString().substring(0, 5);
    const userMsgId = `u-${Date.now()}`;
    const aiMsgId = `a-${Date.now() + 1}`;

    const history = messages
      .filter((m) => !m.error && m.id !== 'initial-welcome' && m.text.trim().length > 0)
      .slice(-10)
      .map((m) => ({
        role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
        text: m.text,
      }));

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, sender: 'user', text: q, timestamp },
      { id: aiMsgId, sender: 'ai', text: '', timestamp },
    ]);
    if (!textToSend) setInputQuery('');
    setIsThinking(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const context = buildAssistantContext({
        activeTab: 'ai_advisor',
        vouchers,
        transactions,
        recurringSchedules,
        auditLogs,
        securityStatus,
        isOffline,
        pendingOfflineCount,
      });

      await streamAssistantMessage({
        message: q,
        history,
        language: currentLang,
        thinkingLevel,
        context,
        signal: controller.signal,
        onDelta: (chunk) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === aiMsgId ? { ...m, text: m.text + chunk } : m))
          );
        },
      });
      sounds.playSuccess();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId && !m.text
              ? { ...m, text: 'Respons dihentikan.' }
              : m
          )
        );
      } else {
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal menghubungi layanan Asisten Virtual.';
        sounds.playAlert();
        setMessages((prev) =>
          prev.map((m) => (m.id === aiMsgId ? { ...m, error: message } : m))
        );
      }
    } finally {
      abortRef.current = null;
      setIsThinking(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" id="ai-advisor-tab-container">
      
      {/* Sub-Tab Navigation Switcher */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-200 dark:border-white/[0.08] pb-3 gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08]">
          <button
            id="ai-tab-risk-scoring-btn"
            onClick={() => {
              sounds.playClick();
              setActiveSubTab('risk_scoring');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all ${
              activeSubTab === 'risk_scoring'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>AI Risk Scoring & Anomali</span>
          </button>

          <button
            id="ai-tab-zakat-calc-btn"
            onClick={() => {
              sounds.playClick();
              setActiveSubTab('zakat_calculator');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all ${
              activeSubTab === 'zakat_calculator'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>Kalkulator Zakat & Nisab AI</span>
          </button>

          <button
            id="ai-tab-smart-contract-btn"
            onClick={() => {
              sounds.playClick();
              setActiveSubTab('smart_contract');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all ${
              activeSubTab === 'smart_contract'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Smart Contract Verification</span>
          </button>

          <button
            id="ai-tab-chat-advisor-btn"
            onClick={() => {
              sounds.playClick();
              setActiveSubTab('ai_chat');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all ${
              activeSubTab === 'ai_chat'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>Konsultan Fikih & Anomali AI</span>
          </button>
        </div>

        <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 font-mono">
          <span>{vouchers.length} Voucher · {transactions.length} Transaksi · DSN-MUI</span>
        </div>
      </div>

      {/* VIEW 0: AI RISK SCORING & ANOMALY DETECTION */}
      {activeSubTab === 'risk_scoring' && (
        <AiRiskScoringModule
          currentLang={currentLang}
          vouchers={vouchers}
          transactions={transactions}
          onUpdateVoucher={onUpdateVoucher}
          onShowToast={onShowToast}
        />
      )}

      {/* VIEW 1: DEDICATED ZAKAT & NISAB CALCULATOR MODULE */}
      {activeSubTab === 'zakat_calculator' && (
        <ZakatCalculatorModule
          currentLang={currentLang}
          vouchers={vouchers}
          onShowToast={onShowToast}
          onUpdateVoucher={onUpdateVoucher}
        />
      )}

      {/* VIEW 2: SMART CONTRACT VERIFICATION PANEL */}
      {activeSubTab === 'smart_contract' && (
        <SmartContractVerificationPanel
          currentLang={currentLang}
          vouchers={vouchers}
          onUpdateVoucher={onUpdateVoucher}
          onShowToast={onShowToast}
        />
      )}

      {/* VIEW 3: AI FIKIH CONVERSATIONAL ADVISOR (LIVE STREAMING) */}
      {activeSubTab === 'ai_chat' && (
        <div className="space-y-5">
          {/* Header */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Asisten Virtual &amp; Konsultan Syariah IslamiCityPay
              </div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                Konsultan Fikih Muamalah Digital &amp; Analisis Ledger Langsung
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 max-w-2xl">
                Tanyakan kepatuhan fatwa DSN-MUI, perhitungan zakat &amp; infaq bulanan, integrasi perbankan syariah, hingga draf strategi investor ESG berdasarkan data langsung platform.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-[#18181D] border border-slate-200 dark:border-white/[0.08]">
                {(['low', 'medium', 'high'] as AssistantThinkingLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setThinkingLevel(lvl);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      thinkingLevel === lvl
                        ? 'bg-white dark:bg-[#26262F] text-emerald-700 dark:text-emerald-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {lvl === 'low' ? 'Ringkas' : lvl === 'medium' ? 'Standar' : 'Mendalam'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  handleStopStream();
                  setMessages((prev) => prev.slice(0, 1));
                  onShowToast?.('Percakapan konsultasi AI direset.');
                }}
                className="p-2 rounded-lg bg-slate-100 dark:bg-[#18181D] border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                title="Reset percakapan"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Main Chat Interface */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] flex flex-col h-[560px]">
            {/* Quick Question Strip */}
            <div className="pb-3 border-b border-slate-100 dark:border-white/[0.06] flex items-center gap-2 overflow-x-auto">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 shrink-0 flex items-center gap-1">
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                Topik Cepat:
              </span>
              {quickPrompts.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => void handleSend(p)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-[#16161A] dark:hover:bg-[#202026] text-slate-700 dark:text-slate-300 rounded-lg text-xs shrink-0 whitespace-nowrap border border-slate-200 dark:border-white/[0.08] transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Message Stream */}
            <div className="flex-1 overflow-y-auto p-3 space-y-4 my-2">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-start gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {m.sender === 'ai' && (
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-2xl p-3.5 rounded-2xl text-xs space-y-2 leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-emerald-600 text-white rounded-tr-xs font-medium'
                        : m.error
                        ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-500/30 rounded-tl-xs'
                        : 'bg-slate-100 dark:bg-[#16161A] text-slate-800 dark:text-slate-200 rounded-tl-xs border border-slate-200 dark:border-white/[0.08]'
                    }`}
                  >
                    {m.error ? (
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <span>{m.error}</span>
                      </div>
                    ) : m.sender === 'user' ? (
                      <div className="whitespace-pre-wrap">{m.text}</div>
                    ) : m.text ? (
                      <AssistantMessageText text={m.text} />
                    ) : (
                      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                        <span className="w-3.5 h-3.5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                        <span>Menganalisis fatwa DSN-MUI &amp; data buku besar...</span>
                      </div>
                    )}

                    {m.citation && (
                      <div className="pt-2 border-t border-slate-200 dark:border-white/[0.06] text-[10px] text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
                        <BookOpen className="w-3 h-3 text-emerald-500 shrink-0" />
                        <span>Rujukan: {m.citation}</span>
                      </div>
                    )}

                    <div className={`flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums ${m.sender === 'user' ? 'text-emerald-100' : 'text-slate-400'}`}>
                      {m.sender === 'ai' && !m.error && m.text ? (
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(m.text);
                            setCopiedMsgId(m.id);
                            onShowToast?.('Jawaban disalin ke clipboard.');
                            setTimeout(() => setCopiedMsgId(null), 2000);
                          }}
                          className="inline-flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-400"
                        >
                          {copiedMsgId === m.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedMsgId === m.id ? 'Disalin' : 'Salin'}</span>
                        </button>
                      ) : <span />}
                      <span>{m.timestamp}</span>
                    </div>
                  </div>

                  {m.sender === 'user' && (
                    <div className="w-8 h-8 rounded-xl bg-slate-800 dark:bg-[#202026] text-slate-100 border border-slate-700 dark:border-white/[0.1] flex items-center justify-center shrink-0 font-bold text-xs">
                      ME
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="pt-3 border-t border-slate-200 dark:border-white/[0.06] flex items-center gap-2"
            >
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Tanyakan fatwa akad fikih, evaluasi voucher aktif, zakat bulanan, atau strategi SDGs..."
                className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-[#16161A] border border-slate-300 dark:border-white/[0.08] rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500/40 outline-none transition-all"
              />

              {isThinking ? (
                <button
                  type="button"
                  onClick={handleStopStream}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Hentikan</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!inputQuery.trim()}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Kirim</span>
                </button>
              )}
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
