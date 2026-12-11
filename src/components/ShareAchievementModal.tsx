import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Download,
  Share2,
  Copy,
  Check,
  Image as ImageIcon,
  Award,
  Sparkles,
} from 'lucide-react';
import { DonorMilestoneProfile } from '../utils/donorMilestones';
import {
  renderAchievementCardDataUrl,
  buildAchievementCaption,
  ShareCardFormat,
  ShareCardTheme,
} from '../utils/achievementCardGenerator';
import { sounds } from '../utils/soundEffects';

interface ShareAchievementModalProps {
  isOpen: boolean;
  onClose: () => void;
  donors: DonorMilestoneProfile[];
  initialDonorKey?: string | null;
  onShowToast?: (message: string) => void;
}

export const ShareAchievementModal: React.FC<ShareAchievementModalProps> = ({
  isOpen,
  onClose,
  donors,
  initialDonorKey,
  onShowToast,
}) => {
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [format, setFormat] = useState<ShareCardFormat>('square');
  const [theme, setTheme] = useState<ShareCardTheme>('emerald');
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);

  useEffect(() => {
    if (!isOpen || donors.length === 0) return;
    if (initialDonorKey && donors.some((d) => d.key === initialDonorKey)) {
      setSelectedKey(initialDonorKey);
    } else if (!selectedKey || !donors.some((d) => d.key === selectedKey)) {
      setSelectedKey(donors[0].key);
    }
    setCopiedCaption(false);
    setCopiedImage(false);
  }, [isOpen, initialDonorKey, donors, selectedKey]);

  const activeDonor = useMemo(() => {
    if (donors.length === 0) return null;
    return donors.find((d) => d.key === selectedKey) || donors[0];
  }, [donors, selectedKey]);

  const previewDataUrl = useMemo(() => {
    if (!isOpen || !activeDonor) return '';
    return renderAchievementCardDataUrl({
      donor: activeDonor,
      format,
      theme,
    });
  }, [isOpen, activeDonor, format, theme]);

  const captionText = useMemo(() => {
    if (!activeDonor) return '';
    return buildAchievementCaption(activeDonor);
  }, [activeDonor]);

  if (!isOpen || !activeDonor) return null;

  const badgeSlug = (activeDonor.highestBadge?.id || 'sahabat_pemula').toLowerCase();
  const donorSlug = activeDonor.donorName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const fileName = `SmartMasjidPay_${donorSlug}_${badgeSlug}_${format}.png`;

  const handleDownloadPng = () => {
    if (!previewDataUrl) return;
    sounds.playSuccess();
    const link = document.createElement('a');
    link.href = previewDataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onShowToast?.(`Kartu pencapaian "${activeDonor.donorName}" berhasil diunduh (${fileName}).`);
  };

  const handleCopyCaption = async () => {
    sounds.playClick();
    try {
      await navigator.clipboard.writeText(captionText);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2000);
      onShowToast?.('Caption media sosial berhasil disalin ke clipboard.');
    } catch {
      onShowToast?.('Gagal menyalin caption.');
    }
  };

  const handleCopyImage = async () => {
    if (!previewDataUrl) return;
    sounds.playClick();
    try {
      const response = await fetch(previewDataUrl);
      const blob = await response.blob();
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedImage(true);
        setTimeout(() => setCopiedImage(false), 2000);
        onShowToast?.('Gambar kartu pencapaian berhasil disalin ke clipboard!');
        return;
      }
      handleDownloadPng();
    } catch {
      handleDownloadPng();
    }
  };

  const handleNativeSocialShare = async () => {
    if (!previewDataUrl) return;
    sounds.playClick();
    try {
      const response = await fetch(previewDataUrl);
      const blob = await response.blob();
      const imageFile = new File([blob], fileName, { type: 'image/png' });

      if (navigator.share && navigator.canShare?.({ files: [imageFile] })) {
        await navigator.share({
          title: `Milestone Donatur: ${activeDonor.highestBadge?.title || 'Sahabat Masjid'}`,
          text: captionText,
          files: [imageFile],
        });
        onShowToast?.('Berhasil membuka menu berbagi ke media sosial!');
        return;
      }

      if (navigator.share) {
        await navigator.share({
          title: `Milestone Donatur: ${activeDonor.highestBadge?.title || 'Sahabat Masjid'}`,
          text: captionText,
        });
        onShowToast?.('Teks pencapaian dibagikan! Anda juga dapat mengunduh gambar PNG di sebelah.');
        return;
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
    }

    // Graceful fallback: download PNG + copy caption
    handleDownloadPng();
    try {
      await navigator.clipboard.writeText(captionText);
      onShowToast?.('Gambar PNG diunduh & caption disalin! Siap diunggah ke Instagram / WhatsApp / X.');
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div className="bg-white dark:bg-[#121215] w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 dark:border-white/[0.08] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between bg-slate-50 dark:bg-[#16161A]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/25">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Share Achievement — Kartu Pencapaian Media Sosial
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Buat dan unduh kartu gambar beresolusi tinggi untuk Instagram, WhatsApp Status, X, atau LinkedIn.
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

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 text-xs">
          {/* Left: Generated Image Card Preview */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center rounded-2xl bg-slate-100 dark:bg-[#0B0B0E] border border-slate-200 dark:border-white/[0.08] p-4 min-h-[320px]">
            {previewDataUrl ? (
              <img
                src={previewDataUrl}
                alt={`Achievement Card untuk ${activeDonor.donorName}`}
                className="max-h-[420px] w-auto rounded-xl shadow-2xl border border-black/10 dark:border-white/10 object-contain"
              />
            ) : (
              <div className="text-slate-400 flex flex-col items-center gap-2">
                <ImageIcon className="w-8 h-8" />
                <span>Menyiapkan pratinjau kartu...</span>
              </div>
            )}
            <div className="mt-3 text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Resolusi: {format === 'square' ? '1080 × 1080 px (PNG)' : '1200 × 630 px (PNG)'}
            </div>
          </div>

          {/* Right: Customization Controls & Share Actions */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              {/* Donor Selector */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 dark:text-slate-200 block">
                  Pilih Donatur / Penerima Lencana
                </label>
                <select
                  value={activeDonor.key}
                  onChange={(e) => {
                    sounds.playClick();
                    setSelectedKey(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  {donors.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.donorName} — {d.highestBadge?.title || 'Sahabat Pemula'} (
                      {d.txCount}x • Rp {d.cumulativeDonation.toLocaleString('id-ID')})
                    </option>
                  ))}
                </select>
              </div>

              {/* Format Switcher */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 dark:text-slate-200 block">
                  Format Dimensi Sosial Media
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setFormat('square');
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                      format === 'square'
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Square 1:1 (IG / WA)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setFormat('landscape');
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                      format === 'landscape'
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Landscape (X / LinkedIn)
                  </button>
                </div>
              </div>

              {/* Theme Switcher */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 dark:text-slate-200 block">
                  Nuansa Warna Kartu
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setTheme('emerald');
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                      theme === 'emerald'
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Emerald Sanctuary
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setTheme('gold');
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                      theme === 'gold'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                        : 'border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Royal Gold Crest
                  </button>
                </div>
              </div>

              {/* Caption Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 dark:text-slate-200">
                    Caption Siap Posting
                  </label>
                  <button
                    type="button"
                    onClick={handleCopyCaption}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    {copiedCaption ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin Teks</span>
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  readOnly
                  rows={4}
                  value={captionText}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed resize-none focus:outline-hidden"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/[0.08]">
              <button
                id="share-achievement-social-btn"
                type="button"
                onClick={handleNativeSocialShare}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm shadow-emerald-600/20 transition-all"
              >
                <Share2 className="w-4 h-4" />
                <span>Bagikan ke Media Sosial</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  id="download-achievement-png-btn"
                  type="button"
                  onClick={handleDownloadPng}
                  className="py-2 px-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh PNG</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyImage}
                  className="py-2 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-200 dark:border-white/[0.08] transition-all"
                >
                  {copiedImage ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Gambar Disalin</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Salin Gambar</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
