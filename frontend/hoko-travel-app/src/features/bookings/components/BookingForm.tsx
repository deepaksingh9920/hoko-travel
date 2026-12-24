import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { parseRupeesToPaise, paiseToRupeeInput } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import type { Booking } from '@/features/bookings/types'
import { bookingSchema, type BookingValues } from '@/features/bookings/data/booking-schema'
import { BookingExtras, EMPTY_BOOKING_EXTRAS, submitBookingExtras } from './BookingExtras'
import { cn } from '@/lib/utils'
import { BookingTripFields } from './BookingTripFields'
import { FormError } from '@/pages/fields'

function todayIstKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date())
}

/** ISO → datetime-local value in Asia/Kolkata wall time. */
function toLocalInputValue(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`
}

interface BookingFormProps {
  initial?: Booking
  duplicate?: boolean
  stepper?: boolean
  onSaved?: (booking: Booking) => void
  onCancel?: () => void
}

const STEPS = ['Trip details', 'Travellers & service'] as const

export function BookingForm({ initial, duplicate = false, stepper = false, onSaved, onCancel }: BookingFormProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [extras, setExtras] = useState(EMPTY_BOOKING_EXTRAS)
  const [step, setStep] = useState(0)
  const {
    register, handleSubmit, trigger, control, setValue,
    formState: { errors, isSubmitting },
  } = useForm<BookingValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      clientId: initial?.clientId ?? '',
      title: initial?.title ?? '',
      destination: initial?.destination ?? '',
      travelStart: initial && !duplicate ? toLocalInputValue(initial.travelStart).slice(0, 10) : todayIstKey(),
      travelEnd: initial && !duplicate ? toLocalInputValue(initial.travelEnd).slice(0, 10) : '',
      notes: initial?.notes ?? '',
      amountCharged:
        initial && !duplicate && initial.amountChargedPaise != null
          ? paiseToRupeeInput(initial.amountChargedPaise)
          : '',
      advanceReceived:
        initial && !duplicate && initial.advanceReceivedPaise != null
          ? paiseToRupeeInput(initial.advanceReceivedPaise)
          : '',
    },
  })
  const clientIdValue = useWatch({ control, name: 'clientId' })

  const onSubmit = async (v: BookingValues) => {
    if (stepper && step === 0) return // step 1 submit only; guard against implicit/Enter submission
    setError(null)
    const isEdit = !!initial && !duplicate
    const payload = {
      clientId: v.clientId,
      title: v.title.trim(),
      ...(v.destination.trim() ? { destination: v.destination.trim() } : {}),
      ...(v.travelStart ? { travelStart: new Date(v.travelStart).toISOString() } : {}),
      ...(v.travelEnd ? { travelEnd: new Date(v.travelEnd).toISOString() } : {}),
      ...(v.notes.trim() ? { notes: v.notes.trim() } : {}),
      ...(v.amountCharged.trim()
        ? { amountChargedPaise: parseRupeesToPaise(v.amountCharged) }
        : isEdit ? { amountChargedPaise: null } : {}),
      ...(v.advanceReceived.trim()
        ? { advanceReceivedPaise: parseRupeesToPaise(v.advanceReceived) }
        : isEdit ? { advanceReceivedPaise: null } : {}),
    }
    try {
      const saved = isEdit ? await api.updateBooking(initial!.id, payload) : await api.createBooking(payload)
      if (duplicate && initial) {
        const failed: string[] = []
        for (const t of initial.travellers ?? []) {
          try { await api.addTraveller(saved.id, { name: t.name, paxType: t.paxType, ...(t.dateOfBirth ? { dateOfBirth: t.dateOfBirth } : {}), ...(t.passportNo ? { passportNo: t.passportNo } : {}), ...(t.passportExpiry ? { passportExpiry: t.passportExpiry } : {}) } as never) } catch { failed.push('traveller') }
        }
        for (const sv of initial.services ?? []) {
          try { await api.addBookingService(saved.id, { serviceType: sv.serviceType, scope: sv.scope, description: sv.description, details: sv.details ?? {} } as never) } catch { failed.push('service') }
        }
        if (failed.length > 0) toast.warning(`Booking duplicated, but some ${Array.from(new Set(failed)).join(' / ')} items could not be copied.`)
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all })
      if (isEdit) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.bookings.detail(initial!.id) })
        toast.success('Booking updated')
      } else {
        const failed = !duplicate ? await submitBookingExtras(saved.id, extras, api) : []
        if (!duplicate && failed.length > 0) toast.warning(`Booking created, but the ${failed.join(' and ')} could not be added`)
        else toast.success(duplicate ? 'Booking duplicated. Dates cleared — review and update details.' : 'Booking created')
        navigate(`/bookings/${saved.id}`)
      }
      onSaved?.(saved)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the booking.')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className={stepper ? 'flex min-h-0 flex-1 flex-col' : 'grid gap-4'}>
      {stepper && (
        <div className="shrink-0 border-b border-border px-6 py-4">
          <ol aria-label="Booking steps" className="flex items-center gap-3">
            {STEPS.map((label, i) => {
              const state = step === i ? 'current' : step > i ? 'done' : 'next'
              return (
                <li key={label} aria-current={step === i ? 'step' : undefined} className="flex min-w-0 items-center gap-3">
                  <span className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-xl text-xs font-semibold',
                    state === 'current' && 'bg-primary text-primary-foreground',
                    state === 'done' && 'bg-primary/10 text-primary',
                    state === 'next' && 'bg-muted text-muted-foreground',
                  )}>
                    {state === 'done' ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
                  </span>
                  <span className={cn('truncate text-sm', state === 'current' ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{label}</span>
                  {i === 0 && <span aria-hidden="true" className="mx-1 hidden h-px w-8 shrink-0 bg-border sm:block" />}
                </li>
              )
            })}
          </ol>
        </div>
      )}

      <div className={stepper ? 'min-h-0 flex-1 overflow-y-auto px-6 py-5' : undefined}>
        {(!stepper || step === 0) && (
          <BookingTripFields
            register={register}
            control={control}
            errors={errors}
            clientIdValue={clientIdValue}
            onClientChange={(id) => setValue('clientId', id, { shouldValidate: true })}
          />
        )}
        {stepper ? (
          step === 1 && <BookingExtras values={extras} onChange={setExtras} />
        ) : (
          !initial && <BookingExtras values={extras} onChange={setExtras} />
        )}
      </div>

      <div className={stepper ? 'shrink-0 border-t border-border bg-card/80 px-6 py-4 backdrop-blur-sm' : 'grid gap-3 pt-1'}>
        <FormError message={error} />
        <div className={cn('flex flex-wrap items-center gap-3', stepper ? 'justify-between' : '')}>
          {stepper && step === 0 ? (
            <>
              <div>{onCancel && <Button type="button" variant="outline" size="lg" className="h-11 rounded-xl border-destructive/30 px-4 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onCancel}>Cancel</Button>}</div>
              <Button type="button" size="lg" className="h-11 rounded-xl px-6" onClick={async (e) => { e.preventDefault(); if (await trigger(['clientId', 'title', 'travelStart', 'travelEnd'])) setStep(1) }}>
                Continue
              </Button>
            </>
          ) : stepper ? (
            <>
              <Button type="button" variant="ghost" size="lg" className="h-11 rounded-xl px-4 text-muted-foreground hover:text-foreground" onClick={() => setStep(0)}>Back</Button>
              <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 rounded-xl px-6">{isSubmitting ? 'Creating…' : 'Create booking'}</Button>
            </>
          ) : (
            <>
              <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 rounded-xl px-6">{isSubmitting ? 'Saving…' : (initial && !duplicate ? 'Save changes' : (duplicate ? 'Duplicate booking' : 'Create booking'))}</Button>
              {onCancel && <Button type="button" variant="outline" size="lg" className="h-11 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onCancel}>Cancel</Button>}
            </>
          )}
        </div>
      </div>
    </form>
  )
}
