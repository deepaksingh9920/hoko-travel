import type { ReactNode } from 'react'
import { Controller, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { FormSelect } from '@/components/shared/FormSelect'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { INDIAN_STATES } from '@/lib/format'
import { Field } from '@/pages/fields'

type SettingsValues = {
  name: string; gstin: string; stateCode: string; address: string; phone: string; email: string
  logo: string; upiId: string; bankName: string; bankAccountNo: string; bankIfsc: string
  invoicePrefix: string; proformaPrefix: string; receiptPrefix: string
  defaultDueDays: number; roundOff: boolean; terms: string
}

function readLogoDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const max = 256
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error('no ctx')); return }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/png'))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('load failed')) }
    img.src = url
  })
}

interface SectionProps {
  register: UseFormRegister<SettingsValues>
  control: Control<SettingsValues>
  errors: FieldErrors<SettingsValues>
}

const sectionCls = 'rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4'

function SectionHead({ kicker, title, description }: { kicker: string; title: string; description?: string }) {
  return (
    <div className="border-b border-border pb-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{kicker}</p>
      <h2 className="mt-2 font-display text-xl font-bold tracking-tight">{title}</h2>
      {description ? <p className="mt-1.5 text-sm text-muted-foreground">{description}</p> : null}
    </div>
  )
}

export function BusinessSection({ register, control, errors }: SectionProps) {
  return (
<section aria-label="Business details" className={sectionCls}>
  <SectionHead kicker="Business" title="Business details" description="Name, tax, and contact details shown on your documents." />
  <div className="mt-5 grid gap-4 sm:grid-cols-2">
    <div className="col-span-2">
      <Controller
        name="logo"
        control={control}
        render={({ field }) => (
          <div className="rounded-xl border border-border p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-muted/40">
                {field.value ? (
                  <img src={field.value} alt="Business logo preview" className="h-full w-full object-contain p-3" />
                ) : (
                  <div className="px-4 text-center">
                    <p className="text-sm font-medium text-foreground">No logo</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">Upload your business mark</p>
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">Business logo</p>
                <p className="mt-1 text-xs text-muted-foreground">Used on invoices, proformas and receipts. PNG, JPG or WebP works best.</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label className="inline-flex h-9 cursor-pointer items-center justify-center rounded-xl border border-input bg-background px-3 text-sm font-medium hover:bg-muted">
                    {field.value ? 'Change logo' : 'Upload logo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        try { field.onChange(await readLogoDataUrl(file)) } catch { /* ignore invalid image */ }
                        e.currentTarget.value = ''
                      }}
                    />
                  </label>
                  {field.value && (
                    <button type="button" className="inline-flex h-9 items-center rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground" onClick={() => field.onChange('')}>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      />
    </div>
    <Field label="Business name *" htmlFor="set-name" error={errors.name?.message} className="col-span-2 sm:col-span-1">
      <Input id="set-name" autoComplete="organization" className="h-11 w-full" {...register('name')} />
    </Field>
    <Field label="GSTIN" htmlFor="set-gstin" error={errors.gstin?.message}>
      <Input id="set-gstin" maxLength={15} className={`h-11 w-full font-mono uppercase`} {...register('gstin')} />
    </Field>
    <Field label="State" htmlFor="set-state">
      <FormSelect name="stateCode" control={control} id="set-state" emptyLabel="Select state…" options={INDIAN_STATES.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` }))} />
    </Field>
    <Field label="Phone" htmlFor="set-phone">
      <Input id="set-phone" type="tel" autoComplete="tel" className={`h-11 w-full font-mono`} {...register('phone')} />
    </Field>
    <Field label="Email" htmlFor="set-email" error={errors.email?.message}>
      <Input id="set-email" type="email" autoComplete="email" className="h-11 w-full" {...register('email')} />
    </Field>
    <div className="col-span-2">
      <Field label="Address" htmlFor="set-address">
        <Textarea id="set-address" rows={2} className={`w-full h-auto py-2.5`} {...register('address')} />
      </Field>
    </div>
  </div>
</section>
  )
}

export function PaymentsSection({ register, control: _control, errors: _errors }: SectionProps) {
  return (
<section aria-label="Payments" className={sectionCls}>
  <SectionHead kicker="Payments" title="Payment details" description="Bank and UPI details your clients use to pay you." />
  <div className="mt-5 grid gap-4 sm:grid-cols-2">
    <Field label="UPI ID" htmlFor="set-upi">
      <Input id="set-upi" className={`h-11 w-full font-mono`} {...register('upiId')} />
    </Field>
    <Field label="Bank name" htmlFor="set-bank">
      <Input id="set-bank" className="h-11 w-full" {...register('bankName')} />
    </Field>
    <Field label="Bank account number" htmlFor="set-account">
      <Input id="set-account" inputMode="numeric" className={`h-11 w-full font-mono`} {...register('bankAccountNo')} />
    </Field>
    <Field label="IFSC" htmlFor="set-ifsc">
      <Input id="set-ifsc" maxLength={11} className={`h-11 w-full font-mono uppercase`} {...register('bankIfsc')} />
    </Field>
  </div>
</section>
  )
}

export function DocumentsSection({ register, control, errors, footer }: SectionProps & { footer?: ReactNode }) {
  return (
<section aria-label="Documents and billing" className={sectionCls}>
  <SectionHead kicker="Documents" title="Documents &amp; billing" description="Prefixes, due dates, and default terms for new documents." />
  <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    <Field label="Invoice prefix" htmlFor="set-inv-prefix" error={errors.invoicePrefix?.message}>
      <Input id="set-inv-prefix" maxLength={16} className={`h-11 w-full font-mono uppercase`} {...register('invoicePrefix')} />
    </Field>
    <Field label="Proforma prefix" htmlFor="set-pro-prefix" error={errors.proformaPrefix?.message}>
      <Input id="set-pro-prefix" maxLength={16} className={`h-11 w-full font-mono uppercase`} {...register('proformaPrefix')} />
    </Field>
    <Field label="Receipt prefix" htmlFor="set-rcp-prefix" error={errors.receiptPrefix?.message}>
      <Input id="set-rcp-prefix" maxLength={16} className={`h-11 w-full font-mono uppercase`} {...register('receiptPrefix')} />
    </Field>
    <Field label="Default due days" htmlFor="set-due-days" error={errors.defaultDueDays?.message}>
      <Input id="set-due-days" type="number" min={0} max={365} className={`h-11 w-full font-mono`} {...register('defaultDueDays')} />
    </Field>
  </div>
  <Label className="mt-5 flex min-h-10 items-center gap-2 text-sm font-medium" htmlFor="set-roundoff">
    <Controller
      name="roundOff" control={control}
      render={({ field }) => (
        <Checkbox id="set-roundoff" checked={field.value} onCheckedChange={field.onChange} />
      )}
    />
    Round off invoice totals to the nearest rupee
  </Label>
  <div className="mt-4">
    <Field label="Terms & Conditions" htmlFor="set-terms">
      <Textarea id="set-terms" rows={3} className={`w-full h-auto py-2.5`} {...register('terms')} />
    </Field>
  </div>
  {footer}
</section>
  )
}
