import { useState } from 'react';
import { ApiError, api } from '../lib/api';
import { INDIAN_STATES } from '../lib/format';
import type { AuthResponse } from '../lib/types';

interface AuthPageProps {
  sessionNotice?: string | null;
  onAuthenticated: (auth: AuthResponse) => void;
}

export function AuthPage({ sessionNotice, onAuthenticated }: AuthPageProps) {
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
                    ...(businessStateCode
                      ? { businessStateCode }
                      : {}),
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
    <div className="mx-auto mt-8 max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Hoko Travel</h1>
          <p className="text-xs text-slate-500">
            Travel Agency Billing, GST Invoicing & Payment Management
          </p>
        </div>
        {import.meta.env.DEV && (
          <button
            type="button"
            onClick={fillDemoUser}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Fill Dev Seed
          </button>
        )}
      </div>

      {sessionNotice && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {sessionNotice}
        </div>
      )}

      <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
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
            className={`rounded-lg py-1.5 text-xs font-semibold transition ${
              mode === key
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
        >
          {error}
        </div>
      )}
      {info && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          {info}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === 'verify' ? (
          <>
            <p className="text-xs text-slate-600">
              Enter the verification token issued when registering or requesting
              email verification. Automated email delivery is pending integration
              in V1.
            </p>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Verification Token *
              </label>
              <input
                type="text"
                required
                value={verifyToken}
                onChange={(e) => setVerifyToken(e.target.value)}
                placeholder="ht_verify_..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </>
        ) : (
          <>
            {mode === 'register' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+919876543210"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@agency.in"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div
              className={
                mode === 'register' ? 'grid gap-3 sm:grid-cols-2' : undefined
              }
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Confirm Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}
            </div>

            {mode === 'login' && (
              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-slate-400">
                  Session expires automatically after 7 days
                </span>
                <button
                  type="button"
                  onClick={() => setShowUnavailableNotice((v) => !v)}
                  className="font-medium text-slate-600 underline hover:text-slate-900"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {mode === 'login' && showUnavailableNotice && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                Password reset / forgot password is not yet supported by the V1
                backend API (email delivery integration is pending). Contact your
                agency administrator if needed.
              </div>
            )}

            {mode === 'register' && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-semibold text-slate-700">
                  Optional: Set Up Agency Now (or complete in onboarding step)
                </p>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Travel Agency Name"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={businessGstin}
                      onChange={(e) => setBusinessGstin(e.target.value)}
                      placeholder="GSTIN (optional, 15 chars)"
                      maxLength={15}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm uppercase"
                    />
                    <select
                      value={businessStateCode}
                      onChange={(e) => setBusinessStateCode(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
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
          className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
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
  );
}
