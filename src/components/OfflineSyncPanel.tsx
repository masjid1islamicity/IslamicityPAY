import React from 'react';
import {
  Wifi,
  WifiOff,
  Database,
  RefreshCw,
  CloudUpload,
  CheckCircle2,
  Clock,
  Trash2,
  X,
  AlertTriangle,
  HardDrive,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { OfflineQueuedTransaction } from '../types';
import { sounds } from '../utils/soundEffects';

interface OfflineSyncBannerProps {
  isBrowserOnline: boolean;
  isSimulatedOffline: boolean;
  onToggleSimulatedOffline: () => void;
  offlineQueue: OfflineQueuedTransaction[];
  isSyncing: boolean;
  onSyncNow: () => void;
  onOpenQueueModal: () => void;
}

export const OfflineSyncBanner: React.FC<OfflineSyncBannerProps> = ({
  isBrowserOnline,
  isSimulatedOffline,
  onToggleSimulatedOffline,
  offlineQueue,
  isSyncing,
  onSyncNow,
  onOpenQueueModal,
}) => {
  const isOffline = !isBrowserOnline || isSimulatedOffline;
  const pendingItems = offlineQueue.filter(
    (item) => item.syncStatus === 'PENDING' || item.syncStatus === 'FAILED' || item.syncStatus === 'SYNCING'
  );
  const pendingCount = pendingItems.length;
  const pendingVolume = pendingItems.reduce(
    (sum, item) => sum + (item.transaction.amount || 0),
    0
  );

  // Only show prominent banner when offline or when there are pending items waiting in IndexedDB
  if (!isOffline && pendingCount === 0) {
    return null;
  }

  return (
    <div
      id="offline-indexeddb-sync-banner"
      className={`mb-5 rounded-2xl border p-4 shadow-sm transition-all animate-fade-in ${
        isOffline
          ? 'bg-amber-500/10 dark:bg-amber-950/30 border-amber-500/35 text-amber-950 dark:text-amber-100'
          : 'bg-emerald-500/10 dark:bg-emerald-950/30 border-emerald-500/35 text-emerald-950 dark:text-emerald-100'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
              isOffline
                ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30'
                : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
            }`}
          >
            {isOffline ? (
              <WifiOff className="w-5 h-5" />
            ) : (
              <CloudUpload className="w-5 h-5" />
            )}
          </div>

          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-extrabold text-xs sm:text-sm">
                {isOffline
                  ? isBrowserOnline
                    ? 'Mode Offline Aktif (Simulasi) — Penyimpanan Lokal IndexedDB'
                    : 'Koneksi Terputus (Offline) — Penyimpanan Lokal IndexedDB Aktif'
                  : `Koneksi Pulih! ${pendingCount} Transaksi Siap Disinkronkan`}
              </h4>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-black/5 dark:bg-white/10">
                <Database className="w-3 h-3" />
                <span>IndexedDB Queue: {pendingCount}</span>
              </span>
            </div>

            <p className="text-[11px] opacity-85 leading-relaxed">
              {isOffline
                ? pendingCount > 0
                  ? `${pendingCount} transaksi (total Rp ${pendingVolume.toLocaleString('id-ID')}) tersimpan aman sementara di IndexedDB perangkat dan siap dikirim saat koneksi pulih.`
                  : 'Transaksi baru yang dilakukan saat offline otomatis disimpan sementara di IndexedDB lokal agar tidak ada data yang hilang.'
                : `Terdapat ${pendingCount} transaksi tertunda (Rp ${pendingVolume.toLocaleString('id-ID')}) di penyimpanan IndexedDB lokal. Klik Sync Now untuk menyinkronkan ke buku besar utama.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isBrowserOnline && isSimulatedOffline && (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onToggleSimulatedOffline();
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 text-slate-800 dark:text-white border border-black/10 dark:border-white/15 flex items-center gap-1.5 transition-all"
            >
              <Wifi className="w-3.5 h-3.5 text-emerald-500" />
              <span>Pulihkan Koneksi</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onOpenQueueModal();
            }}
            className="px-3 py-2 rounded-xl text-xs font-bold bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 text-slate-800 dark:text-white border border-black/10 dark:border-white/15 flex items-center gap-1.5 transition-all"
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Antrean IndexedDB ({offlineQueue.length})</span>
          </button>

          <button
            id="offline-sync-now-banner-btn"
            type="button"
            disabled={isOffline || isSyncing || pendingCount === 0}
            onClick={() => {
              sounds.playClick();
              onSyncNow();
            }}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all ${
              !isOffline && pendingCount > 0
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/25 hover:scale-[1.02]'
                : 'bg-slate-300/70 dark:bg-white/10 text-slate-500 dark:text-slate-400 cursor-not-allowed'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>
              {isSyncing
                ? 'Menyinkronkan...'
                : isOffline
                  ? 'Menunggu Koneksi'
                  : 'Sync Now'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface OfflineQueueModalProps {
  isOpen: boolean;
  onClose: () => void;
  isBrowserOnline: boolean;
  isSimulatedOffline: boolean;
  onToggleSimulatedOffline: () => void;
  offlineQueue: OfflineQueuedTransaction[];
  isSyncing: boolean;
  onSyncNow: () => void;
  onDeleteQueuedItem: (queueId: string) => void;
  onClearSynced: () => void;
}

export const OfflineQueueModal: React.FC<OfflineQueueModalProps> = ({
  isOpen,
  onClose,
  isBrowserOnline,
  isSimulatedOffline,
  onToggleSimulatedOffline,
  offlineQueue,
  isSyncing,
  onSyncNow,
  onDeleteQueuedItem,
  onClearSynced,
}) => {
  if (!isOpen) return null;

  const isOffline = !isBrowserOnline || isSimulatedOffline;
  const pendingItems = offlineQueue.filter(
    (item) => item.syncStatus === 'PENDING' || item.syncStatus === 'FAILED' || item.syncStatus === 'SYNCING'
  );
  const syncedItems = offlineQueue.filter((item) => item.syncStatus === 'SYNCED');
  const pendingAmount = pendingItems.reduce(
    (acc, cur) => acc + (cur.transaction.amount || 0),
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div className="bg-white dark:bg-[#121215] w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 dark:border-white/[0.08] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between bg-slate-50 dark:bg-[#16161A]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/25">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Penyimpanan Offline IndexedDB & Sinkronisasi
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                DB: islamicitypay_offline_db • Store: offline_transactions
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs">
          {/* Connection Control & Simulator */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-3 h-3 rounded-full shrink-0 ${
                  isOffline ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                }`}
              />
              <div>
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>
                    Status Jaringan:{' '}
                    {isOffline
                      ? isBrowserOnline
                        ? 'Offline (Mode Simulasi)'
                        : 'Offline (Browser Terputus)'
                      : 'Online & Siap Sinkronisasi'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isBrowserOnline
                    ? 'Anda dapat mengaktifkan Mode Offline untuk menguji penyimpanan transaksi ke IndexedDB lalu melakukan Sync Now.'
                    : 'Koneksi internet perangkat sedang terputus. Transaksi tetap dapat dicatat ke IndexedDB.'}
                </p>
              </div>
            </div>

            {isBrowserOnline && (
              <button
                id="toggle-simulated-offline-btn"
                type="button"
                onClick={() => {
                  sounds.playToggle();
                  onToggleSimulatedOffline();
                }}
                className={`px-3 py-2 rounded-xl text-xs font-bold border shrink-0 flex items-center gap-1.5 transition-all ${
                  isSimulatedOffline
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500'
                    : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30'
                }`}
              >
                {isSimulatedOffline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5" />
                    <span>Pulihkan Online</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5" />
                    <span>Simulasi Offline</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Summary KPI Row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 block">
                Menunggu Sync
              </span>
              <span className="text-lg font-black font-mono text-slate-900 dark:text-white">
                {pendingItems.length} Tx
              </span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">
                Sudah Tersinkron
              </span>
              <span className="text-lg font-black font-mono text-slate-900 dark:text-white">
                {syncedItems.length} Tx
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08]">
              <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 block">
                Nominal Tertunda
              </span>
              <span className="text-sm sm:text-base font-black font-mono text-slate-900 dark:text-white">
                Rp {pendingAmount.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          {/* Queue List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-emerald-500" />
                <span>Daftar Catatan Transaksi di IndexedDB</span>
              </h4>
              {syncedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    onClearSynced();
                  }}
                  className="text-[11px] font-semibold text-slate-500 hover:text-rose-500 transition-colors"
                >
                  Bersihkan yang Sudah Sync ({syncedItems.length})
                </button>
              )}
            </div>

            {offlineQueue.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 dark:border-white/[0.1] text-slate-400 space-y-2">
                <Sparkles className="w-7 h-7 mx-auto text-emerald-500/50" />
                <div className="font-bold text-slate-600 dark:text-slate-300">
                  Antrean IndexedDB Kosong
                </div>
                <p className="text-[11px] max-w-sm mx-auto">
                  Aktifkan &ldquo;Simulasi Offline&rdquo; lalu lakukan transaksi di Smart MasjidPay atau Penukaran Voucher untuk melihat penyimpanan lokal IndexedDB bekerja.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {offlineQueue.map((item) => {
                  const isPending = item.syncStatus === 'PENDING' || item.syncStatus === 'FAILED';
                  const isItemSyncing = item.syncStatus === 'SYNCING';
                  const isSynced = item.syncStatus === 'SYNCED';

                  return (
                    <div
                      key={item.queueId}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {item.infaqRecord?.txCode || item.transaction.id}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-200/70 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                            {item.kind === 'SMART_MASJID_INFAQ'
                              ? 'Smart MasjidPay'
                              : 'Penebusan Voucher'}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              isSynced
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : isItemSyncing
                                  ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                                  : item.syncStatus === 'FAILED'
                                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {isSynced ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Tersinkron</span>
                              </>
                            ) : isItemSyncing ? (
                              <>
                                <RefreshCw className="w-3 h-3 animate-spin" />
                                <span>Menyinkronkan</span>
                              </>
                            ) : item.syncStatus === 'FAILED' ? (
                              <>
                                <AlertTriangle className="w-3 h-3" />
                                <span>Gagal Sync</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3" />
                                <span>Pending di IndexedDB</span>
                              </>
                            )}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                          {item.transaction.merchantName}
                        </div>

                        <div className="text-[10px] font-mono text-slate-400">
                          Disimpan lokal: {new Date(item.queuedAt).toLocaleString('id-ID')}
                          {item.syncedAt && ` • Sync: ${new Date(item.syncedAt).toLocaleString('id-ID')}`}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="text-right font-mono">
                          <div className="font-extrabold text-slate-900 dark:text-white">
                            Rp {item.transaction.amount.toLocaleString('id-ID')}
                          </div>
                          {item.transaction.feeUjrah > 0 && (
                            <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                              +Infaq Rp {item.transaction.feeUjrah.toLocaleString('id-ID')}
                            </div>
                          )}
                        </div>

                        {isPending && (
                          <button
                            type="button"
                            onClick={() => {
                              sounds.playClick();
                              onDeleteQueuedItem(item.queueId);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                            title="Hapus item antrean"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Payload dilindungi SHA-256 & tetap aman saat browser ditutup.</span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.06] transition-colors"
            >
              Tutup
            </button>

            <button
              id="modal-sync-now-btn"
              type="button"
              disabled={isOffline || isSyncing || pendingItems.length === 0}
              onClick={() => {
                sounds.playClick();
                onSyncNow();
              }}
              className={`px-5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                !isOffline && pendingItems.length > 0
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-600/25'
                  : 'bg-slate-300 dark:bg-white/10 text-slate-500 dark:text-slate-400 cursor-not-allowed'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>
                {isSyncing
                  ? 'Menyinkronkan...'
                  : `Sync Now (${pendingItems.length})`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
