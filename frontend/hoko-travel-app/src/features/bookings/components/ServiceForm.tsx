import { useState, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import {
  SERVICE_FIELDS,
  SERVICE_TYPES,
  SERVICE_TYPE_LABELS,
  buildServiceDetails,
} from '@/features/bookings/data/service-details'
import { queryKeys } from '@/lib/query-keys'
import type { BookingServiceItem, ServiceScope, ServiceType } from '@/features/bookings/types'
import { Field, FormError } from '@/pages/fields'
import { FormSelect } from '@/components/shared/FormSelect'

const serviceSchema = z.looseObject({
  serviceType: z.enum(['FLIGHT', 'VISA', 'HOTEL', 'PASSPORT', 'PACKAGE']),
  scope: z.enum(['DOMESTIC', 'INTERNATIONAL']),
  description: z.string().trim().min(1, 'Enter a description'),
})


export function ServiceForm({
  bookingId,
  editing,
  onDone,
  onCancel,
}: {
  bookingId: string
  editing: BookingServiceItem | null
  onDone: () => void
  onCancel: () => void
}) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof serviceSchema>, unknown, z.infer<typeof serviceSchema>>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      serviceType: editing?.serviceType ?? 'FLIGHT',
      scope: editing?.scope ?? 'INTERNATIONAL',
      description: editing?.description ?? '',
      ...(editing
        ? Object.fromEntries(
            SERVICE_FIELDS[editing.serviceType].map((f) => {
              const v = editing.details[f.key]
              return [f.key, typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '']
            }),
          )
        : {}),
    },
  })

  const serviceType = watch('serviceType') as ServiceType

  const onSubmit = async (v: z.infer<typeof serviceSchema>) => {
    setError(null)
    const payload = {
      serviceType: v.serviceType,
      scope: v.scope as ServiceScope,
      description: v.description.trim(),
      details: buildServiceDetails(v.serviceType, v as unknown as Record<string, string>),
    }
    try {
      if (editing) await api.updateBookingService(bookingId, editing.id, payload)
      else await api.addBookingService(bookingId, payload)
      await queryClient.invalidateQueries({ queryKey: queryKeys.bookings.detail(bookingId) })
      toast.success(editing ? 'Service updated' : 'Service added')
      onDone()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the service.')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-3 grid gap-4 rounded-2xl border border-border p-4 sm:grid-cols-2">
      <Field label="Service type" htmlFor="svc-type">
        <FormSelect
          name="serviceType" control={control} id="svc-type"
          options={SERVICE_TYPES.map((t) => ({ value: t, label: SERVICE_TYPE_LABELS[t] }))}
          onChanged={() => {
            for (const t of SERVICE_TYPES) {
              for (const f of SERVICE_FIELDS[t]) setValue(f.key, '')
            }
          }}
        />
      </Field>
      <Field label="Scope" htmlFor="svc-scope">
        <FormSelect name="scope" control={control} id="svc-scope" options={[{ value: 'INTERNATIONAL', label: 'International' }, { value: 'DOMESTIC', label: 'Domestic' }]} />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Description *" htmlFor="svc-desc" error={errors.description?.message}>
          <Input id="svc-desc" className="h-11 w-full" {...register('description')} />
        </Field>
      </div>
      {(() => {
        const fields = SERVICE_FIELDS[serviceType]
        const out: ReactNode[] = []
        for (let i = 0; i < fields.length; i++) {
          const field = fields[i]
          const next = fields[i + 1]
          const isDatePair = field.type === 'date' && next?.type === 'date'
          const renderField = (f: typeof field) => (
            <Field key={f.key} label={`${f.label}${f.required ? ' *' : ''}`} htmlFor={`svc-${f.key}`}>
              {f.options ? (
                <FormSelect name={f.key} control={control} id={`svc-${f.key}`}
                  options={f.options.map((o) => ({ value: o, label: o.charAt(0) + o.slice(1).toLowerCase() }))} />
              ) : (
                <Input id={`svc-${f.key}`} type={f.type === 'int' ? 'number' : f.type}
                  inputMode={f.type === 'int' ? 'numeric' : undefined} className="h-11 w-full font-mono" {...register(f.key)} />
              )}
            </Field>
          )
          if (isDatePair) {
            out.push(<div key={`${field.key}-pair`} className="grid grid-cols-2 gap-4 sm:col-span-2">{renderField(field)}{renderField(next)}</div>)
            i++
          } else {
            out.push(renderField(field))
          }
        }
        return out
      })()}
      <FormError message={error} />
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={isSubmitting} className="rounded-xl">
          Save service
        </Button>
        <Button type="button" variant="outline" size="sm" className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

