import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { useForm, useWatch } from 'react-hook-form'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { FormSelect } from '@/components/shared/FormSelect'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { gstinStateCode, INDIAN_STATES, stateName } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import type { Client } from '@/features/clients/types'
import { Field, FormError } from '@/pages/fields'

const clientSchema = z.object({
  name: z.string().trim().min(1, 'Enter the client name'),
  phone: z.string(),
  email: z.string().trim().refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email address'),
  gstin: z.string(),
  stateCode: z.string(),
  address: z.string(),
})

type ClientValues = z.infer<typeof clientSchema>

interface ClientFormProps {
  initial?: Client
  onSaved?: (client: Client) => void
  onCancel?: () => void
}

export function ClientForm({ initial, onSaved, onCancel }: ClientFormProps) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [gstRegistered, setGstRegistered] = useState(!!initial?.gstin)
  const { register, handleSubmit, setValue, control, formState: { errors, isSubmitting } } = useForm<ClientValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: initial?.name ?? '',
      phone: initial?.phone ?? '',
      email: initial?.email ?? '',
      gstin: initial?.gstin ?? '',
      stateCode: initial?.stateCode ?? '',
      address: initial?.address ?? '',
    },
  })

  // GSTIN carries its issuing state in the first two digits — flag a mismatch loudly.
  const watched = useWatch({ control })
  const gstinState = gstRegistered ? gstinStateCode(watched.gstin) : null
  const mismatchedState = gstinState && watched.stateCode && gstinState !== watched.stateCode && stateName(gstinState)
    ? gstinState
    : null

  const onSubmit = async (v: ClientValues) => {
    setError(null)
    const payload = {
      name: v.name.trim(),
      ...(v.phone.trim() ? { phone: v.phone.trim() } : {}),
      ...(v.email.trim() ? { email: v.email.trim() } : {}),
      ...(v.gstin.trim() ? { gstin: v.gstin.trim().toUpperCase() } : {}),
      ...(v.stateCode ? { stateCode: v.stateCode } : {}),
      ...(v.address.trim() ? { address: v.address.trim() } : {}),
    }
    try {
      const saved = initial ? await api.updateClient(initial.id, payload) : await api.createClient(payload)
      await queryClient.invalidateQueries({ queryKey: queryKeys.clients.all })
      if (initial) await queryClient.invalidateQueries({ queryKey: queryKeys.clients.detail(initial.id) })
      toast.success(initial ? 'Client updated' : 'Client created')
      onSaved?.(saved)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the client.')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name *" htmlFor="client-name" error={errors.name?.message}>
            <Input id="client-name" autoComplete="name" placeholder="Client name" className="h-11 w-full" {...register('name')} />
          </Field>
          <Field label="Phone" htmlFor="client-phone">
            <Input id="client-phone" type="tel" autoComplete="tel" placeholder="Phone number" className="h-11 w-full font-mono" {...register('phone')} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Email" htmlFor="client-email" error={errors.email?.message}>
              <Input id="client-email" type="email" autoComplete="email" placeholder="Email address" className="h-11 w-full" {...register('email')} />
            </Field>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border px-4 py-3 sm:col-span-2">
            <div className="min-w-0">
              <Label htmlFor="client-gst-registered" className="text-sm font-medium text-foreground">GST-registered business</Label>
              <p className="mt-0.5 text-xs text-muted-foreground">Turn on only when the client needs a GSTIN on invoices.</p>
            </div>
            <Switch id="client-gst-registered" checked={gstRegistered} onCheckedChange={(v) => { setGstRegistered(v); if (!v) setValue('gstin', '') }} />
          </div>

          {gstRegistered && (
            <Field label="GSTIN" htmlFor="client-gstin">
              <Input id="client-gstin" maxLength={15} placeholder="15-character GSTIN" className="h-11 w-full font-mono uppercase" {...register('gstin')} />
            </Field>
          )}
          <Field label="State" htmlFor="client-state">
            <FormSelect name="stateCode" control={control} id="client-state" emptyLabel="Select state…"
              options={INDIAN_STATES.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` }))} />
          </Field>
          {mismatchedState && (
            <p role="alert" className="sm:col-span-2 rounded-xl border border-amber-600/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-amber-700 dark:text-amber-400">
              GSTIN starts with {mismatchedState} ({stateName(mismatchedState)}), but State is {watched.stateCode} ({stateName(watched.stateCode) ?? watched.stateCode}). GST invoices need both to match.
            </p>
          )}
          <div className={gstRegistered ? 'sm:col-span-2' : ''}>
            <Field label="Address" htmlFor="client-address">
              <Input id="client-address" autoComplete="street-address" placeholder="Address" className="h-11 w-full" {...register('address')} />
            </Field>
          </div>
        </div>
      </div>
      <div className="shrink-0 border-t border-border bg-card px-6 py-4">
        <FormError message={error} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>{onCancel && <Button type="button" variant="outline" size="lg" className="h-11 rounded-xl border-destructive/30 px-4 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onCancel}>Cancel</Button>}</div>
          <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 rounded-xl px-6">{isSubmitting ? 'Saving…' : (initial ? 'Save changes' : 'Save client')}</Button>
        </div>
      </div>
    </form>
  )
}
