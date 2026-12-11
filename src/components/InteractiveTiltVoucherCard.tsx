import React, { useRef, useEffect } from 'react';
import { Voucher } from '../types';
import { sounds } from '../utils/soundEffects';

interface InteractiveTiltVoucherCardProps {
  voucher: Voucher;
  onViewDetails: (voucher: Voucher) => void;
  onRedeem: (voucher: Voucher) => void;
}

export const InteractiveTiltVoucherCard: React.FC<InteractiveTiltVoucherCardProps> = ({
  voucher,
  onViewDetails,
  onRedeem,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const isPressedRef = useRef<boolean>(false);

  const resetTransform = () => {
    const card = cardRef.current;
    const sheen = sheenRef.current;
    if (card) {
      card.style.transition =
        'transform 420ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 300ms ease, border-color 200ms ease';
      card.style.transform =
        'perspective(800px) rotateX(0deg) rotateY(0deg) translate3d(0px, 0px, 0px) scale3d(1, 1, 1)';
    }
    if (sheen) {
      sheen.style.opacity = '0';
    }
  };

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  const applyTilt = (clientX: number, clientY: number) => {
    const card = cardRef.current;
    if (!card) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      card.style.transform = 'translate3d(0px, -2px, 0px)';
      return;
    }

    const rect = card.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const relX = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const relY = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));

    // Normalized -1 to +1 around card center
    const normX = (relX - 0.5) * 2;
    const normY = (relY - 0.5) * 2;

    const maxTiltX = 8.5;
    const maxTiltY = 10.5;
    const rotateX = (-normY * maxTiltX).toFixed(2);
    const rotateY = (normX * maxTiltY).toFixed(2);
    const scale = isPressedRef.current ? 0.985 : 1.022;
    const liftY = isPressedRef.current ? -1 : -5;

    card.style.transition =
      'transform 80ms cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 220ms ease, border-color 200ms ease';
    card.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translate3d(0px, ${liftY}px, 12px) scale3d(${scale}, ${scale}, 1)`;

    const sheen = sheenRef.current;
    if (sheen) {
      const sheenX = (relX * 100).toFixed(1);
      const sheenY = (relY * 100).toFixed(1);
      sheen.style.opacity = '1';
      sheen.style.background = `radial-gradient(circle 130px at ${sheenX}% ${sheenY}%, rgba(16, 185, 129, 0.16), rgba(255, 255, 255, 0.08) 45%, transparent 75%)`;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const { clientX, clientY } = e;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
    }
    rafIdRef.current = requestAnimationFrame(() => {
      applyTilt(clientX, clientY);
    });
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    applyTilt(e.clientX, e.clientY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isPressedRef.current = true;
    applyTilt(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isPressedRef.current = false;
    applyTilt(e.clientX, e.clientY);
  };

  const handlePointerLeave = () => {
    isPressedRef.current = false;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    resetTransform();
  };

  return (
    <div
      ref={cardRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      onClick={() => {
        sounds.playClick();
        onViewDetails(voucher);
      }}
      className="relative overflow-hidden p-3 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08] shadow-xs hover:shadow-lg hover:shadow-emerald-500/15 hover:border-emerald-500/50 cursor-pointer space-y-2 will-change-transform select-none"
    >
      {/* Specular Pointer Sheen Overlay */}
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200"
      />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="font-bold text-xs text-slate-900 dark:text-white truncate max-w-[170px]">
          {voucher.title}
        </span>
        <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold whitespace-nowrap shrink-0">
          {voucher.shariaContract}
        </span>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-2">
        <div>
          <span className="text-[10px] text-slate-400 block font-mono tabular-nums">
            {voucher.code}
          </span>
          <span className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            Rp {voucher.remainingBalance.toLocaleString('id-ID')}
          </span>
        </div>

        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            sounds.playClick();
            onRedeem(voucher);
          }}
          className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[11px] font-bold hover:bg-emerald-500 active:scale-95 transition-transform shadow-xs whitespace-nowrap shrink-0"
        >
          Tukar
        </button>
      </div>

      <div className="relative z-10 text-[9px] text-slate-400 flex items-center justify-between pt-1.5 border-t border-slate-100 dark:border-white/[0.06] font-mono tabular-nums">
        <span>Kedaluwarsa: {voucher.expiryDate}</span>
        <span className="text-emerald-500 font-sans font-medium">E2EE Protected</span>
      </div>
    </div>
  );
};
