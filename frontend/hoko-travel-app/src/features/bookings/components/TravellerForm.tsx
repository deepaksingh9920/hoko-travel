import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { queryKeys } from '@/lib/query-keys'
import type { PaxType, Traveller } from '@/features/bookings/types'
import { Field, FormError } from '@/pages/fields'
import { FormSelect } from '@/components/shared/FormSelect'

export const PAX_LABELS: Record<PaxType, string> = {
  ADULT: 'Adult',
  CHILD_WITH_BED: 'Child · with bed',
  CHILD_WITHOUT_BED: 'Child · no bed',
  INFANT: 'Infant',
}

const travellerSchema = z.object({
  name: z.string().trim().min(1, 'Enter the traveller name'),
  paxType: z.enum(['ADULT', 'CHILD_WITH_BED', 'CHILD_WITHOUT_BED', 'INFANT']),
  dateOfBirth: z.string(),
  passportNo: z.string(),
  passportExpiry: z.string(),
})

type TravellerValues = z.infer<typeof travellerSchema>

export function TravellerForm({
  bookingId,
  editing,
  onDone,
  onCancel,
}: {
  bookingId: string
  editing: Traveller | null
  onDone: () => void
  onCancel: () => void
}) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<TravellerValues>({
    resolver: zodResolver(travellerSchema),
    defaultValues: {
      name: editing?.name ?? '',
      paxType: editing?.paxType ?? 'ADULT',
      dateOfBirth: editing?.dateOfBirth?.slice(0, 10) ?? '',
      passportNo: editing?.passportNo ?? '',
      passportExpiry: editing?.passportExpiry?.slice(0, 10) ?? '',
    },
  })

  const onSubmit = async (v: TravellerValues) => {
    setError(null)
    const payload = {
      name: v.name.trim(),
      paxType: v.paxType,
      ...(v.dateOfBirth ? { dateOfBirth: v.dateOfBirth } : {}),
      ...(v.passportNo.trim() ? { passportNo: v.passportNo.trim() } : {}),
      ...(v.passportExpiry ? { passportExpiry: v.passportExpiry } : {}),
    }
    try {
      if (editing) await api.updateTraveller(bookingId, editing.id, payload)
      else await api.addTraveller(bookingId, payload)
      await queryClient.invalidateQueries({ queryKey: queryKeys.bookings.detail(bookingId) })
      toast.success(editing ? 'Traveller updated' : 'Traveller added')
      onDone()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the traveller.')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-3 grid gap-4 rounded-2xl border border-border p-4 sm:grid-cols-2">
      <Field label="Name *" htmlFor="trav-name" error={errors.name?.message}>
        <Input id="trav-name" className="h-11 w-full" {...register('name')} />
      </Field>
      <Field label="Pax type" htmlFor="trav-pax">
        <FormSelect name="paxType" control={control} id="trav-pax" options={(Object.keys(PAX_LABELS) as PaxType[]).map((pax) => ({ value: pax, label: PAX_LABELS[pax] }))} />
      </Field>
      <Field label="Passport number" htmlFor="trav-passport">
        <Input id="trav-passport" className="h-11 w-full font-mono uppercase" {...register('passportNo')} />
      </Field>
      <div className="grid grid-cols-2 gap-4 sm:col-span-2">
        <Field label="Date of birth" htmlFor="trav-dob">
          <Input id="trav-dob" type="date" className="h-11 w-full font-mono" {...register('dateOfBirth')} />
        </Field>
        <Field label="Passport expiry" htmlFor="trav-expiry">
          <Input id="trav-expiry" type="date" className="h-11 w-full font-mono" {...register('passportExpiry')} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <FormError message={error} />
      </div>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={isSubmitting} className="rounded-xl">Save traveller</Button>
        <Button type="button" variant="outline" size="sm" className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}

