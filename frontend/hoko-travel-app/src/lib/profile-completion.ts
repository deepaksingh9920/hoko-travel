import { toast } from 'sonner'
import { todayIstKey } from '@/lib/format'
import type { BusinessSummary } from '@/lib/types'

const PROFILE_FIELDS = ['gstin', 'stateCode', 'address', 'phone', 'email'] as const
const REMINDER_SEEN_PREFIX = 'hoko:profile-reminder-seen'

/** Registered owners fill in only a few fields at signup; the rest are set in Settings. */
export function needsProfileCompletion(business: BusinessSummary | null, role: string | null): boolean {
  if (role !== 'OWNER' || !business) return false
  return PROFILE_FIELDS.some((key) => {
    const value = business[key]
    return typeof value === 'string' ? value.trim().length === 0 : !value
  })
}

function seenToday(businessId: string): boolean {
  try {
    return localStorage.getItem(`${REMINDER_SEEN_PREFIX}:${businessId}`) === todayIstKey()
  } catch {
    return false
  }
}

function markSeen(businessId: string): void {
  try {
    localStorage.setItem(`${REMINDER_SEEN_PREFIX}:${businessId}`, todayIstKey())
  } catch {
    // private mode / storage full — the reminder just repeats next time
  }
}

export function remindCompleteProfile(
  business: BusinessSummary | null,
  role: string | null,
  navigate: (to: string) => void,
): void {
  if (!needsProfileCompletion(business, role)) return
  // Once a day per business: nagging on every create click gets ignored.
  if (seenToday(business!.id)) return
  markSeen(business!.id)
  toast.info('Complete your business profile', {
    description: 'Add your tax and business details in Settings so documents carry the right information.',
    action: { label: 'Open settings', onClick: () => navigate('/settings') },
  })
}
