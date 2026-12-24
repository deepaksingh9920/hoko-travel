import { z } from 'zod'
import { parseRupeesToPaise, todayIstKey } from '@/lib/format'

export const GST_SLABS = [
  { bps: 0, label: '0%' },
  { bps: 500, label: '5%' },
  { bps: 1200, label: '12%' },
  { bps: 1800, label: '18%' },
  { bps: 2800, label: '28%' },
] as const

const moneyString = (message: string) =>
  z.string().refine((v) => !Number.isNaN(parseRupeesToPaise(v)), message)

export const lineSchema = z.object({
  serviceId: z.string(),
  description: z.string().trim().min(1, 'Enter a description'),
  hsnSac: z.string(),
  quantity: z.coerce.number().int('Quantity must be a whole number').min(1, 'Quantity must be at least 1'),
  rateRupees: moneyString('Enter a valid rate'),
  discountRupees: moneyString('Enter a valid discount'),
  gstTreatment: z.enum(['TAXABLE', 'PASS_THROUGH']),
  gstRate: z.coerce.number().int(),
})

export const scheduleSchema = z.object({
  label: z.string().trim().min(1, 'Label is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  amountRupees: z
    .string()
    .refine((v) => {
      const paise = parseRupeesToPaise(v)
      return !Number.isNaN(paise) && paise > 0
    }, 'Enter an amount'),
})

export const invoiceFormSchema = z.object({
  docType: z.enum(['PROFORMA', 'TAX_INVOICE']),
  invoiceDate: z.string().min(1, 'Select a date'),
  dueDate: z.string(),
  placeOfSupply: z.string(),
  notes: z.string(),
  tcsPercent: z
    .string()
    .refine((v) => {
      if (v.trim() === '') return true
      const n = Number(v)
      return !Number.isNaN(n) && n >= 0
    }, 'Enter a valid TCS %'),
  tcsBaseMode: z.enum(['TAXABLE_PLUS_PASS_THROUGH', 'TAXABLE_ONLY', 'GROSS_TOTAL']),
  lines: z.array(lineSchema).min(1, 'Add at least one line'),
  schedules: z.array(scheduleSchema).default([]),
})
.superRefine((v, ctx) => {
  // Money documents are never backdated: a proforma/invoice starts today at the earliest.
  if (v.invoiceDate && v.invoiceDate < todayIstKey()) {
    ctx.addIssue({ code: 'custom', path: ['invoiceDate'], message: 'Invoice date cannot be backdated' })
  }
  if (v.dueDate && v.invoiceDate && v.dueDate < v.invoiceDate) {
    ctx.addIssue({ code: 'custom', path: ['dueDate'], message: 'Due date cannot be before the invoice date' })
  }
})

export type InvoiceFormValues = z.infer<typeof invoiceFormSchema>
export type InvoiceFormInput = z.input<typeof invoiceFormSchema>
export type InvoiceLineValues = z.infer<typeof lineSchema>
