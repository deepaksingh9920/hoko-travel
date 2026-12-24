import type { BookingServiceItem } from '@/features/bookings/types'
import { serviceSummaryLine } from '@/features/bookings/data/service-details'
import type { TaxRulesVersion } from '@/lib/types'

export interface PulledLine {
  serviceId: string
  description: string
  hsnSac: string
  quantity: number
  rateRupees: string
  discountRupees: string
  gstTreatment: 'TAXABLE' | 'PASS_THROUGH'
  gstRate: number
}

function isPristine(line: { serviceId?: string; description?: string; rateRupees?: string }): boolean {
  return !line.serviceId && !line.description?.trim() && !line.rateRupees?.trim()
}

/**
 * One invoice line per booking service, described with the full service summary
 * (sector, airline, flight number and PNR) plus the tax preset for that service type.
 */
export function linesFromServices(
  services: readonly BookingServiceItem[],
  presets?: TaxRulesVersion['servicePresets'],
): PulledLine[] {
  return services.map((service) => {
    const preset = presets?.[service.serviceType]
    return {
      serviceId: service.id,
      description: serviceSummaryLine(service) || service.description,
      hsnSac: preset?.suggestedHsnSac ?? '',
      quantity: 1,
      rateRupees: '',
      discountRupees: '0',
      gstTreatment: preset?.defaultTreatment ?? 'TAXABLE',
      gstRate: preset?.configurableGstRateBps ?? 1800,
    }
  })
}

/**
 * Replaces the untouched starter line with the pulled ones; otherwise appends only
 * services that are not already on the invoice (so re-pulling never duplicates).
 */
export function mergePulledLines<T extends { serviceId?: string }>(existing: readonly T[], pulled: PulledLine[]): T[] {
  if (pulled.length === 0) return [...existing]
  if (existing.length === 1 && isPristine(existing[0] as T & { serviceId?: string; description?: string; rateRupees?: string })) {
    return pulled as unknown as T[]
  }
  const present = new Set(existing.map((line) => line.serviceId).filter(Boolean))
  const added = pulled.filter((line) => !present.has(line.serviceId))
  return [...existing, ...(added as unknown as T[])]
}
