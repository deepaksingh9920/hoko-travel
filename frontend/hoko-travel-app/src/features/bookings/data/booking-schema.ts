import { z } from 'zod'
import { parseRupeesToPaise } from '@/lib/format'

function amountIssue(v: string, ctx: z.RefinementCtx, path: Array<string | number>, label: string) {
  if (!v.trim()) return
  const paise = parseRupeesToPaise(v)
  if (Number.isNaN(paise) || paise < 0) {
    ctx.addIssue({ code: 'custom', path, message: `Enter a valid ${label}, e.g. 145000` })
  }
}

export const bookingSchema = z
  .object({
    clientId: z.string().min(1, 'Select a client'),
    title: z.string().trim().min(1, 'Enter a title'),
    destination: z.string(),
    travelStart: z.string().min(1, 'Select a travel start date'),
    travelEnd: z.string(),
    notes: z.string(),
    amountCharged: z.string(),
    advanceReceived: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.travelStart && v.travelEnd && new Date(v.travelEnd) < new Date(v.travelStart)) {
      ctx.addIssue({ code: 'custom', path: ['travelEnd'], message: 'End must be after start' })
    }
    amountIssue(v.amountCharged, ctx, ['amountCharged'], 'amount charged')
    amountIssue(v.advanceReceived, ctx, ['advanceReceived'], 'advance received')
  })

export type BookingValues = z.infer<typeof bookingSchema>
