import {
  DONOR_MILESTONE_TIERS,
  DonorMilestoneProfile,
  DonorMilestoneTier,
} from './donorMilestones';

export type ShareCardFormat = 'square' | 'landscape';
export type ShareCardTheme = 'emerald' | 'gold';

interface RenderAchievementCardOptions {
  donor: DonorMilestoneProfile;
  format: ShareCardFormat;
  theme: ShareCardTheme;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawIslamicStarPattern(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  strokeStyle: string,
  lineWidth = 1.5
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

function getBadgePalette(badge: DonorMilestoneTier | null, theme: ShareCardTheme) {
  if (theme === 'gold' || badge?.colorScheme === 'amber') {
    return {
      accent: '#f59e0b',
      accentLight: '#fcd34d',
      glow: 'rgba(245, 158, 11, 0.28)',
      crestBgTop: '#92400e',
      crestBgBottom: '#451a03',
    };
  }
  if (badge?.colorScheme === 'indigo') {
    return {
      accent: '#818cf8',
      accentLight: '#c7d2fe',
      glow: 'rgba(99, 102, 241, 0.28)',
      crestBgTop: '#312e81',
      crestBgBottom: '#1e1b4b',
    };
  }
  if (badge?.colorScheme === 'teal') {
    return {
      accent: '#2dd4bf',
      accentLight: '#99f6e4',
      glow: 'rgba(20, 184, 166, 0.28)',
      crestBgTop: '#115e59',
      crestBgBottom: '#042f2e',
    };
  }
  return {
    accent: '#10b981',
    accentLight: '#6ee7b7',
    glow: 'rgba(16, 185, 129, 0.28)',
    crestBgTop: '#065f46',
    crestBgBottom: '#022c22',
  };
}

export function renderAchievementCardDataUrl({
  donor,
  format,
  theme,
}: RenderAchievementCardOptions): string {
  const width = format === 'square' ? 1080 : 1200;
  const height = format === 'square' ? 1080 : 630;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const palette = getBadgePalette(donor.highestBadge, theme);
  const badgeTitle = donor.highestBadge?.title || 'Sahabat Masjid Pemula';
  const badgeHonorific =
    donor.highestBadge?.arabicHonorific || 'Muhibbul Khairat';

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  if (theme === 'gold') {
    bgGrad.addColorStop(0, '#0f1713');
    bgGrad.addColorStop(0.55, '#131d17');
    bgGrad.addColorStop(1, '#1a1408');
  } else {
    bgGrad.addColorStop(0, '#041f16');
    bgGrad.addColorStop(0.55, '#071b16');
    bgGrad.addColorStop(1, '#0a0f12');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient radial glow
  const glowGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.35,
    40,
    width * 0.5,
    height * 0.35,
    width * 0.52
  );
  glowGrad.addColorStop(0, palette.glow);
  glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, width, height);

  // Decorative Islamic geometric star lattice in background
  const patternCenterX = format === 'square' ? width * 0.5 : width * 0.78;
  const patternCenterY = format === 'square' ? height * 0.34 : height * 0.44;
  drawIslamicStarPattern(
    ctx,
    patternCenterX,
    patternCenterY,
    format === 'square' ? 240 : 190,
    format === 'square' ? 130 : 105,
    8,
    'rgba(255, 255, 255, 0.045)',
    2
  );
  drawIslamicStarPattern(
    ctx,
    patternCenterX,
    patternCenterY,
    format === 'square' ? 310 : 250,
    format === 'square' ? 190 : 155,
    12,
    'rgba(255, 255, 255, 0.03)',
    1.5
  );

  // Outer frame border
  const pad = format === 'square' ? 40 : 30;
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 32);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top Header: Brand + Verification Label
  const headerY = pad + 44;
  ctx.font = 'bold 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText('Smart Masjid', pad + 44, headerY);
  const brandWidth = ctx.measureText('Smart Masjid').width;
  ctx.fillStyle = '#34d399';
  ctx.fillText('Pay', pad + 44 + brandWidth, headerY);

  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.accentLight;
  ctx.textAlign = 'right';
  ctx.fillText('DONOR MILESTONE CERTIFICATE', width - pad - 44, headerY - 2);

