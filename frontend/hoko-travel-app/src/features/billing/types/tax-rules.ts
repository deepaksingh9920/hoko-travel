import type { ServiceType } from '@/features/bookings/types'
import type { GstTreatment } from './invoice'

export interface TaxRulesVersion {
  version: string;
  effectiveFrom: string;
  disclaimer: string;
  servicePresets: Record<
    ServiceType,
    {
      serviceType: ServiceType;
      defaultTreatment: GstTreatment;
      suggestedHsnSac: string;
      configurableGstRateBps: number;
      notes: string;
    }
  >;
}
