import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/api'
import { INDIAN_STATES } from '@/lib/format'
import { useSession } from '@/lib/session/session'
import {
  loginSchema,
  registerSchema,
  verifySchema,
  type LoginValues,
  type RegisterValues,
  type VerifyValues,
} from '@/features/auth/data/auth-schemas'
import { Field, FormError } from '@/pages/fields'
import { FormSelect } from '@/components/shared/FormSelect'
import { PasswordInput } from './password-input'

function formError(err: unknown, fallback: string) {
  return err instanceof ApiError ? err.message : fallback
}

export function LoginForm({ onForgot }: { onForgot?: () => void } = {}) {
  const { login } = useSession()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (v: LoginValues) => {
    setError(null)
    try {
      await login({ email: v.email, password: v.password })
    } catch (err) {
      setError(formError(err, 'Sign-in failed. Please try again.'))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-3">
      <Field label="Email address *" htmlFor="login-email" error={errors.email?.message}>
        <Input id="login-email" type="email" autoComplete="email" placeholder="Email address" className="h-11 w-full" {...register('email')} />
      </Field>
      <Field label="Password *" htmlFor="login-password" error={errors.password?.message}>
        <PasswordInput id="login-password" placeholder="Password" autoComplete="current-password" registration={register('password')} />
      </Field>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-muted-foreground">Session stays active for 7 days</span>
        <button type="button" onClick={onForgot} className="font-semibold text-primary hover:underline">
          Forgot password?
        </button>
      </div>
      <FormError message={error} />
      <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 w-full rounded-xl">
        Sign in to workspace
        <ArrowRight />
      </Button>
    </form>
  )
}

export function RegisterForm() {
  const { register: registerAccount } = useSession()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '', phone: '', email: '', password: '', confirmPassword: '',
      businessName: '', businessGstin: '', businessStateCode: '27',
    },
  })

  const onSubmit = async (v: RegisterValues) => {
    setError(null)
    try {
      await registerAccount({
        name: v.name.trim(),
        email: v.email,
        password: v.password,
        ...(v.phone.trim() ? { phone: v.phone.trim() } : {}),
        businessName: v.businessName.trim(),
        ...(v.businessGstin.trim() ? { businessGstin: v.businessGstin.trim().toUpperCase() } : {}),
        ...(v.businessStateCode ? { businessStateCode: v.businessStateCode } : {}),
      })
    } catch (err) {
      setError(formError(err, 'Registration failed. Please try again.'))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-3">
      <Field label="Full name *" htmlFor="reg-name" error={errors.name?.message}>
        <Input id="reg-name" autoComplete="name" placeholder="Full name" className="h-11 w-full" {...register('name')} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Email address *" htmlFor="reg-email" error={errors.email?.message}>
          <Input id="reg-email" type="email" autoComplete="email" placeholder="Email address" className="h-11 w-full" {...register('email')} />
        </Field>
        <Field label="Phone" htmlFor="reg-phone">
          <Input id="reg-phone" type="tel" autoComplete="tel" placeholder="Phone number" className={`h-11 w-full font-mono`} {...register('phone')} />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Password *" htmlFor="reg-password" error={errors.password?.message}>
          <PasswordInput id="reg-password" placeholder="Password" autoComplete="new-password" registration={register('password')} />
        </Field>
        <Field label="Confirm password *" htmlFor="reg-confirm" error={errors.confirmPassword?.message}>
          <Input id="reg-confirm" type="password" autoComplete="new-password" placeholder="Confirm password" className="h-11 w-full" {...register('confirmPassword')} />
        </Field>
      </div>
      <Field label="Business name *" htmlFor="reg-biz-name" error={errors.businessName?.message}>
        <Input id="reg-biz-name" autoComplete="organization" placeholder="Business name" className="h-11 w-full" {...register('businessName')} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="GSTIN" htmlFor="reg-biz-gstin">
          <Input id="reg-biz-gstin" maxLength={15} placeholder="GSTIN (optional)" className={`h-11 w-full font-mono uppercase`} {...register('businessGstin')} />
        </Field>
        <Field label="State code" htmlFor="reg-biz-state">
          <FormSelect name="businessStateCode" control={control} id="reg-biz-state" options={INDIAN_STATES.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` }))} />
        </Field>
      </div>
      <FormError message={error} />
      <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 w-full rounded-xl">
        Create account
        <ArrowRight />
      </Button>
    </form>
  )
}

export function VerifyForm({
  onVerify,
}: {
  onVerify: (input: string | { otp: string; email: string }) => Promise<void>
}) {
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VerifyValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: { email: '', token: '' },
  })

  const isOtp = /^[0-9]{8}$/.test((watch('token') ?? '').replace(/[\s-]/g, ''))

  const onSubmit = async (v: VerifyValues) => {
    setError(null)
    try {
      const digits = v.token.replace(/[\s-]/g, '')
      await onVerify(/^[0-9]{8}$/.test(digits) ? { otp: digits, email: v.email } : v.token)
    } catch (err) {
      setError(formError(err, 'Email verification failed.'))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-3">
      <Field label="8-digit OTP or verification token *" htmlFor="verify-token" error={errors.token?.message}>
        <Input id="verify-token" placeholder="8-digit code or verification token" className={`h-11 w-full font-mono`} {...register('token')} />
      </Field>
      {isOtp && (
        <Field label="Email address *" htmlFor="verify-email" error={errors.email?.message}>
          <Input id="verify-email" type="email" autoComplete="email" placeholder="you@agency.com" className="h-11 w-full" {...register('email')} />
        </Field>
      )}
      <FormError message={error} />
      <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 w-full rounded-xl">
        Verify email
        <ArrowRight />
      </Button>
    </form>
  )
}
