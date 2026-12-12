import { useState } from 'react';
import { ApiError, api } from '../lib/api';
import { INDIAN_STATES } from '../lib/format';
import type { AuthResponse } from '../lib/types';

interface AuthPageProps {
  sessionNotice?: string | null;
  healthText?: string;
  healthOk?: boolean | null;
  onAuthenticated: (auth: AuthResponse) => void;
}

export function AuthPage({
  sessionNotice,
  healthText,
  healthOk,
  onAuthenticated,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'verify'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessGstin, setBusinessGstin] = useState('');
  const [businessStateCode, setBusinessStateCode] = useState('27');
  const [verifyToken, setVerifyToken] = useState('');
  const [showUnavailableNotice, setShowUnavailableNotice] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setInfo(null);

    if (mode === 'register') {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Password and Confirm Password do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'verify') {
        const res = await api.confirmEmailVerification(verifyToken);
        setInfo(
          `Email verified on ${new Date(res.emailVerifiedAt).toLocaleString('en-IN')}. You can now sign in.`,
        );
        setMode('login');
        return;
      }

      const result =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({
              name,
              email,
              password,
              ...(phone.trim() ? { phone: phone.trim() } : {}),
              ...(businessName.trim()
                ? {
                    businessName: businessName.trim(),
                    ...(businessGstin.trim()
                      ? { businessGstin: businessGstin.trim().toUpperCase() }
                      : {}),
                    ...(businessStateCode ? { businessStateCode } : {}),
                  }
                : {}),
            });

      onAuthenticated(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoUser = () => {
    setMode('login');
    setEmail('owner@hoko-demo.local');
    setPassword('DemoPass@123');
    setError(null);
    setInfo(null);
  };

  return (
    <div className="flex min-h-dvh bg-bg text-text">
      {/* Left Hero Brand Panel */}
      <aside className="auth-hero-gradient relative hidden flex-[1.2] flex-col justify-between overflow-hidden p-12 text-white min-[822px]:flex">
        <div className="auth-dot-grid pointer-events-none absolute inset-0" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-white text-primary shadow-sm">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
            >
              <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
            </svg>
          </div>
          <span className="font-display text-lg font-bold tracking-[-0.02em]">
            Hoko Travel
          </span>
        </div>

        <div className="relative z-10 max-w-xl">
          <h2 className="font-display text-[44px] leading-[1.08] font-extrabold tracking-[-0.03em]">
            Crisp GST billing &amp;{' '}
            <span className="text-amber-200">collections</span> for travel
            agencies.
          </h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/85">
            Manage clients, trips, travellers, flights, visas, proforma to tax
            invoice conversions, and numbered receipts in one multi-tenant
            workspace.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/14 bg-white/8 px-4 py-1.5 text-xs font-semibold backdrop-blur-[4px]">
            <span
              className={`h-2 w-2 rounded-full ${
                healthOk === true
                  ? 'bg-emerald-300'
                  : healthOk === false
                    ? 'bg-rose-300'
                    : 'bg-white/60'
              }`}
            />
            <span>{healthText || 'PostgreSQL RLS · INR Paise Precision'}</span>
          </div>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="flex flex-1 items-center justify-center p-5 sm:p-10">
        <div className="animate-enter hk-card w-full max-w-[460px] p-7 shadow-[var(--shadow-md)]">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-xl font-bold tracking-[-0.02em] text-text">
                {mode === 'login'
                  ? 'Welcome back'
                  : mode === 'register'
                    ? 'Create your agency'
                    : 'Verify email'}
              </h1>
              <p className="mt-0.5 text-xs text-muted">
                Hoko Travel Billing &amp; Operations Console
              </p>
            </div>
            {import.meta.env.DEV && (
              <button
                type="button"
                onClick={fillDemoUser}
                className="hk-btn hk-btn-sm hk-btn-outline"
              >
                Fill Dev Seed
              </button>
            )}
          </div>

          {sessionNotice && (
            <div className="mb-4 rounded-[var(--radius-ctrl)] border border-border bg-warning-soft px-3.5 py-2.5 text-xs font-semibold text-warning">
              {sessionNotice}
            </div>
          )}

          <div className="mb-5 grid grid-cols-3 gap-1 rounded-[var(--radius-card)] border border-border bg-surface-2 p-1">
            {(
              [
                ['login', 'Sign In'],
                ['register', 'Register'],
                ['verify', 'Verify Email'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMode(key);
                  setError(null);
                  setInfo(null);
                  setShowUnavailableNotice(false);
                }}
                className={`rounded-[9px] py-1.5 text-xs transition-all ${
                  mode === key
                    ? 'bg-primary-soft font-bold text-primary'
                    : 'font-semibold text-muted hover:text-text'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-[var(--radius-ctrl)] border border-border bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger"
            >
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 rounded-[var(--radius-ctrl)] border border-border bg-success-soft px-3.5 py-2.5 text-xs font-semibold text-success">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'verify' ? (
              <>
                <p className="text-xs leading-relaxed text-muted">
                  Enter the verification token issued when registering or
                  requesting email verification. Automated email delivery is
                  pending integration in V1.
                </p>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-2">
                    Verification Token *
                  </label>
                  <input
                    type="text"
                    required
                    value={verifyToken}
                    onChange={(e) => setVerifyToken(e.target.value)}
                    placeholder="ht_verify_..."
                    className="hk-input num"
                  />
                </div>
              </>
            ) : (
              <>
                {mode === 'register' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-text-2">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Sharma"
                        className="hk-input"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-text-2">
                        Phone
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+919876543210"
                        className="hk-input num"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@agency.in"
                    className="hk-input"
                  />
                </div>

                <div
                  className={
                    mode === 'register' ? 'grid gap-3 sm:grid-cols-2' : undefined
                  }
                >
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-text-2">
                      Password *
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="hk-input"
                    />
                  </div>

                  {mode === 'register' && (
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-text-2">
                        Confirm Password *
                      </label>
                      <input
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="hk-input"
                      />
                    </div>
                  )}
                </div>

                {mode === 'login' && (
                  <div className="flex items-center justify-between pt-0.5 text-xs">
                    <span className="text-faint">
                      Server session valid for 7 days
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowUnavailableNotice((v) => !v)}
                      className="font-semibold text-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {mode === 'login' && showUnavailableNotice && (
                  <div className="rounded-[var(--radius-ctrl)] border border-border bg-surface-2 px-3.5 py-2.5 text-xs text-muted">
                    Password reset / forgot password is not yet supported by the
                    V1 backend API (email delivery integration is pending).
                    Contact your agency administrator if needed.
                  </div>
                )}

                {mode === 'register' && (
                  <div className="rounded-[var(--radius-ctrl)] border border-border bg-surface-2/70 p-3.5">
                    <p className="mb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-faint">
                      Optional: Set Up Agency Now
                    </p>
                    <div className="space-y-2.5">
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Travel Agency Name"
                        className="hk-input"
                      />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={businessGstin}
                          onChange={(e) => setBusinessGstin(e.target.value)}
                          placeholder="GSTIN (optional)"
                          maxLength={15}
                          className="hk-input num uppercase"
                        />
                        <select
                          value={businessStateCode}
                          onChange={(e) => setBusinessStateCode(e.target.value)}
                          className="hk-input"
                        >
                          {INDIAN_STATES.map((st) => (
                            <option key={st.code} value={st.code}>
                              {st.code} — {st.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="hk-btn hk-btn-lg hk-btn-primary w-full"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : 'Verify Email Token'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
