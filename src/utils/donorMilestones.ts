import { InfaqTransactionRecord } from '../types';

export type MilestoneTierId =
  | 'sahabat_masjid'
  | 'muhibbin_infaq'
  | 'pejuang_jariyah'
  | 'wakif_utama';

export interface DonorMilestoneTier {
  id: MilestoneTierId;
  level: number;
  title: string;
  arabicHonorific: string;
  threshold: number;
  description: string;
  colorScheme: 'emerald' | 'teal' | 'indigo' | 'amber';
}

export const DONOR_MILESTONE_TIERS: DonorMilestoneTier[] = [
  {
    id: 'sahabat_masjid',
    level: 1,
    title: 'Sahabat Masjid',
    arabicHonorific: 'Shahibul Masjid',
    threshold: 50000,
    description: 'Donasi transaksi kumulatif mencapai Rp 50.000 untuk operasional masjid.',
    colorScheme: 'emerald',
  },
  {
    id: 'muhibbin_infaq',
    level: 2,
    title: 'Muhibbin Infaq',
    arabicHonorific: 'Muhibbul Infaq',
    threshold: 200000,
    description: 'Kontribusi rutin kumulatif menembus Rp 200.000 dengan infaq otomatis.',
    colorScheme: 'teal',
  },
  {
    id: 'pejuang_jariyah',
    level: 3,
    title: 'Pejuang Jariyah',
    arabicHonorific: 'Mujahidul Jariyah',
    threshold: 500000,
    description: 'Komitmen jariyah kumulatif mencapai Rp 500.000 bagi umat dan dhuafa.',
    colorScheme: 'indigo',
  },
  {
    id: 'wakif_utama',
    level: 4,
    title: 'Wakif Utama',
    arabicHonorific: 'Al-Wakif Al-A’zam',
    threshold: 1000000,
    description: 'Pencapaian tertinggi >= Rp 1.000.000 kumulatif sebagai pilar kemandirian masjid.',
    colorScheme: 'amber',
  },
];

export interface DonorMilestoneProfile {
  key: string;
  donorName: string;
  maskedPhone: string;
  txCount: number;
  totalInfaq: number;
  totalVolume: number;
  cumulativeDonation: number;
  primaryMosque: string;
  lastDate: string;
  lastTimestamp: number;
  unlockedBadges: DonorMilestoneTier[];
  highestBadge: DonorMilestoneTier | null;
  nextBadge: DonorMilestoneTier | null;
  amountToNext: number;
  progressToNextPct: number;
}

export const normalizeDonorName = (rawName: string): string => {
  return rawName.replace(/\s*\([^)]*\)\s*/g, '').trim();
};

export const buildDonorKey = (donorName: string, maskedPhone?: string): string => {
  const cleanName = normalizeDonorName(donorName) || donorName;
  return maskedPhone
    ? `${cleanName.toLowerCase()}::${maskedPhone}`
    : cleanName.toLowerCase();
};

export function computeDonorMilestones(
  records: InfaqTransactionRecord[]
): DonorMilestoneProfile[] {
  const map = new Map<
    string,
    {
      key: string;
      donorName: string;
      maskedPhone: string;
      txCount: number;
      totalInfaq: number;
      totalVolume: number;
      cumulativeDonation: number;
      primaryMosque: string;
      lastDate: string;
      lastTimestamp: number;
    }
  >();

  records.forEach((rec) => {
    const cleanName = normalizeDonorName(rec.donorName) || rec.donorName;
    const key = buildDonorKey(rec.donorName, rec.donorMaskedPhone);
    const ts = new Date(rec.timestamp).getTime() || 0;
    const txTotal = rec.totalAmount || rec.baseAmount + rec.infaqAdminFee;

    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        key,
        donorName: cleanName,
        maskedPhone: rec.donorMaskedPhone,
        txCount: 1,
        totalInfaq: rec.infaqAdminFee,
        totalVolume: rec.baseAmount,
        cumulativeDonation: txTotal,
        primaryMosque: rec.mosqueName,
        lastDate: rec.date,
        lastTimestamp: ts,
      });
    } else {
      existing.txCount += 1;
      existing.totalInfaq += rec.infaqAdminFee;
      existing.totalVolume += rec.baseAmount;
      existing.cumulativeDonation += txTotal;
      if (ts >= existing.lastTimestamp) {
        existing.lastTimestamp = ts;
        existing.lastDate = rec.date;
        existing.primaryMosque = rec.mosqueName;
      }
    }
  });

  return Array.from(map.values())
    .map((entry) => {
      const unlockedBadges = DONOR_MILESTONE_TIERS.filter(
        (tier) => entry.cumulativeDonation >= tier.threshold
      );
      const highestBadge =
        unlockedBadges.length > 0
          ? unlockedBadges[unlockedBadges.length - 1]
          : null;
      const nextBadge =
        DONOR_MILESTONE_TIERS.find(
          (tier) => entry.cumulativeDonation < tier.threshold
        ) || null;

      const prevThreshold = highestBadge ? highestBadge.threshold : 0;
      const amountToNext = nextBadge
        ? Math.max(0, nextBadge.threshold - entry.cumulativeDonation)
        : 0;

      let progressToNextPct = 100;
      if (nextBadge) {
        const span = Math.max(1, nextBadge.threshold - prevThreshold);
        const gainedInTier = Math.max(0, entry.cumulativeDonation - prevThreshold);
        progressToNextPct = Math.min(100, Math.round((gainedInTier / span) * 100));
      }

      return {
        ...entry,
        unlockedBadges,
        highestBadge,
        nextBadge,
        amountToNext,
        progressToNextPct,
      };
    })
    .sort((a, b) => {
      if (b.cumulativeDonation !== a.cumulativeDonation) {
        return b.cumulativeDonation - a.cumulativeDonation;
      }
      return b.txCount - a.txCount;
    });
}
