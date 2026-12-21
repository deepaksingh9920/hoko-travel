import type { InvoiceDocType } from './invoice'

export type PaymentMode = 'CASH' | 'UPI' | 'BANK' | 'CHEQUE' | 'CARD' | 'OTHER';
export type DerivedPaymentStatus =
  | 'PAID'
  | 'PARTIAL'
  | 'OVERDUE_PARTIAL'
  | 'OVERDUE'
  | 'UNPAID';

export interface Payment {
  id: string;
  businessId?: string;
  invoiceId: string;
  paymentDate: string;
  amount: number;
  mode: PaymentMode;
  currency: string;
  reference: string | null;
  note: string | null;
  receiptNumber: string;
  voidedAt: string | null;
  createdAt?: string;
  invoice?: {
    id: string;
    number: string;
    docType?: InvoiceDocType;
    total?: number;
    client?: { id: string; name: string; phone?: string | null };
  };
}

export interface ReceiptDetail {
  receiptNumber: string;
  paymentDate: string;
  amount: number;
  currency: string;
  mode: PaymentMode;
  reference: string | null;
  note: string | null;
  voidedAt: string | null;
  business: {
    id: string;
    name: string;
    gstin: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
    logo?: string | null;
    upiId: string | null;
  };
  invoice: {
    id: string;
    number: string;
    docType: InvoiceDocType;
    invoiceDate: string;
    total: number;
    currency: string;
    client: {
      id: string;
      name: string;
      phone: string | null;
      email: string | null;
      address: string | null;
      gstin: string | null;
    };
    booking: {
      id: string;
      title: string;
      destination: string | null;
    };
  };
}
