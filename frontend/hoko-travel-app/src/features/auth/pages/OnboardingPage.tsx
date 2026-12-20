import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { INDIAN_STATES } from '@/lib/format'
import { useSession } from '@/lib/session/session'
import { Field, FormError } from '@/pages/fields'
import { FormSelect } from '@/components/shared/FormSelect'
import { FormDialog } from '@/components/shared/FormDialog'
import { onboardingSchema, type OnboardingInput, type OnboardingValues } from '../data/onboarding-schema'

const DEFAULT_TERMS = '50% advance on confirmation, balance 7 days before departure.'
const DEFAULTS_WARNING =
  'Business created, but document and bank defaults could not be saved. You can finish in Settings.'

interface OnboardingPageProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onComplete: () => void
}

export function OnboardingPage({ open, onOpenChange, onComplete }: OnboardingPageProps) {
  const { switchBusiness, setNotice } = useSession()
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
        setNotice(DEFAULTS_WARNING)
        onComplete()
        return
      }
      toast.success('Agency set up. Welcome to Hoko Travel.')
      onComplete()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create your agency. Please try again.')
    }
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Set up your travel agency"
      description="Add a few business details to create your workspace. You can update these anytime in Settings."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="min-h-0 flex-1 space-y-8 overflow-y-auto px-6 py-5 max-[640px]:px-4">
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
              <div className="sm:col-span-2">
                <Field label="Logo URL" htmlFor="ob-logo">
                  <Input id="ob-logo" placeholder="https://..." className="h-11 w-full font-mono" {...register('logo')} />
                </Field>
              </div>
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
    </FormDialog>
  )
}
