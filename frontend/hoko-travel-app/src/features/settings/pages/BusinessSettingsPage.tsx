import { useEffect, useRef, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { queryKeys } from '@/lib/query-keys'
import { useSession } from '@/lib/session/session'
import type { BusinessDetails } from '@/lib/types/business'
import { FormError } from '@/pages/fields'
import { BusinessSection, DocumentsSection, PaymentsSection } from '../components/SettingsSections'

const settingsSchema = z.object({
  name: z.string().trim().min(1, 'Enter the business name'),
  gstin: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || /^[0-9]{2}[a-z]{5}[0-9]{4}[a-z][1-9a-z]z[0-9a-z]$/i.test(v),
      'Enter a valid GSTIN',
    ),
  stateCode: z.string(),
  address: z.string(),
  phone: z.string(),
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email address'),
  logo: z.string(),
  upiId: z.string(),
  bankName: z.string(),
  bankAccountNo: z.string(),
  bankIfsc: z.string(),
  invoicePrefix: z.string().trim().min(1, 'Prefix is required'),
  proformaPrefix: z.string().trim().min(1, 'Prefix is required'),
  receiptPrefix: z.string().trim().min(1, 'Prefix is required'),
  defaultDueDays: z.coerce.number().int().min(0, 'Due days must be between 0 and 365').max(365, 'Due days must be between 0 and 365'),
  roundOff: z.boolean(),
  terms: z.string(),
})

type SettingsValues = z.infer<typeof settingsSchema>

function toValues(business: BusinessDetails): SettingsValues {
  return {
    name: business.name,
    gstin: business.gstin ?? '',
    stateCode: business.stateCode ?? '',
    address: business.address ?? '',
    phone: business.phone ?? '',
    email: business.email ?? '',
    logo: business.logo ?? '',
    upiId: business.upiId ?? '',
    bankName: business.bankName ?? '',
    bankAccountNo: business.bankAccountNo ?? '',
    bankIfsc: business.bankIfsc ?? '',
    invoicePrefix: business.invoicePrefix,
    proformaPrefix: business.proformaPrefix,
    receiptPrefix: business.receiptPrefix,
    defaultDueDays: business.defaultDueDays,
    roundOff: business.roundOff,
    terms: business.terms ?? '',
  }
}

export function BusinessSettingsPage() {
  const queryClient = useQueryClient()
  const { refreshMe } = useSession()
  const [error, setError] = useState<string | null>(null)
  const loadedRef = useRef(false)

  const businessQuery = useQuery({
    queryKey: queryKeys.businesses.current,
    queryFn: ({ signal }) => api.getCurrentBusiness({ signal }),
  })

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof settingsSchema>, unknown, SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      name: '', gstin: '', stateCode: '', address: '', phone: '', email: '', logo: '',
      upiId: '', bankName: '', bankAccountNo: '', bankIfsc: '', invoicePrefix: 'INV',
      proformaPrefix: 'PI', receiptPrefix: 'RCP', defaultDueDays: 7, roundOff: true, terms: '',
    },
  })

  useEffect(() => {
    if (businessQuery.data && !loadedRef.current) {
      loadedRef.current = true
      reset(toValues(businessQuery.data))
    }
  }, [businessQuery.data, reset])

  const onSubmit = async (v: SettingsValues) => {
    setError(null)
    try {
      await api.updateCurrentBusiness({
        name: v.name.trim(),
        stateCode: v.stateCode,
        ...(v.gstin.trim() ? { gstin: v.gstin.trim().toUpperCase() } : {}),
        ...(v.address.trim() ? { address: v.address.trim() } : {}),
        ...(v.phone.trim() ? { phone: v.phone.trim() } : {}),
        ...(v.email.trim() ? { email: v.email.trim() } : {}),
        ...(v.logo.trim() ? { logo: v.logo.trim() } : {}),
        ...(v.upiId.trim() ? { upiId: v.upiId.trim() } : {}),
        ...(v.bankName.trim() ? { bankName: v.bankName.trim() } : {}),
        ...(v.bankAccountNo.trim() ? { bankAccountNo: v.bankAccountNo.trim() } : {}),
        ...(v.bankIfsc.trim() ? { bankIfsc: v.bankIfsc.trim().toUpperCase() } : {}),
        invoicePrefix: v.invoicePrefix.trim().toUpperCase(),
        proformaPrefix: v.proformaPrefix.trim().toUpperCase(),
        receiptPrefix: v.receiptPrefix.trim().toUpperCase(),
        defaultDueDays: v.defaultDueDays,
        roundOff: v.roundOff,
        ...(v.terms.trim() ? { terms: v.terms.trim() } : {}),
      })
      await queryClient.invalidateQueries({ queryKey: queryKeys.businesses.current })
      await refreshMe()
      toast.success('Business settings saved')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save settings.')
    }
  }

  if (businessQuery.isPending) {
    return (
      <div aria-busy="true" className="grid gap-3">
        <span className="sr-only">Loading business settings…</span>
        <Skeleton className="h-24 rounded-2xl" />
        <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="grid gap-3"><Skeleton className="h-72 rounded-2xl" /><Skeleton className="h-48 rounded-2xl" /></div>
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (businessQuery.error || !businessQuery.data) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
        <span>Couldn’t load business settings. Please try again.</span>
        <Button type="button" variant="outline" size="sm" onClick={() => void businessQuery.refetch()} className="shrink-0 rounded-xl">Retry</Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-3 [&>*]:min-w-0">
      <section aria-label="Settings overview" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Workspace</p>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Business settings</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">These details appear on invoices, receipts and client documents.</p>
          </div>
          <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 rounded-xl px-6">
            {isSubmitting ? 'Saving…' : 'Save settings'}
          </Button>
        </div>
        {error ? <div className="mt-4 border-t border-border pt-4"><FormError message={error} /></div> : null}
      </section>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:items-start [&>*]:min-w-0">
        <div className="grid gap-3 [&>*]:min-w-0">
          <BusinessSection register={register as never} control={control as never} errors={errors as never} />
          <PaymentsSection register={register as never} control={control as never} errors={errors as never} />
        </div>
        <DocumentsSection register={register as never} control={control as never} errors={errors as never} />
      </div>
    </form>
  )
}
