import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Navigate, useNavigate } from 'react-router-dom'
import { Plane } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { INDIAN_STATES } from '@/lib/format'
import { useSession } from '@/lib/session/session'
import { Field, FormError } from '@/pages/fields'
import { FormSelect } from '@/components/shared/FormSelect'
import { onboardingSchema, type OnboardingInput, type OnboardingValues } from '../data/onboarding-schema'

const DEFAULT_TERMS = '50% advance on confirmation, balance 7 days before departure.'
const DEFAULTS_WARNING =
  'Business created, but document and bank defaults could not be saved. You can finish in Settings.'

export function OnboardingPage() {
  const { booting, user, activeBusiness, switchBusiness, logout, setNotice } = useSession()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingInput, unknown, OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      name: '', gstin: '', stateCode: '27', address: '', phone: '', email: '',
      upiId: '', bankName: '', bankAccountNo: '', bankIfsc: '',
      invoicePrefix: 'INV', proformaPrefix: 'PI', receiptPrefix: 'RCP',
      defaultDueDays: 7, terms: DEFAULT_TERMS,
    },
  })

  const onSubmit = async (v: OnboardingValues) => {
    setError(null)
    try {
      const created = await api.createBusiness({
        name: v.name.trim(),
        ...(v.gstin.trim() ? { gstin: v.gstin.trim().toUpperCase() } : {}),
        ...(v.stateCode ? { stateCode: v.stateCode } : {}),
        ...(v.address.trim() ? { address: v.address.trim() } : {}),
        ...(v.phone.trim() ? { phone: v.phone.trim() } : {}),
        ...(v.email.trim() ? { email: v.email.trim() } : {}),
      })
      await switchBusiness(created.id)
      try {
        await api.updateCurrentBusiness({
          ...(v.upiId.trim() ? { upiId: v.upiId.trim() } : {}),
          ...(v.bankName.trim() ? { bankName: v.bankName.trim() } : {}),
          ...(v.bankAccountNo.trim() ? { bankAccountNo: v.bankAccountNo.trim() } : {}),
          ...(v.bankIfsc.trim() ? { bankIfsc: v.bankIfsc.trim().toUpperCase() } : {}),
          invoicePrefix: v.invoicePrefix.trim().toUpperCase() || 'INV',
          proformaPrefix: v.proformaPrefix.trim().toUpperCase() || 'PI',
          receiptPrefix: v.receiptPrefix.trim().toUpperCase() || 'RCP',
          defaultDueDays: v.defaultDueDays,
          ...(v.terms.trim() ? { terms: v.terms.trim() } : {}),
        })
      } catch {
        toast.warning('Business created, but document and bank defaults could not be saved.', {
          description: 'You can finish in Settings.',
        })
        // Notice survives the declarative redirect to /dashboard (shell shows it later).
        setNotice(DEFAULTS_WARNING)
        navigate('/dashboard', { state: { warning: DEFAULTS_WARNING } })
        return
      }
      toast.success('Agency set up. Welcome to Hoko Travel.')
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create your agency. Please try again.')
    }
  }

  if (booting) {
    return (
      <div aria-busy="true" className="flex min-h-dvh items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">Loading Hoko Travel…</p>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  if (activeBusiness) return <Navigate to="/dashboard" replace />

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
        <div className="flex items-center justify-between gap-4 border-b border-border pb-5">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Plane className="size-5" />
            </span>
            <div className="leading-tight">
              <p className="font-display text-lg font-bold tracking-tight">Hoko Travel</p>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Workspace setup</p>
            </div>
          </div>
          <Button type="button" variant="outline" onClick={() => void logout()} className="h-9 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive">Sign out</Button>
        </div>

        <div className="mt-8 max-w-2xl">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-primary">15-day free trial</p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">Set up your travel agency</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            A few business details now, and your counter is ready for bookings, invoices, and receipts. You can change everything later in Settings.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-8">
          <FormError message={error} />

          <section className="border-t border-border pt-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">01 / Business details</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Business name *" htmlFor="ob-name" error={errors.name?.message}>
                  <Input id="ob-name" autoComplete="organization" placeholder="Hoko Holidays" className="h-11 w-full" {...register('name')} />
                </Field>
              </div>
              <Field label="GSTIN" htmlFor="ob-gstin">
                <Input id="ob-gstin" maxLength={15} placeholder="27AABCX1234F1Z5" className={`h-11 w-full font-mono uppercase`} {...register('gstin')} />
              </Field>
              <Field label="State code" htmlFor="ob-state">
                <FormSelect name="stateCode" control={control} id="ob-state" options={INDIAN_STATES.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` }))} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Address" htmlFor="ob-address">
                  <Input id="ob-address" autoComplete="street-address" className="h-11 w-full" {...register('address')} />
                </Field>
              </div>
              <Field label="Phone" htmlFor="ob-phone">
                <Input id="ob-phone" type="tel" autoComplete="tel" placeholder="+919876543210" className={`h-11 w-full font-mono`} {...register('phone')} />
              </Field>
              <Field label="Email" htmlFor="ob-email" error={errors.email?.message}>
                <Input id="ob-email" type="email" autoComplete="email" placeholder="hello@agency.in" className="h-11 w-full" {...register('email')} />
              </Field>
            </div>
          </section>

          <section className="border-t border-border pt-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">02 / Payment details</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="UPI ID" htmlFor="ob-upi">
                <Input id="ob-upi" placeholder="agency@okhdfc" className={`h-11 w-full font-mono`} {...register('upiId')} />
              </Field>
              <Field label="Bank name" htmlFor="ob-bank">
                <Input id="ob-bank" className="h-11 w-full" {...register('bankName')} />
              </Field>
              <Field label="Account number" htmlFor="ob-account">
                <Input id="ob-account" inputMode="numeric" className={`h-11 w-full font-mono`} {...register('bankAccountNo')} />
              </Field>
              <Field label="IFSC" htmlFor="ob-ifsc">
                <Input id="ob-ifsc" maxLength={11} placeholder="HDFC0000123" className={`h-11 w-full font-mono uppercase`} {...register('bankIfsc')} />
              </Field>
            </div>
          </section>

          <section className="border-t border-border pt-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">03 / Numbering &amp; invoice defaults</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              <Field label="Tax Invoice Prefix" htmlFor="ob-inv-prefix">
                <Input id="ob-inv-prefix" maxLength={16} className={`h-11 w-full font-mono uppercase`} {...register('invoicePrefix')} />
              </Field>
              <Field label="Proforma Prefix" htmlFor="ob-pro-prefix">
                <Input id="ob-pro-prefix" maxLength={16} className={`h-11 w-full font-mono uppercase`} {...register('proformaPrefix')} />
              </Field>
              <Field label="Receipt Prefix" htmlFor="ob-rcp-prefix">
                <Input id="ob-rcp-prefix" maxLength={16} className={`h-11 w-full font-mono uppercase`} {...register('receiptPrefix')} />
              </Field>
              <Field label="Default Due Days" htmlFor="ob-due-days" error={errors.defaultDueDays?.message}>
                <Input id="ob-due-days" type="number" min={0} max={365} className={`h-11 w-full font-mono`} {...register('defaultDueDays')} />
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Terms & Conditions" htmlFor="ob-terms">
                <Textarea id="ob-terms" rows={2} className={`w-full h-auto py-2.5`} {...register('terms')} />
              </Field>
            </div>
          </section>

          <div className="flex items-center gap-4 border-t border-border pt-6">
            <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 rounded-xl px-6">Create agency</Button>
            <p className="text-xs text-muted-foreground">You can edit these details anytime in Settings.</p>
          </div>
        </form>
      </div>
    </div>
  )
}
