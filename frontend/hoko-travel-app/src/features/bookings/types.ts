import type { Invoice } from '@/features/billing/types'

export type PaxType =
  | 'ADULT'
  | 'CHILD_WITH_BED'
  | 'CHILD_WITHOUT_BED'
  | 'INFANT';

export type ServiceType = 'FLIGHT' | 'VISA' | 'PASSPORT' | 'HOTEL' | 'PACKAGE';
export type ServiceScope = 'DOMESTIC' | 'INTERNATIONAL';

export type { Client } from '@/features/clients/types';

export interface Traveller {
  id: string;
  businessId?: string;
  bookingId: string;
  name: string;
  paxType: PaxType;
  dateOfBirth: string | null;
  passportNo: string | null;
  passportExpiry: string | null;
  createdAt?: string;
}

export interface BookingServiceItem {
  id: string;
  bookingId: string;
  serviceType: ServiceType;
  scope: ServiceScope;
  description: string;
  details: Record<string, unknown>;
  position: number;
  createdAt?: string;
}

export interface Booking {
  id: string;
  businessId?: string;
  clientId: string;
  title: string;
  destination: string | null;
  travelStart: string | null;
  travelEnd: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt?: string;
  client?: {
    id: string;
    name: string;
    phone?: string | null;
    email?: string | null;
    gstin?: string | null;
    stateCode?: string | null;
    address?: string | null;
  };
  travellers?: Traveller[];
  services?: BookingServiceItem[];
  invoices?: Invoice[];
  _count?: {
    travellers: number;
    services: number;
    invoices: number;
  };
  /** Additive backend aggregates (bookings list/detail); absent elsewhere. */
  totalInvoicedPaise?: number;
  totalPaidPaise?: number;
  balanceDuePaise?: number;
  /** Amount charged to the customer for this booking (package cost), in paise. */
  amountChargedPaise?: number;
  /** Advance collected at booking time, in paise (recorded against the booking). */
  advanceReceivedPaise?: number;
}
