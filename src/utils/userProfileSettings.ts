export interface UserProfileSettings {
  monthlyRecurringDonation: boolean;
  recurringDayOfMonth: number;
  preferredDonorName: string;
  preferredMosqueId: string;
  preferredAllocationId: string;
  preferredAmount: number;
  updatedAt: string;
}

const LOCAL_PROFILE_STORAGE_KEY = 'islamicitypay_local_profile_settings';
const PROFILE_UPDATED_EVENT = 'islamicitypay:profile-settings-updated';

const getDefaultRecurringDay = (): number => {
  const today = new Date().getDate();
  return Math.min(28, Math.max(1, today));
};

export const getDefaultUserProfileSettings = (): UserProfileSettings => ({
  monthlyRecurringDonation: false,
  recurringDayOfMonth: getDefaultRecurringDay(),
  preferredDonorName: 'Ahmad Fauzi',
  preferredMosqueId: 'msj-01',
  preferredAllocationId: 'operasional',
  preferredAmount: 50000,
  updatedAt: new Date().toISOString(),
});

export function loadUserProfileSettings(): UserProfileSettings {
  const defaults = getDefaultUserProfileSettings();
  if (typeof window === 'undefined') {
    return defaults;
  }

  try {
    const raw = window.localStorage.getItem(LOCAL_PROFILE_STORAGE_KEY);
    if (!raw) {
      return defaults;
    }
    const parsed = JSON.parse(raw) as Partial<UserProfileSettings>;
    const clampedDay =
      typeof parsed.recurringDayOfMonth === 'number' && !Number.isNaN(parsed.recurringDayOfMonth)
        ? Math.min(28, Math.max(1, Math.round(parsed.recurringDayOfMonth)))
        : defaults.recurringDayOfMonth;

    return {
      monthlyRecurringDonation: Boolean(parsed.monthlyRecurringDonation),
      recurringDayOfMonth: clampedDay,
      preferredDonorName:
        typeof parsed.preferredDonorName === 'string' && parsed.preferredDonorName.trim()
          ? parsed.preferredDonorName
          : defaults.preferredDonorName,
      preferredMosqueId:
        typeof parsed.preferredMosqueId === 'string' && parsed.preferredMosqueId
          ? parsed.preferredMosqueId
          : defaults.preferredMosqueId,
      preferredAllocationId:
        typeof parsed.preferredAllocationId === 'string' && parsed.preferredAllocationId
          ? parsed.preferredAllocationId
          : defaults.preferredAllocationId,
      preferredAmount:
        typeof parsed.preferredAmount === 'number' && parsed.preferredAmount > 0
          ? parsed.preferredAmount
          : defaults.preferredAmount,
      updatedAt:
        typeof parsed.updatedAt === 'string' && parsed.updatedAt
          ? parsed.updatedAt
          : defaults.updatedAt,
    };
  } catch {
    return defaults;
  }
}

export function saveUserProfileSettings(
  updates: Partial<UserProfileSettings>
): UserProfileSettings {
  const current = loadUserProfileSettings();
  const nextDay =
    typeof updates.recurringDayOfMonth === 'number' && !Number.isNaN(updates.recurringDayOfMonth)
      ? Math.min(28, Math.max(1, Math.round(updates.recurringDayOfMonth)))
      : current.recurringDayOfMonth;

  const next: UserProfileSettings = {
    ...current,
    ...updates,
    recurringDayOfMonth: nextDay,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_PROFILE_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(
        new CustomEvent<UserProfileSettings>(PROFILE_UPDATED_EVENT, { detail: next })
      );
    } catch {
      // Ignore storage quota or private mode restrictions safely
    }
  }

  return next;
}

export function subscribeUserProfileSettings(
  onUpdate: (settings: UserProfileSettings) => void
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleCustomUpdate = (event: Event) => {
    const customEvent = event as CustomEvent<UserProfileSettings>;
    if (customEvent.detail) {
      onUpdate(customEvent.detail);
    } else {
      onUpdate(loadUserProfileSettings());
    }
  };

  const handleStorageUpdate = (event: StorageEvent) => {
    if (event.key === LOCAL_PROFILE_STORAGE_KEY) {
      onUpdate(loadUserProfileSettings());
    }
  };

  window.addEventListener(PROFILE_UPDATED_EVENT, handleCustomUpdate);
  window.addEventListener('storage', handleStorageUpdate);

  return () => {
    window.removeEventListener(PROFILE_UPDATED_EVENT, handleCustomUpdate);
    window.removeEventListener('storage', handleStorageUpdate);
  };
}

export function getNextMonthlyScheduleLabel(dayOfMonth: number): string {
  const safeDay = Math.min(28, Math.max(1, Math.round(dayOfMonth)));
  const now = new Date();
  const candidate = new Date(now.getFullYear(), now.getMonth(), safeDay);
  if (candidate.getTime() <= now.getTime()) {
    candidate.setMonth(candidate.getMonth() + 1);
  }
  return candidate.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
