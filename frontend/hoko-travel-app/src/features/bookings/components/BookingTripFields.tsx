import type { Control, FieldErrors, UseFormRegister } from 'react-hook-form'
import { Controller } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { DateInput } from '@/components/shared/DateInput'
import { ClientPicker } from './ClientPicker'
import { Field } from '@/pages/fields'

export interface BookingTripValues {
  clientId: string
  title: string
  destination: string
  travelStart: string
  travelEnd: string
  notes: string
  amountCharged: string
  advanceReceived: string
}

export function BookingTripFields({
  register,
  control,
  errors,
  clientIdValue,
  onClientChange,
}: {
  register: UseFormRegister<BookingTripValues>
  control: Control<BookingTripValues>
  errors: FieldErrors<BookingTripValues>
  clientIdValue: string
  onClientChange: (id: string) => void
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field label="Destination" htmlFor="booking-destination">
          <Input id="booking-destination" placeholder="Destination" className="h-11 w-full" {...register('destination')} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Client *" htmlFor="booking-client" error={errors.clientId?.message}>
          <ClientPicker inputId="booking-client" value={clientIdValue} onChange={onClientChange} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Title *" htmlFor="booking-title" error={errors.title?.message}>
          <Input id="booking-title" placeholder="Booking title" className="h-11 w-full" {...register('title')} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:col-span-2">
        <Field label="Travel start *" htmlFor="booking-start" error={errors.travelStart?.message}>
          <Controller name="travelStart" control={control} render={({ field }) => <DateInput id="booking-start" value={field.value ?? ''} onChange={field.onChange} className="h-11 font-mono" />} />
        </Field>
        <Field label="Travel end" htmlFor="booking-end" error={errors.travelEnd?.message}>
          <Controller name="travelEnd" control={control} render={({ field }) => <DateInput id="booking-end" value={field.value ?? ''} onChange={field.onChange} className="h-11 font-mono" />} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 sm:col-span-2">
        <Field label="Amount charged (package cost)" htmlFor="booking-amount" error={errors.amountCharged?.message}>
          <Input id="booking-amount" inputMode="decimal" placeholder="e.g. 145000" className="h-11 w-full font-mono" {...register('amountCharged')} />
        </Field>
        <Field label="Advance received" htmlFor="booking-advance" error={errors.advanceReceived?.message}>
          <Input id="booking-advance" inputMode="decimal" placeholder="e.g. 50000" className="h-11 w-full font-mono" {...register('advanceReceived')} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Notes" htmlFor="booking-notes">
          <Textarea id="booking-notes" rows={3} placeholder="Anything the team should know…" className="min-h-[96px] w-full resize-y py-2.5" {...register('notes')} />
        </Field>
      </div>
    </div>
  )
}
