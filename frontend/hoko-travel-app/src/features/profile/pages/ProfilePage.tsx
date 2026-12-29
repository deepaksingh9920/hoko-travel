import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { useSession } from '@/lib/session/session'
import { Field, FormError } from '@/pages/fields'
import { EmailVerificationCard } from '../components/EmailVerificationCard'

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name'),
  phone: z.string(),
})

type ProfileValues = z.infer<typeof profileSchema>

const card = 'rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4'

export function ProfilePage() {
  const { user, businesses, activeBusinessId, refreshMe, switchBusiness, logout } = useSession()
  const [error, setError] = useState<string | null>(null)
  const [token, setToken] = useState('')
  const [devToken, setDevToken] = useState<string | null>(null)
  const [devOtp, setDevOtp] = useState<string | null>(null)
  const [confirmBusy, setConfirmBusy] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? '', phone: user?.phone ?? '' },
  })

  const onSave = async (v: ProfileValues) => {
    setError(null)
    try {
      await api.updateProfile({ name: v.name.trim(), phone: v.phone.trim() || null })
      await refreshMe()
      toast.success('Profile saved')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your profile.')
    }
  }

  const sendVerification = async () => {
    try {
      const res = await api.requestEmailVerification()
      if (res.alreadyVerified) { toast.success('Email address already verified.'); await refreshMe(); return }
      setDevToken(res.devVerificationToken ?? null)
      setDevOtp(res.devVerificationOtp ?? null)
      toast.success(res.note ?? 'Verification email sent.')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not send the verification email.')
    }
  }

  const confirmVerification = async () => {
    const trimmed = token.trim()
    if (!trimmed) return
    const digits = trimmed.replace(/[\s-]/g, '')
    const code = /^[0-9]{8}$/.test(digits) ? digits : trimmed
    setConfirmBusy(true)
    try {
      await api.confirmEmailVerification(code)
      await refreshMe(); setToken(''); setDevToken(null); setDevOtp(null)
      toast.success('Email address verified.')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not verify your email.')
    } finally { setConfirmBusy(false) }
  }

  const onSwitch = async (businessId: string, name: string) => {
    try { await switchBusiness(businessId); toast.success(`Switched to ${name}`) }
    catch (err) { toast.error(err instanceof ApiError ? err.message : 'Could not switch workspace.') }
  }

  if (!user) return null

  return (
    <div className="grid gap-3 [&>*]:min-w-0 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-start">
      <section aria-label="Account" className={card}>
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Profile</p>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight">{user.name}</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">{user.email}</p>
          </div>
          <Button type="button" variant="outline" className="h-9 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => void logout()}>
            Log out
          </Button>
        </div>

        <div className="mt-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Account details</p>
          <form onSubmit={handleSubmit(onSave)} noValidate className="mt-4 grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name *" htmlFor="profile-name" error={errors.name?.message}>
                <Input id="profile-name" autoComplete="name" className="h-11 w-full" {...register('name')} />
              </Field>
              <Field label="Phone" htmlFor="profile-phone">
                <Input id="profile-phone" type="tel" autoComplete="tel" className="h-11 w-full font-mono" {...register('phone')} />
              </Field>
            </div>
            <FormError message={error} />
            <div>
              <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 rounded-xl px-6">
                {isSubmitting ? 'Saving…' : 'Save profile'}
              </Button>
            </div>
          </form>
        </div>

        <dl className="mt-5 grid gap-x-8 gap-y-4 border-t border-border pt-5 sm:grid-cols-3">
          <div className="min-w-0">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Email</dt>
            <dd className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-foreground">
              <span className="min-w-0 break-all">{user.email}</span>
              {user.emailVerifiedAt ? (
                <span className="font-mono text-[11px] font-bold uppercase text-[var(--success)]">Verified</span>
              ) : (
                <span className="font-mono text-[11px] font-bold uppercase text-amber-700 dark:text-amber-400">Not verified</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Member since</dt>
            <dd className="mt-1.5 font-mono text-sm text-foreground">{formatDate(user.createdAt)}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Last login</dt>
            <dd className="mt-1.5 font-mono text-sm text-foreground">{formatDate(user.lastLoginAt)}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">App version</dt>
            <dd className="mt-1.5 font-mono text-sm text-foreground">{import.meta.env.VITE_APP_VERSION ?? '0.0.0'}</dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-3">
        <section aria-label="Workspaces" className={card}>
          <div className="border-b border-border pb-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Workspaces</p>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Your workspaces</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">Switch the workspace you’re working in.</p>
          </div>
          <ul className="mt-2 divide-y divide-border">
            {businesses.map((business) => (
              <li key={business.id} className="flex min-w-0 flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-foreground">{business.name}</span>
                  <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">{business.role}</span>
                </span>
                {business.id === activeBusinessId ? (
                  <span className="rounded-md bg-primary/10 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wide text-primary">Active</span>
                ) : (
                  <Button type="button" variant="outline" size="sm" className="rounded-xl" aria-label={`Switch to ${business.name}`} onClick={() => void onSwitch(business.id, business.name)}>
                    Switch
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>

        {!user.emailVerifiedAt && (
          <EmailVerificationCard
            token={token}
            onTokenChange={setToken}
            devToken={devToken}
            devOtp={devOtp}
            busy={confirmBusy}
            onSend={() => void sendVerification()}
            onConfirm={() => void confirmVerification()}
          />
        )}
      </div>
    </div>
  )
}