  // Subtle top divider
  ctx.beginPath();
  ctx.moveTo(pad + 44, headerY + 22);
  ctx.lineTo(width - pad - 44, headerY + 22);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (format === 'square') {
    // --- SQUARE 1080x1080 LAYOUT ---
    const cx = width / 2;
    const crestY = 300;

    // Badge Crest Medallion
    const crestGrad = ctx.createLinearGradient(cx, crestY - 100, cx, crestY + 100);
    crestGrad.addColorStop(0, palette.crestBgTop);
    crestGrad.addColorStop(1, palette.crestBgBottom);

    ctx.beginPath();
    ctx.arc(cx, crestY, 102, 0, Math.PI * 2);
    ctx.fillStyle = crestGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = palette.accent;
    ctx.stroke();

    drawIslamicStarPattern(ctx, cx, crestY, 76, 46, 8, palette.accentLight, 2.5);

    ctx.font = 'bold 28px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(
      donor.highestBadge ? `TIER ${donor.highestBadge.level}` : 'AKTIF',
      cx,
      crestY + 10
    );

    // Honorific + Badge Title
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = palette.accentLight;
    ctx.fillText(badgeHonorific.toUpperCase(), cx, crestY + 150);

    ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(badgeTitle, cx, crestY + 214);

    // Donor Name
    ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.fillText('Dianugerahkan kepada Donatur Rutin:', cx, crestY + 275);

    ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#34d399';
    ctx.fillText(donor.donorName, cx, crestY + 332);

