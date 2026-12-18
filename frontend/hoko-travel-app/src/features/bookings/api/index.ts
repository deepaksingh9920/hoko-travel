import { bookingsApi } from './bookings'
import { servicesApi } from './services'
import { travellersApi } from './travellers'

export const bookingsDomainApi = {
  ...bookingsApi,
  ...travellersApi,
  ...servicesApi,
}
