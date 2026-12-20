import type { DerivedPaymentStatus, Payment } from './payment'

export type InvoiceDocType = 'PROFORMA' | 'TAX_INVOICE';
export type GstTreatment = 'TAXABLE' | 'PASS_THROUGH';

export interface InvoiceLine {
  id: string;
  serviceId: string | null;
  position: number;
  description: string;
  hsnSac: string | null;
  quantity: number;
  rate: number;
  discount: number;
  gstTreatment: GstTreatment;
  gstRate: number;
  taxableValue: number;
  taxAmount: number;
}

export interface PaymentScheduleRow {
  id: string;
  invoiceId: string;
  label: string;
  dueDate: string;
  amount: number;
}

export interface Invoice {
  id: string;
  bookingId: string;
  clientId: string;
  docType: InvoiceDocType;
  number: string;
  proformaNumber: string | null;
  convertedAt: string | null;
  cancelledAt: string | null;
  invoiceDate: string;
  dueDate: string;
  placeOfSupply: string | null;
  currency: string;
  subtotal: number;
  passThroughTotal: number;
  discountTotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  tcs: number;
  roundOff: number;
  total: number;
  notes: string | null;
  paidAmount: number;
  outstandingAmount: number;
  paymentStatus: DerivedPaymentStatus | null;
  nextDueDate: string | null;
  client?: {
    id: string;
    name: string;
    phone?: string | null;
    email?: string | null;
    gstin?: string | null;
    stateCode?: string | null;
    address?: string | null;
  };
  booking?: {
    id: string;
    title: string;
    destination?: string | null;
    travelStart?: string | null;
    travelEnd?: string | null;
  };
  lines?: InvoiceLine[];
  paymentSchedules?: PaymentScheduleRow[];
  payments?: Payment[];
}
