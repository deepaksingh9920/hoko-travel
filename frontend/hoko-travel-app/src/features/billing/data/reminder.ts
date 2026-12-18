import { formatPaiseWhole } from '@/lib/format'
import { formatDateIN } from '@/lib/format'
import type { BusinessDetails } from '@/lib/types/business'
import type { Invoice } from '@/features/billing/types/invoice'

export function buildReminderMessage(invoice: Invoice, business: BusinessDetails): string {
  const client = invoice.client?.name ?? 'there'
  const balance = formatPaiseWhole(invoice.outstandingAmount)
  const trip = invoice.booking?.title ?? 'your booking'
  const due = formatDateIN(invoice.nextDueDate ?? invoice.dueDate)
  const upi = business.upiId ? ` Pay by UPI: ${business.upiId}.` : ''
  return `Hi ${client}, a gentle reminder: balance of ${balance} for ${trip} is due on ${due}.${upi}`
}

export function openWhatsAppReminder(invoice: Invoice, business: BusinessDetails): void {
  const text = encodeURIComponent(buildReminderMessage(invoice, business))
  const phone = (invoice.client?.phone ?? '').replace(/\D/g, '')
  const url = phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`
  window.open(url, '_blank', 'noopener,noreferrer')
}
