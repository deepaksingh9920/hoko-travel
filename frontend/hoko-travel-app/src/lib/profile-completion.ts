import { toast } from 'sonner'
import type { BusinessSummary } from '@/lib/types'

const PROFILE_FIELDS = ['gstin', 'stateCode', 'address', 'phone', 'email'] as const

/** Registered owners fill in only a few fields at signup; the rest are set in Settings. */
export function needsProfileCompletion(business: BusinessSummary | null, role: string | null): boolean {
  if (role !== 'OWNER' || !business) return false
  return PROFILE_FIELDS.some((key) => {
    const value = business[key]
    return typeof value === 'string' ? value.trim().length === 0 : !value
  })
}

export function remindCompleteProfile(
  business: BusinessSummary | null,
  role: string | null,
  navigate: (to: string) => void,
): void {
  if (!needsProfileCompletion(business, role)) return
  toast.info('Complete your business profile', {
    description: 'Add your tax and business details in Settings so documents carry the right information.',
    action: { label: 'Open settings', onClick: () => navigate('/settings') },
  })
}