    // 3-Column Metrics Box
    const boxX = pad + 44;
    const boxY = 690;
    const boxW = width - (pad + 44) * 2;
    const boxH = 148;
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 20);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const colW = boxW / 3;
    const stats = [
      {
        label: 'DONASI KUMULATIF',
        value: `Rp ${donor.cumulativeDonation.toLocaleString('id-ID')}`,
        color: '#ffffff',
      },
      {
        label: 'INFAQ KAS MASJID',
        value: `Rp ${donor.totalInfaq.toLocaleString('id-ID')}`,
        color: '#34d399',
      },
      {
        label: 'KEISTIQAMAHAN',
        value: `${donor.txCount}x Transaksi`,
        color: palette.accentLight,
      },
    ];

    stats.forEach((st, idx) => {
      const colCenter = boxX + colW * idx + colW / 2;
      if (idx > 0) {
        ctx.beginPath();
        ctx.moveTo(boxX + colW * idx, boxY + 24);
        ctx.lineTo(boxX + colW * idx, boxY + boxH - 24);
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
      ctx.textAlign = 'center';
      ctx.fillText(st.label, colCenter, boxY + 52);

      ctx.font = '800 28px "JetBrains Mono", monospace';
      ctx.fillStyle = st.color;
      ctx.fillText(st.value, colCenter, boxY + 98);
    });

    // Unlocked Tiers Strip
    const stripY = 885;
    const tierSpan = boxW / DONOR_MILESTONE_TIERS.length;
    DONOR_MILESTONE_TIERS.forEach((t, idx) => {
      const unlocked = donor.cumulativeDonation >= t.threshold;
      const tx = boxX + tierSpan * idx + tierSpan / 2;
      ctx.beginPath();
      ctx.arc(tx, stripY, 10, 0, Math.PI * 2);
      ctx.fillStyle = unlocked ? palette.accent : 'rgba(255,255,255,0.15)';
      ctx.fill();

      ctx.font = unlocked
        ? '700 15px "Plus Jakarta Sans", system-ui, sans-serif'
        : '500 15px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = unlocked ? '#ffffff' : 'rgba(148,163,184,0.55)';
      ctx.textAlign = 'center';
      ctx.fillText(t.title, tx, stripY + 32);
    });

    // Footer
    ctx.textAlign = 'left';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
    ctx.fillText(`Masjid Utama: ${donor.primaryMosque}`, pad + 44, height - pad - 36);

    ctx.textAlign = 'right';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillStyle = '#34d399';
    ctx.fillText('100% Admin Fee = Infaq Kas Masjid', width - pad - 44, height - pad - 36);
  } else {
    // --- LANDSCAPE 1200x630 LAYOUT ---
    const leftX = pad + 44;

    ctx.textAlign = 'left';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = palette.accentLight;
    ctx.fillText(badgeHonorific.toUpperCase(), leftX, 175);

    ctx.font = '800 50px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(badgeTitle, leftX, 234);

    ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.fillText('Pencapaian Donatur Rutin:', leftX, 286);

    ctx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#34d399';
    ctx.fillText(donor.donorName, leftX, 332);

    // Stats Box on Left Bottom
    const boxW = 700;
    const boxH = 122;
    const boxY = 382;
    drawRoundedRect(ctx, leftX, boxY, boxW, boxH, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const colW = boxW / 3;
    const stats = [
      {
        label: 'DONASI KUMULATIF',
        value: `Rp ${donor.cumulativeDonation.toLocaleString('id-ID')}`,
        color: '#ffffff',
      },
      {
        label: 'INFAQ MASJID',
        value: `Rp ${donor.totalInfaq.toLocaleString('id-ID')}`,
        color: '#34d399',
      },
      {
        label: 'FREKUENSI',
        value: `${donor.txCount}x Transaksi`,
        color: palette.accentLight,
      },
    ];

    stats.forEach((st, idx) => {
      const colCenter = leftX + colW * idx + colW / 2;
      if (idx > 0) {
        ctx.beginPath();
        ctx.moveTo(leftX + colW * idx, boxY + 20);
        ctx.lineTo(leftX + colW * idx, boxY + boxH - 20);
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
      ctx.textAlign = 'center';
      ctx.fillText(st.label, colCenter, boxY + 44);

      ctx.font = '800 24px "JetBrains Mono", monospace';
      ctx.fillStyle = st.color;
      ctx.fillText(st.value, colCenter, boxY + 84);
    });

    // Right Crest Medallion
    const crestX = width - 220;
    const crestY = 310;
    const crestGrad = ctx.createLinearGradient(
      crestX,
      crestY - 110,
      crestX,
      crestY + 110
    );
    crestGrad.addColorStop(0, palette.crestBgTop);
    crestGrad.addColorStop(1, palette.crestBgBottom);

    ctx.beginPath();
    ctx.arc(crestX, crestY, 110, 0, Math.PI * 2);
    ctx.fillStyle = crestGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = palette.accent;
    ctx.stroke();

    drawIslamicStarPattern(ctx, crestX, crestY, 82, 50, 8, palette.accentLight, 2.5);

    ctx.font = 'bold 26px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(
      donor.highestBadge ? `TIER ${donor.highestBadge.level}` : 'AKTIF',
      crestX,
      crestY + 9
    );

    ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = palette.accentLight;
    ctx.fillText(
      `${donor.unlockedBadges.length}/${DONOR_MILESTONE_TIERS.length} Lencana Terbuka`,
      crestX,
      crestY + 148
    );

    // Footer
    ctx.textAlign = 'left';
    ctx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
    ctx.fillText(`Masjid Utama: ${donor.primaryMosque}`, leftX, height - pad - 24);

    ctx.textAlign = 'right';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillStyle = '#34d399';
    ctx.fillText('100% Admin Fee = Infaq Kas Masjid', width - pad - 44, height - pad - 24);
  }

  return canvas.toDataURL('image/png');
}

export function buildAchievementCaption(donor: DonorMilestoneProfile): string {
  const badgeName = donor.highestBadge?.title || 'Sahabat Masjid Pemula';
  return (
    `Alhamdulillah! Meraih Lencana Digital "${badgeName}" di Smart MasjidPay atas ${donor.txCount}x transaksi syariah ` +
    `(kumulatif Rp ${donor.cumulativeDonation.toLocaleString('id-ID')}) dengan Rp ${donor.totalInfaq.toLocaleString('id-ID')} infaq otomatis untuk ${donor.primaryMosque}.\n\n` +
    `Setiap transaksi digital mengalirkan 100% biaya admin menjadi amal jariyah masjid.\n` +
    `#SmartMasjidPay #InfaqMasjid #EkonomiSyariah #AmalJariyah`
  );
}
