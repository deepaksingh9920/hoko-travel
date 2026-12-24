import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ApiError, api } from '@/lib/api'
import {
  forgotSchema,
  resetSchema,
  type ForgotValues,
  type ResetValues,
} from '@/features/auth/data/auth-schemas'
import { Field, FormError } from '@/pages/fields'
import { PasswordInput } from './password-input'

function formError(err: unknown, fallback: string) {
  return err instanceof ApiError ? err.message : fallback
}

/** "Forgot password?" — sends a reset link (needs POST /auth/forgot-password; see BACKEND-GAPS.md). */
export function ForgotPasswordForm({ onBack }: { onBack?: () => void } = {}) {
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<{ email: string; devToken?: string } | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = async (v: ForgotValues) => {
    setError(null)
    try {
      const res = await api.forgotPassword({ email: v.email })
      setSent({ email: v.email, devToken: res.devResetToken })
    } catch (err) {
      setError(formError(err, 'Could not send the reset link. Please try again.'))
    }
  }

  if (sent) {
    return (
      <div className="grid gap-3">
        <div
          role="status"
          className="rounded-xl border border-emerald-600/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400"
        >
          We&apos;ve sent a link to reset the password for {sent.email}. Check your inbox.
        </div>
        {sent.devToken && (
          <p className="rounded-xl border border-border bg-muted px-3.5 py-2.5 font-mono text-xs text-muted-foreground">
            Reset token: {sent.devToken}
          </p>
        )}
        <Button type="button" variant="outline" size="lg" className="h-11 w-full rounded-xl" onClick={onBack}>
          Back to sign in
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-3">
      <Field label="Email address *" htmlFor="forgot-email" error={errors.email?.message}>
        <Input id="forgot-email" type="email" autoComplete="email" placeholder="Email address" className="h-11 w-full" {...register('email')} />
      </Field>
      <FormError message={error} />
      <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 w-full rounded-xl">
        Send reset link
        <ArrowRight />
      </Button>
      <button type="button" onClick={onBack} className="text-sm font-medium text-muted-foreground hover:text-foreground">
        Back to sign in
      </button>
    </form>
  )
}

/** ?resetToken= landing step — needs POST /auth/reset-password; see BACKEND-GAPS.md. */
export function ResetPasswordForm({ token, onDone }: { token: string; onDone?: () => void }) {
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { token, password: '', confirmPassword: '' },
  })

  const onSubmit = async (v: ResetValues) => {
    setError(null)
    try {
      await api.resetPassword({ token: v.token, password: v.password })
      setDone(true)
    } catch (err) {
      setError(formError(err, 'Could not update the password. Please try again.'))
    }
  }

  if (done) {
    return (
      <div className="grid gap-3">
        <div
          role="status"
          className="rounded-xl border border-emerald-600/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400"
        >
          Password updated. You can sign in with your new password.
        </div>
        <Button type="button" variant="outline" size="lg" className="h-11 w-full rounded-xl" onClick={onDone}>
          Back to sign in
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-3">
      {!token && (
        <Field label="Reset token *" htmlFor="reset-token" error={errors.token?.message}>
          <Input id="reset-token" placeholder="Reset token" className="h-11 w-full font-mono" {...register('token')} />
        </Field>
      )}
      <Field label="New password *" htmlFor="reset-password" error={errors.password?.message}>
        <PasswordInput id="reset-password" placeholder="New password" autoComplete="new-password" registration={register('password')} />
      </Field>
      <Field label="Confirm new password *" htmlFor="reset-confirm" error={errors.confirmPassword?.message}>
        <Input id="reset-confirm" type="password" autoComplete="new-password" placeholder="Confirm new password" className="h-11 w-full" {...register('confirmPassword')} />
      </Field>
      <FormError message={error} />
      <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 w-full rounded-xl">
        Save new password
        <ArrowRight />
      </Button>
      <button type="button" onClick={onDone} className="text-sm font-medium text-muted-foreground hover:text-foreground">
        Back to sign in
      </button>
    </form>
  )
}
