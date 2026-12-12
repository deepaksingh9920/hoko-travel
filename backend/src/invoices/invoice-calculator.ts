import { BadRequestException } from '@nestjs/common';
import { GstTreatment } from '@prisma/client';

export interface InvoiceLineInput {
  serviceId?: string | null;
  position: number;
  description: string;
  hsnSac?: string | null;
  quantity: number;
  /** Unit rate in integer paise */
  rate: number;
  /** Total line discount in integer paise */
  discount: number;
  gstTreatment: GstTreatment;
  /** GST rate in basis points (100 bps = 1%, e.g. 1800 = 18%) */
  gstRate: number;
}

export interface CalculatedInvoiceLine extends InvoiceLineInput {
  lineSubtotal: number;
  taxableValue: number;
  passThroughValue: number;
  taxAmount: number;
}

export type TcsBaseMode =
  'TAXABLE_PLUS_PASS_THROUGH' | 'TAXABLE_ONLY' | 'GROSS_TOTAL';

export interface InvoiceCalculationInput {
  lines: InvoiceLineInput[];
  businessStateCode?: string | null;
  placeOfSupply?: string | null;
  roundOffEnabled: boolean;
  /** Configurable TCS rate in basis points (0 = no TCS) */
  tcsRateBps?: number;
  tcsBaseMode?: TcsBaseMode;
}

export interface InvoiceCalculationResult {
  lines: CalculatedInvoiceLine[];
  isInterState: boolean;
  subtotal: number;
  passThroughTotal: number;
  discountTotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  tcs: number;
  roundOff: number;
  total: number;
}

function assertSafeNonNegativeInt(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0 || !Number.isSafeInteger(value)) {
    throw new BadRequestException(
      `${label} must be a non-negative safe integer in paise`,
    );
  }
}

/**
 * Computes half-up integer percentage using basis points (100 bps = 1%)
 * strictly via BigInt arithmetic with zero floating-point operations.
 */
export function multiplyBpsHalfUp(
  amountPaise: number,
  rateBps: number,
): number {
  assertSafeNonNegativeInt(amountPaise, 'amountPaise');
  assertSafeNonNegativeInt(rateBps, 'rateBps');
  if (amountPaise === 0 || rateBps === 0) {
    return 0;
  }
  const numerator = BigInt(amountPaise) * BigInt(rateBps) + 5000n;
  const result = numerator / 10000n;
  return Number(result);
}

export function calculateLineSubtotal(
  quantity: number,
  ratePaise: number,
): number {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new BadRequestException('quantity must be a positive integer');
  }
  assertSafeNonNegativeInt(ratePaise, 'rate');
  const subtotal = BigInt(quantity) * BigInt(ratePaise);
  if (subtotal > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new BadRequestException('Line subtotal exceeds safe integer limit');
  }
  return Number(subtotal);
}

export function calculateLineDiscount(
  lineSubtotal: number,
  discountPaise: number,
): number {
  assertSafeNonNegativeInt(lineSubtotal, 'lineSubtotal');
  assertSafeNonNegativeInt(discountPaise, 'discount');
  if (discountPaise > lineSubtotal) {
    throw new BadRequestException('Line discount cannot exceed line subtotal');
  }
  return discountPaise;
}

export function calculateTaxableValue(
  lineSubtotal: number,
  discountPaise: number,
  gstTreatment: GstTreatment,
): number {
  const net = lineSubtotal - calculateLineDiscount(lineSubtotal, discountPaise);
  return gstTreatment === GstTreatment.TAXABLE ? net : 0;
}

export function calculateLineTax(
  taxableValue: number,
  gstRateBps: number,
  gstTreatment: GstTreatment,
): number {
  if (gstTreatment === GstTreatment.PASS_THROUGH) {
    return 0;
  }
  return multiplyBpsHalfUp(taxableValue, gstRateBps);
}

export function determineInterState(
  businessStateCode?: string | null,
  placeOfSupply?: string | null,
): boolean {
  if (!businessStateCode || !placeOfSupply) {
    return false;
  }
  return businessStateCode.trim() !== placeOfSupply.trim();
}

export function splitGstComponents(
  totalTaxPaise: number,
  isInterState: boolean,
): { cgst: number; sgst: number; igst: number } {
  assertSafeNonNegativeInt(totalTaxPaise, 'totalTaxPaise');
  if (isInterState) {
    return { cgst: 0, sgst: 0, igst: totalTaxPaise };
  }
  const cgst = Math.floor(totalTaxPaise / 2);
  const sgst = totalTaxPaise - cgst;
  return { cgst, sgst, igst: 0 };
}

