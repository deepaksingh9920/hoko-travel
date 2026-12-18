import type { Booking } from '@/features/bookings/types'

export interface Client {
  id: string;
  businessId: string;
  name: string;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  stateCode: string | null;
  address: string | null;
  createdAt: string;
  updatedAt?: string;
  bookings?: Booking[];
}
