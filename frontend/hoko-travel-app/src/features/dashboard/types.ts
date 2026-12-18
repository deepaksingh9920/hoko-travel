import type { Booking } from '@/features/bookings/types'
import type { DerivedPaymentStatus, InvoiceDocType, Payment } from '@/features/billing/types'

export interface DashboardSummary {
  currency: string;
  totalOutstandingAmount: number;
  amountReceivedThisMonth: number;
  overdueInvoicesCount: number;
  overdueInvoices: Array<{
    id: string;
    number: string;
    docType: InvoiceDocType;
    client: { id: string; name: string; phone: string | null };
    booking: { id: string; title: string; travelStart: string | null };
    total: number;
    paidAmount: number;
    outstandingAmount: number;
    paymentStatus: DerivedPaymentStatus;
    nextDueDate: string | null;
  }>;
  upcomingDepartures: Array<{
    id: string;
    title: string;
    destination: string | null;
    travelStart: string | null;
    travelEnd?: string | null;
    client: { id: string; name: string; phone: string | null };
    travellerCount: number;
    totalInvoiced: number;
    totalPaid: number;
    balanceDue: number;
  }>;
  upcomingDeparturesWithBalanceDue: Array<{
    id: string;
    title: string;
    destination: string | null;
    travelStart: string | null;
    client: { id: string; name: string; phone: string | null };
    balanceDue: number;
  }>;
  recentPayments: Payment[];
  recentBookings: Booking[];
  openInvoicesCount: number;
  receiptsThisMonthCount: number;
  receivedTodayPaise: number;
  receiptsTodayCount: number;
  bookingsThisWeekCount: number;
  departingThisWeekCount: number;
  futureThisWeekCount: number;
  receivedSeries14: ReceivedSeriesDay[];
  agingBuckets: AgingBucketSummary[];
}

export interface ReceivedSeriesDay {
  date: string; // yyyy-mm-dd in the business timezone
  amountPaise: number;
}

export type AgingBucketLabel = 'CURRENT' | '1–30D OVERDUE' | '31–60 DAYS' | '60+ DAYS';

export interface AgingBucketSummary {
  label: AgingBucketLabel;
  amountPaise: number;
  count: number;
}
