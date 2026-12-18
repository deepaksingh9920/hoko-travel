import { BadRequestException } from '@nestjs/common';
import { GstTreatment } from '@prisma/client';
import { getIndianFinancialYear } from './document-numbering.service';
import { calculateInvoiceTotals } from './invoice-calculator';

describe('Invoice GST Calculator & Indian FY', () => {
  it('calculates intra-state CGST + SGST with pass-through charges and round-off in integer paise', () => {
    const result = calculateInvoiceTotals({
      businessStateCode: '27',
      placeOfSupply: '27',
      roundOffEnabled: true,
      lines: [
        {
          position: 1,
          description: 'Visa Assistance Service Fee',
          hsnSac: '998559',
          quantity: 2,
          rate: 250000, // INR 2,500.00 each -> 5,000.00
          discount: 50000, // INR 500.00 -> taxable 4,500.00
          gstTreatment: GstTreatment.TAXABLE,
          gstRate: 1800, // 18% -> tax 810.00 (81,000 paise)
        },
        {
          position: 2,
          description: 'Embassy Visa Fee (Pass-through)',
          quantity: 2,
          rate: 650000, // INR 6,500.00 each -> 13,000.00
          discount: 0,
          gstTreatment: GstTreatment.PASS_THROUGH,
          gstRate: 1800, // must be ignored for pass-through
        },
      ],
    });

    expect(result.isInterState).toBe(false);
    expect(result.subtotal).toBe(500000);
    expect(result.discountTotal).toBe(50000);
    expect(result.passThroughTotal).toBe(1300000);
    expect(result.cgst).toBe(40500);
    expect(result.sgst).toBe(40500);
    expect(result.igst).toBe(0);
    expect(result.tcs).toBe(0);
    expect(result.roundOff).toBe(0);
    expect(result.total).toBe(1831000);
  });

  it('calculates inter-state IGST, configurable TCS, and nearest-rupee round-off', () => {
    const result = calculateInvoiceTotals({
      businessStateCode: '27',
      placeOfSupply: '07',
      roundOffEnabled: true,
      tcsRateBps: 500, // 5%
      tcsBaseMode: 'TAXABLE_ONLY',
      lines: [
        {
          position: 1,
          description: 'International Holiday Package',
          hsnSac: '998552',
          quantity: 1,
          rate: 100010, // INR 1,000.10
          discount: 0,
          gstTreatment: GstTreatment.TAXABLE,
          gstRate: 500, // 5% -> 5000.5 -> 5001 paise
        },
      ],
    });

    expect(result.isInterState).toBe(true);
    expect(result.cgst).toBe(0);
    expect(result.sgst).toBe(0);
    expect(result.igst).toBe(5001);
    expect(result.tcs).toBe(5001);
    // pre-round: 100010 + 5001 + 5001 = 110012 -> -12 roundOff -> 110000
    expect(result.roundOff).toBe(-12);
    expect(result.total).toBe(110000);
  });

  it('rejects discounts on pass-through charges', () => {
    expect(() =>
      calculateInvoiceTotals({
        businessStateCode: '27',
        placeOfSupply: '27',
        roundOffEnabled: true,
        lines: [
          {
            position: 1,
            description: 'Passport Govt Fee',
            quantity: 1,
            rate: 150000,
            discount: 1000,
            gstTreatment: GstTreatment.PASS_THROUGH,
            gstRate: 0,
          },
        ],
      }),
    ).toThrow(BadRequestException);
  });

  it('computes Indian financial year starting in April', () => {
    expect(getIndianFinancialYear(new Date('2026-03-31T10:00:00+05:30'))).toBe(
      '2025-26',
    );
    expect(getIndianFinancialYear(new Date('2026-04-01T00:05:00+05:30'))).toBe(
      '2026-27',
    );
    expect(getIndianFinancialYear(new Date('2027-01-15T12:00:00+05:30'))).toBe(
      '2026-27',
    );
  });
});
