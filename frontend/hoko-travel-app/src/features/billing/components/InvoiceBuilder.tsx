import { useEffect, useState } from 'react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { FormSelect } from '@/components/shared/FormSelect'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { invoiceFormSchema, type InvoiceFormInput, type InvoiceFormValues } from '@/features/billing/data/builder-schema'
import { buildInvoicePayload } from '@/features/billing/data/build-payload'
import { linesFromServices, mergePulledLines } from '@/features/billing/data/booking-lines'
import { scheduleTotalMessage } from '@/features/billing/data/schedule-total'
import { INDIAN_STATES, todayIstKey } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import type { Invoice } from '@/features/billing/types/invoice'
import { cn } from '@/lib/utils'
import { Field, FormError } from '@/pages/fields'
import { DateInput } from '@/components/shared/DateInput'
import { BookingPicker } from './BookingPicker'
import { InvoiceBuilderStep2 } from './InvoiceBuilderStep2'

const STEPS = ['Booking & details', 'Lines & totals'] as const

interface InvoiceBuilderProps {
  initialBookingId?: string
  onCreated?: (invoice: Invoice) => void
  onCancel?: () => void
}

export function InvoiceBuilder({ initialBookingId, onCreated, onCancel }: InvoiceBuilderProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [bookingId, setBookingId] = useState(initialBookingId ?? '')
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState(0)

  const businessQuery = useQuery({
    queryKey: queryKeys.businesses.current, queryFn: ({ signal }) => api.getCurrentBusiness({ signal }),
  })
  const bookingQuery = useQuery({
    queryKey: queryKeys.bookings.detail(bookingId),
    queryFn: ({ signal }) => api.getBooking(bookingId, { signal }),
    enabled: !!bookingId,
  })
  const taxRulesQuery = useQuery({
    queryKey: queryKeys.taxRules(),
    queryFn: ({ signal }) => api.getTaxRules(undefined, { signal }),
  })

  const form = useForm<InvoiceFormInput, unknown, InvoiceFormValues>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      docType: 'PROFORMA',
      invoiceDate: todayIstKey(),
      dueDate: '',
      placeOfSupply: '',
      notes: '',
      tcsPercent: '',
      tcsBaseMode: 'TAXABLE_PLUS_PASS_THROUGH',
      lines: [{ serviceId: '', description: '', hsnSac: '', quantity: 1, rateRupees: '', discountRupees: '', gstTreatment: 'TAXABLE', gstRate: 1800 }],
      schedules: [],
    },
  })
  const { register, handleSubmit, control, setValue, getValues, trigger, formState: { errors, isSubmitting } } = form
  const linesField = useFieldArray({ control, name: 'lines' })
  const schedulesField = useFieldArray({ control, name: 'schedules' })
  const watched = useWatch({ control })

  useEffect(() => {
    const stateCode = businessQuery.data?.stateCode
    if (stateCode && !getValues('placeOfSupply')) setValue('placeOfSupply', stateCode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessQuery.data?.stateCode])


  const onSubmit = async (v: InvoiceFormValues) => {
    if (step === 0) return
    setError(null)
    if (!bookingId) {
      setError('Select a booking first.')
      setStep(0)
      return
    }
    const scheduleMessage = scheduleTotalMessage(v, {
      businessStateCode: businessQuery.data?.stateCode,
      roundOffEnabled: businessQuery.data?.roundOff ?? true,
    })
    if (scheduleMessage) {
      setError(scheduleMessage)
      return
    }
    try {
      const created = await api.createInvoice(bookingId, buildInvoicePayload(v))
      await queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all })
      await queryClient.invalidateQueries({ queryKey: queryKeys.bookings.detail(bookingId) })
      toast.success(`${v.docType === 'PROFORMA' ? 'Proforma' : 'Tax invoice'} ${created.number} created`)
      navigate(`/invoices/${created.id}`)
      onCreated?.(created)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the invoice.')
    }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate role="region" aria-label="Invoice builder" className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 border-b border-border px-6 py-4">
        <ol aria-label="Invoice steps" className="flex items-center gap-3">
          {STEPS.map((label, i) => {
            const state = step === i ? 'current' : step > i ? 'done' : 'next'
            return (
              <li key={label} aria-current={step === i ? 'step' : undefined} className="flex min-w-0 items-center gap-3">
                <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-xl text-xs font-semibold', state === 'current' && 'bg-primary text-primary-foreground', state === 'done' && 'bg-primary/10 text-primary', state === 'next' && 'bg-muted text-muted-foreground')}>
                  {state === 'done' ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
                </span>
                <span className={cn('truncate text-sm', state === 'current' ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{label}</span>
                {i === 0 && <span aria-hidden="true" className="mx-1 hidden h-px w-8 shrink-0 bg-border sm:block" />}
              </li>
            )
          })}
        </ol>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 max-[640px]:px-4">
        <div className="grid gap-5">
          {step === 0 && (
            <>
              <BookingPicker value={bookingId} onChange={setBookingId} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Document type" htmlFor="inv-doctype">
                  <FormSelect name="docType" control={control} id="inv-doctype" options={[{ value: 'PROFORMA', label: 'Proforma' }, { value: 'TAX_INVOICE', label: 'Tax invoice' }]} />
                </Field>
                <Field label="Place of supply" htmlFor="inv-pos">
                  <FormSelect name="placeOfSupply" control={control} id="inv-pos" emptyLabel="Select state…" options={INDIAN_STATES.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` }))} />
                </Field>
                <Field label="Invoice date" htmlFor="inv-date" error={errors.invoiceDate?.message}>
                  <Controller name="invoiceDate" control={control} render={({ field }) => <DateInput id="inv-date" value={field.value ?? ''} onChange={field.onChange} className="h-11 font-mono" />} />
                </Field>
                <Field label="Due date" htmlFor="inv-due">
                  <Controller name="dueDate" control={control} render={({ field }) => <DateInput id="inv-due" value={field.value ?? ''} onChange={field.onChange} className="h-11 font-mono" />} />
                </Field>
              </div>
            </>
          )}

          {step === 1 && (
            <InvoiceBuilderStep2
              register={register}
              control={control}
              errors={errors}
              fields={linesField.fields}
              append={linesField.append}
              remove={linesField.remove}
              schedules={{ fields: schedulesField.fields, register, errors: errors.schedules, append: schedulesField.append, remove: schedulesField.remove }}
              watched={watched as Partial<import('@/features/billing/data/builder-schema').InvoiceFormValues>}
              businessStateCode={businessQuery.data?.stateCode}
              roundOffEnabled={businessQuery.data?.roundOff ?? true}
              canPull={(bookingQuery.data?.services?.length ?? 0) > 0}
              onPullLines={() =>
                linesField.replace(
                  mergePulledLines(
                    getValues('lines'),
                    linesFromServices(bookingQuery.data?.services ?? [], taxRulesQuery.data?.servicePresets),
                  ),
                )
              }
            />
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-border bg-card/80 px-6 py-4 backdrop-blur-sm">
        <FormError message={error} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          {step === 0 ? (
            <>
              <div>{onCancel && <Button type="button" variant="outline" size="lg" className="h-11 rounded-xl border-destructive/30 px-4 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onCancel}>Cancel</Button>}</div>
              <Button type="button" size="lg" className="h-11 rounded-xl px-6" onClick={async (e) => {
                e.preventDefault()
                if (!bookingId) { setError('Select a booking first.'); return }
                const ok = await trigger(['invoiceDate', 'dueDate', 'placeOfSupply', 'docType'])
                if (ok) { setError(null); setStep(1) }
              }}>Continue</Button>
            </>
          ) : (
            <>
              <Button type="button" variant="ghost" size="lg" className="h-11 rounded-xl px-4 text-muted-foreground hover:text-foreground" onClick={() => setStep(0)}>Back</Button>
              <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 rounded-xl px-6">
                {isSubmitting ? 'Saving…' : (watched.docType === 'TAX_INVOICE' ? 'Generate Tax Invoice' : 'Generate Proforma')}
              </Button>
            </>
          )}
        </div>
      </div>
    </form>
  )
}
