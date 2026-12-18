import { GstTreatment, ServiceType } from '@prisma/client';

export interface ServiceTaxRulePreset {
  serviceType: ServiceType;
  defaultTreatment: GstTreatment;
  suggestedHsnSac: string;
  /**
   * Configurable GST rate in basis points (100 bps = 1%).
   * Treated strictly as an editable default preset; agencies must verify
   * applicable SAC/HSN codes and GST rates with their tax advisor.
   */
  configurableGstRateBps: number;
  notes: string;
}

export interface TaxRulesVersion {
  version: string;
  effectiveFrom: string;
  disclaimer: string;
  servicePresets: Record<ServiceType, ServiceTaxRulePreset>;
  tcsDefaults: {
    enabledByDefault: boolean;
    defaultRateBps: number;
    applyOn: 'TAXABLE_PLUS_PASS_THROUGH' | 'TAXABLE_ONLY' | 'GROSS_TOTAL';
  };
}

export const DEFAULT_TAX_RULES_VERSION = '2026.1';

export const TAX_RULES_VERSIONS: Record<string, TaxRulesVersion> = {
  '2026.1': {
    version: '2026.1',
    effectiveFrom: '2026-04-01',
    disclaimer:
      'Configurable agency billing presets only. Confirm SAC/HSN, GST rates, and TCS applicability with your Chartered Accountant.',
    servicePresets: {
      FLIGHT: {
        serviceType: ServiceType.FLIGHT,
        defaultTreatment: GstTreatment.TAXABLE,
        suggestedHsnSac: '998551',
        configurableGstRateBps: 1800,
        notes: 'Reservation / service fee configurable preset',
      },
      VISA: {
        serviceType: ServiceType.VISA,
        defaultTreatment: GstTreatment.TAXABLE,
        suggestedHsnSac: '998559',
        configurableGstRateBps: 1800,
        notes: 'Visa facilitation fee; embassy fees should use PASS_THROUGH',
      },
      PASSPORT: {
        serviceType: ServiceType.PASSPORT,
        defaultTreatment: GstTreatment.TAXABLE,
        suggestedHsnSac: '998559',
        configurableGstRateBps: 1800,
        notes: 'Passport assistance fee; govt fees should use PASS_THROUGH',
      },
      HOTEL: {
        serviceType: ServiceType.HOTEL,
        defaultTreatment: GstTreatment.TAXABLE,
        suggestedHsnSac: '998552',
        configurableGstRateBps: 500,
        notes: 'Accommodation / booking service configurable preset',
      },
      PACKAGE: {
        serviceType: ServiceType.PACKAGE,
        defaultTreatment: GstTreatment.TAXABLE,
        suggestedHsnSac: '998552',
        configurableGstRateBps: 500,
        notes: 'Tour operator package configurable preset',
      },
    },
    tcsDefaults: {
      enabledByDefault: false,
      defaultRateBps: 0,
      applyOn: 'TAXABLE_PLUS_PASS_THROUGH',
    },
  },
};

export function getTaxRulesVersion(version?: string): TaxRulesVersion {
  const key = version ?? DEFAULT_TAX_RULES_VERSION;
  return (
    TAX_RULES_VERSIONS[key] ?? TAX_RULES_VERSIONS[DEFAULT_TAX_RULES_VERSION]
  );
}
