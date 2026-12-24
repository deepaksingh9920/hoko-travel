import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Controller, useForm } from 'react-hook-form'
import { DateInput } from '@/components/shared/DateInput'
import { FormSelect } from '@/components/shared/FormSelect'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { formatPaiseWhole, parseRupeesToPaise } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import type { Payment, PaymentMode } from '@/features/billing/types/payment'
import { Field, FormError } from '@/pages/fields'

const MODES: Array<{ value: PaymentMode; label: string }> = [
  { value: 'UPI', label: 'UPI' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK', label: 'Bank transfer' },
  { value: 'CARD', label: 'Card' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'OTHER', label: 'Other' },
]

function todayIstKey(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

interface RecordPaymentFormProps {
  invoice?: { id: string; outstandingAmount: number } | null
  bookingId?: string
  onRecorded?: (payment: Payment) => void
  onCancel?: () => void
  layout?: 'inline' | 'popup'
}

export function RecordPaymentForm({ invoice, bookingId, onRecorded, onCancel, layout = 'inline' }: RecordPaymentFormProps) {
  const disabled = !invoice
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  const schema = z
    .object({
      amountRupees: z.string().refine((v) => {
        const paise = parseRupeesToPaise(v)
        return !Number.isNaN(paise) && paise > 0
      }, 'Enter an amount'),
      mode: z.enum(['UPI', 'CASH', 'BANK', 'CARD', 'CHEQUE', 'OTHER']),
      paymentDate: z.string(),
      reference: z.string(),
      note: z.string(),
    })
    .superRefine((v, ctx) => {
      const amount = parseRupeesToPaise(v.amountRupees)
      if (invoice && !Number.isNaN(amount) && amount > invoice.outstandingAmount) {
        ctx.addIssue({
          code: 'custom',
          path: ['amountRupees'],
          message: `Amount exceeds outstanding ${formatPaiseWhole(invoice.outstandingAmount)}`,
        })
      }
    })
  type Values = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { amountRupees: '', mode: 'UPI', paymentDate: todayIstKey(), reference: '', note: '' },
  })

  const onSubmit = async (v: Values) => {
    if (!invoice) return
    setError(null)
    try {
      const res = await api.recordPayment(invoice.id, {
        amount: parseRupeesToPaise(v.amountRupees),
        mode: v.mode,
        ...(v.paymentDate ? { paymentDate: v.paymentDate } : {}),
        ...(v.reference.trim() ? { reference: v.reference.trim() } : {}),
        ...(v.note.trim() ? { note: v.note.trim() } : {}),
      })
      // invoices.all also refreshes the register list and its status counts.
      await queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all })
      await queryClient.invalidateQueries({ queryKey: queryKeys.receipts.all })
      if (bookingId) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.bookings.detail(bookingId) })
      }
      toast.success(`Payment recorded — ${res.payment.receiptNumber}`)
      reset({ amountRupees: '', mode: v.mode, paymentDate: v.paymentDate, reference: '', note: '' })
      onRecorded?.(res.payment)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not record the payment.')
    }
  }

  const fields = (
    <div className={layout === 'popup' ? 'grid gap-4' : 'grid gap-3'}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (₹) *" htmlFor="pay-amount" error={errors.amountRupees?.message}>
          <Input id="pay-amount" inputMode="decimal" placeholder="0.00" disabled={disabled} className="h-11 w-full font-mono" {...register('amountRupees')} />
        </Field>
        <Field label="Mode" htmlFor="pay-mode">
          <FormSelect name="mode" control={control} id="pay-mode" options={MODES} disabled={disabled} />
        </Field>
        <Field label="Payment date" htmlFor="pay-date">
          <Controller name="paymentDate" control={control} render={({ field }) => <DateInput id="pay-date" value={field.value ?? ''} onChange={field.onChange} className="h-11 font-mono" disabled={disabled} />} />
        </Field>
        <Field label="Reference" htmlFor="pay-ref">
          <Input id="pay-ref" className="h-11 w-full font-mono" disabled={disabled} {...register('reference')} />
        </Field>
      </div>
      <Field label="Note" htmlFor="pay-note">
        <Input id="pay-note" className="h-11 w-full" disabled={disabled} {...register('note')} />
      </Field>
      <FormError message={error} />
    </div>
  )

  if (layout === 'popup') {
    return (
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
        {fields}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div>{onCancel && <Button type="button" variant="outline" size="lg" className="h-11 rounded-xl border-destructive/30 px-4 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onCancel}>Cancel</Button>}</div>
          <Button type="submit" size="lg" disabled={isSubmitting || disabled} className="h-11 rounded-xl px-6">Save payment</Button>
        </div>
      </form>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-3">
      {fields}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="lg" disabled={isSubmitting || disabled} className="h-11 rounded-xl">Save payment</Button>
        {onCancel && <Button type="button" variant="outline" className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  )
}
