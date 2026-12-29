import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { Plane } from 'lucide-react'
import { ApiError, api } from '@/lib/api'
import { useSession } from '@/lib/session/session'
import { ThemeTools } from '@/app/ThemeTools'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LoginForm, RegisterForm, VerifyForm } from '../components/auth-forms'
import { ForgotPasswordForm, ResetPasswordForm } from '../components/recovery-forms'
import { FormError } from '@/pages/fields'

type Mode = 'login' | 'register' | 'verify' | 'forgot' | 'reset'

const MODE_COPY: Record<Mode, { title: string; subtitle: string }> = {
  login: { title: 'Sign in', subtitle: 'Back to your counter — bookings, invoices, collections.' },
  register: { title: 'Set up your agency', subtitle: 'Create your account and start your 15-day free trial.' },
  verify: { title: 'Verify your email', subtitle: 'Enter the 8-digit OTP or token from your email to activate the account.' },
  forgot: { title: 'Forgot your password?', subtitle: 'Enter your email and we will send you a reset link.' },
  reset: { title: 'Set a new password', subtitle: 'Choose a password you have not used before.' },
}

const MODES: Array<[Mode, string]> = [
  ['login', 'Sign In'],
  ['register', 'Start with free trial'],
]

export function AuthPage() {
  const { booting, user, notice, clearNotice, refreshMe } = useSession()
  const [searchParams, setSearchParams] = useSearchParams()
  const [mode, setMode] = useState<Mode>(() => {
    const m = searchParams.get('mode')
    return m === 'register' || m === 'verify' || m === 'forgot' ? m : 'login'
  })
  const [info, setInfo] = useState<string | null>(null)
  const [verifyError, setVerifyError] = useState<string | null>(null)
  const [resetToken, setResetToken] = useState<string | null>(null)
  const verifyHandled = useRef(false)
  const resetHandled = useRef(false)

  const selectMode = (m: Mode) => {
    setMode(m)
    setInfo(null)
    setVerifyError(null)
    setSearchParams(m === 'login' ? {} : { mode: m }, { replace: true })
  }

  const handleVerifyToken = useCallback(
    async (input: string | { otp: string; email: string }) => {
      const res = await api.confirmEmailVerification(input)
      if (user) await refreshMe()
      return `Email verified on ${new Date(res.emailVerifiedAt).toLocaleString('en-IN')}. You can sign in.`
    },
    [user, refreshMe],
  )

  const onVerify = async (input: string | { otp: string; email: string }) => {
    const message = await handleVerifyToken(input)
    setInfo(message)
    setMode('login')
    setSearchParams({}, { replace: true })
  }

  useEffect(() => {
    const token = searchParams.get('verifyToken')
    if (!token || verifyHandled.current) return
    verifyHandled.current = true
    setSearchParams({}, { replace: true })
    handleVerifyToken(token)
      .then((message) => {
        setInfo(message)
        setMode('login')
      })
      .catch((err: unknown) =>
        setVerifyError(err instanceof ApiError ? err.message : 'Email verification failed.'),
      )
  }, [searchParams, handleVerifyToken, setSearchParams])

  useEffect(() => {
    const token = searchParams.get('resetToken')
    if (!token || resetHandled.current) return
    resetHandled.current = true
    setResetToken(token)
    setMode('reset')
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams])

  if (booting) {
    return (
      <div aria-busy="true" className="flex min-h-dvh items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">Loading Hoko Travel…</p>
      </div>
    )
  }

  if (user) {
    const verifyToken = searchParams.get('verifyToken')
    const target = verifyToken
      ? `/dashboard?verifyToken=${encodeURIComponent(verifyToken)}`
      : '/dashboard'
    return <Navigate to={target} replace />
  }

  const copy = MODE_COPY[mode]

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto grid min-h-dvh max-w-[1400px] lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative flex flex-col gap-4 border-b border-border px-5 py-5 sm:px-8 sm:py-6 lg:justify-between lg:gap-0 lg:border-b-0 lg:border-r lg:px-14 lg:py-12">
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,color-mix(in_oklch,var(--foreground)_4%,transparent)_1px,transparent_1px)] bg-[size:100%_40px]" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Plane className="size-5" />
              </span>
              <div className="leading-tight">
                <p className="font-display text-lg font-bold tracking-tight">Hoko Travel</p>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Billing for Travel Agents</p>
              </div>
            </div>
            <div className="lg:hidden">
              <ThemeTools />
            </div>
          </div>

          <div className="max-w-xl lg:py-0">
            <p className="hidden font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-primary sm:block">For travel agencies</p>
            <p className="font-display text-[1.75rem] font-bold leading-[0.95] tracking-tight text-balance sm:mt-3 sm:text-5xl xl:text-6xl">
              <span>Travel billing,</span>{' '}
              <span className="text-primary sm:block">made simple.</span>
            </p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:mt-4 sm:text-base">
              Bookings, invoices, and receipts in one counter.
            </p>
          </div>

          <div className="hidden items-center gap-3 font-mono text-xs text-muted-foreground lg:flex">
            <span>Bookings · Invoices · Receipts</span>
          </div>
        </section>

        <main className="flex items-start justify-center px-5 py-6 sm:px-8 sm:py-8 lg:items-center lg:px-14 lg:py-10">
          <div className="w-full max-w-[460px]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Workspace access</p>
                <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">{copy.title}</h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{copy.subtitle}</p>
              </div>
              <div className="hidden lg:block">
                <ThemeTools forceSwatches />
              </div>
            </div>

            {notice && (
              <div role="alert" className="mt-6 flex items-start justify-between gap-3 rounded-xl border border-amber-600/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                <span>{notice}</span>
                <button type="button" aria-label="Dismiss notice" onClick={clearNotice} className="shrink-0 font-bold">×</button>
              </div>
            )}
            {info && (
              <div role="status" className="mt-6 rounded-xl border border-emerald-600/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {info}
              </div>
            )}
            <div className="mt-4">
              <FormError message={verifyError} />
            </div>

            <div className="mt-6 border-t border-border pt-5 sm:mt-8 sm:pt-6">
              <Tabs value={mode} onValueChange={(v) => selectMode(v as Mode)}>
                <TabsList variant="line" aria-label="Sign in options" className="mb-5 flex h-auto w-full flex-wrap justify-start gap-2 rounded-none bg-transparent p-0 sm:mb-6">
                  {MODES.map(([key, label]) => (
                    <TabsTrigger key={key} value={key} className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl border-0 px-3 text-sm font-medium text-muted-foreground shadow-none after:hidden hover:bg-muted hover:text-foreground data-[state=active]:bg-primary/10 data-[state=active]:font-semibold data-[state=active]:text-primary">{label}</TabsTrigger>
                  ))}
                </TabsList>
                {mode === 'login' && <LoginForm onForgot={() => selectMode('forgot')} />}
                {mode === 'register' && <RegisterForm />}
                {mode === 'verify' && <VerifyForm onVerify={onVerify} />}
                {mode === 'forgot' && <ForgotPasswordForm onBack={() => selectMode('login')} />}
                {mode === 'reset' && <ResetPasswordForm token={resetToken ?? ''} onDone={() => selectMode('login')} />}
              </Tabs>
            </div>

            <div className="mt-6 rounded-2xl border border-border bg-card px-4 py-3.5">
              <p className="text-xs leading-relaxed text-muted-foreground">Customer data stays inside your workspace.</p>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium">
                <Link to="/privacy" className="text-primary hover:underline">Privacy</Link>
                <Link to="/terms" className="text-primary hover:underline">Terms and conditions</Link>
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