export function calculateTcs(
  baseAmountPaise: number,
  tcsRateBps: number,
): number {
  return multiplyBpsHalfUp(baseAmountPaise, tcsRateBps);
}

export function calculateRoundOff(
  preRoundTotalPaise: number,
  roundOffEnabled: boolean,
): { roundOff: number; finalTotal: number } {
  assertSafeNonNegativeInt(preRoundTotalPaise, 'preRoundTotalPaise');
  if (!roundOffEnabled) {
    return { roundOff: 0, finalTotal: preRoundTotalPaise };
  }
  const remainder = preRoundTotalPaise % 100;
  if (remainder === 0) {
    return { roundOff: 0, finalTotal: preRoundTotalPaise };
  }
  const roundOff = remainder >= 50 ? 100 - remainder : -remainder;
  return {
    roundOff,
    finalTotal: preRoundTotalPaise + roundOff,
  };
}

export function calculateInvoiceTotals(
  input: InvoiceCalculationInput,
): InvoiceCalculationResult {
  if (!input.lines || input.lines.length === 0) {
    throw new BadRequestException('Invoice must contain at least one line');
  }

  let subtotal = 0;
  let passThroughTotal = 0;
  let discountTotal = 0;
  let totalTaxAmount = 0;

  const calculatedLines: CalculatedInvoiceLine[] = input.lines.map((line) => {
    const lineSubtotal = calculateLineSubtotal(line.quantity, line.rate);
    const discount = calculateLineDiscount(lineSubtotal, line.discount);
    if (line.gstTreatment === GstTreatment.PASS_THROUGH && discount > 0) {
      throw new BadRequestException(
        'Discounts cannot be applied to pass-through government charges',
      );
    }
    const netAmount = lineSubtotal - discount;

    const taxableValue = calculateTaxableValue(
      lineSubtotal,
      discount,
      line.gstTreatment,
    );
    const passThroughValue =
      line.gstTreatment === GstTreatment.PASS_THROUGH ? netAmount : 0;

    const effectiveGstRate =
      line.gstTreatment === GstTreatment.PASS_THROUGH ? 0 : line.gstRate;
    const taxAmount = calculateLineTax(
      taxableValue,
      effectiveGstRate,
      line.gstTreatment,
    );

    if (line.gstTreatment === GstTreatment.TAXABLE) {
      subtotal += lineSubtotal;
    } else {
      passThroughTotal += passThroughValue;
    }

    discountTotal += discount;
    totalTaxAmount += taxAmount;

    return {
      ...line,
      gstRate: effectiveGstRate,
      lineSubtotal,
      taxableValue,
      passThroughValue,
      taxAmount,
    };
  });

  const taxableNetTotal =
    subtotal - discountTotal + passThroughTotal - passThroughTotal;
  const isInterState = determineInterState(
    input.businessStateCode,
    input.placeOfSupply,
  );
  const { cgst, sgst, igst } = splitGstComponents(totalTaxAmount, isInterState);

  const tcsRateBps = input.tcsRateBps ?? 0;
  const tcsBaseMode = input.tcsBaseMode ?? 'TAXABLE_PLUS_PASS_THROUGH';
  let tcsBase = 0;
  if (tcsBaseMode === 'TAXABLE_ONLY') {
    tcsBase = calculatedLines.reduce((sum, l) => sum + l.taxableValue, 0);
  } else if (tcsBaseMode === 'GROSS_TOTAL') {
    tcsBase = calculatedLines.reduce(
      (sum, l) => sum + l.taxableValue + l.passThroughValue + l.taxAmount,
      0,
    );
  } else {
    tcsBase = calculatedLines.reduce(
      (sum, l) => sum + l.taxableValue + l.passThroughValue,
      0,
    );
  }

  const tcs = calculateTcs(tcsBase, tcsRateBps);
  const netTaxableSum = calculatedLines.reduce(
    (sum, l) => sum + l.taxableValue,
    0,
  );
  // Keep subtotal as sum of taxable line subtotals (before taxable discounts)
  // while passThroughTotal is net pass-through charges.
  void taxableNetTotal;
  const preRoundTotal =
    netTaxableSum + passThroughTotal + cgst + sgst + igst + tcs;
  const { roundOff, finalTotal } = calculateRoundOff(
    preRoundTotal,
    input.roundOffEnabled,
  );

  return {
    lines: calculatedLines,
    isInterState,
    subtotal,
    passThroughTotal,
    discountTotal,
    cgst,
    sgst,
    igst,
    tcs,
    roundOff,
    total: finalTotal,
  };
}
