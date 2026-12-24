export const BUSINESS = {
  id: 'b1', name: 'Mehta Holidays Pvt Ltd', address: 'Bandra West, Mumbai',
  gstin: '27AABCU9603R1ZM', stateCode: '27', currency: 'INR', phone: null, email: null,
  logo: null, upiId: null, bankName: null, bankAccountNo: null, bankIfsc: null,
  invoicePrefix: 'INV', proformaPrefix: 'PI', receiptPrefix: 'RCP',
  terms: 'Payment due as per schedule.', defaultDueDays: 7, roundOff: true,
  country: 'IN', locale: 'en-IN', timezone: 'Asia/Kolkata',
}

export const PAID = {
  id: 'inv1', bookingId: 'bk-mv', clientId: 'c5', docType: 'TAX_INVOICE', number: 'INV/2026/0042',
  proformaNumber: null, convertedAt: null, cancelledAt: null,
  invoiceDate: '2026-12-10', dueDate: '2026-12-24', placeOfSupply: '27', currency: 'INR',
  subtotal: 12563500, passThroughTotal: 640000, discountTotal: 0,
  cgst: 1130715, sgst: 1130715, igst: 0, tcs: 0, roundOff: 0, total: 15464930,
  notes: null, paidAmount: 15464930, outstandingAmount: 0, paymentStatus: 'PAID', nextDueDate: null,
  client: { id: 'c5', name: 'Rohan Mehta', phone: null, gstin: null },
  booking: { id: 'bk-mv', title: 'Dubai Family Holiday', destination: 'Dubai' },
  lines: [
    { id: 'l1', serviceId: null, position: 1, description: 'Tour / travel service fee', hsnSac: '998552', quantity: 1, rate: 12563500, discount: 0, gstTreatment: 'TAXABLE', gstRate: 1800, taxableValue: 12563500, taxAmount: 2261430 },
    { id: 'l2', serviceId: null, position: 2, description: 'Visa charges (pass-through)', hsnSac: null, quantity: 1, rate: 640000, discount: 0, gstTreatment: 'PASS_THROUGH', gstRate: 0, taxableValue: 0, taxAmount: 0 },
  ],
  payments: [
    { id: 'pay1', invoiceId: 'inv1', paymentDate: '2026-12-10', amount: 15464930, mode: 'UPI', currency: 'INR', reference: 'UTR1', note: null, receiptNumber: 'RCP/2026/0007', voidedAt: null },
  ],
  paymentSchedules: [
    { id: 'sch1', invoiceId: 'inv1', label: 'Advance', dueDate: '2026-12-01', amount: 5000000 },
  ],
}

export const PROFORMA = {
  ...PAID,
  id: 'inv2', docType: 'PROFORMA', number: 'PI/2026/0021',
  client: { id: 'c6', name: 'Sana Sheikh', phone: null, gstin: null },
  paidAmount: 6200000, outstandingAmount: 6780000, paymentStatus: 'PARTIAL',
  payments: [
    { id: 'pay2', invoiceId: 'inv2', paymentDate: '2026-12-09', amount: 6200000, mode: 'BANK', currency: 'INR', reference: null, note: null, receiptNumber: 'RCP/2026/0005', voidedAt: null },
  ],
}

export const CANCELLED = {
  ...PAID,
  id: 'inv3', number: 'INV/2026/0031', cancelledAt: '2026-12-13T00:00:00+05:30',
  paidAmount: 0, outstandingAmount: 15464930, paymentStatus: null, payments: [],
}

export const PARTIAL = {
  ...PAID,
  paidAmount: 6200000, outstandingAmount: 9264930, paymentStatus: 'PARTIAL',
  payments: [{ ...PAID.payments[0], amount: 6200000 }],
}

export const UNPAID = {
  ...PAID, paidAmount: 0, outstandingAmount: PAID.total, paymentStatus: 'UNPAID', payments: [],
}
