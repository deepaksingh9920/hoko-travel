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

export function AuthPage({ sessionNotice, healthText, healthOk, onAuthenticated }: AuthPageProps) {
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
      if (password.length < 8) { setError('Password must be at least 8 characters long.'); return; }
      if (password !== confirmPassword) { setError('Password and Confirm Password do not match.'); return; }
    }
    setLoading(true);
    try {
      if (mode === 'verify') {
        const res = await api.confirmEmailVerification(verifyToken);
        setInfo(`Email verified on ${new Date(res.emailVerifiedAt).toLocaleString('en-IN')}. You can now sign in.`);
        setMode('login');
        return;
      }
      const result = mode === 'login'
        ? await api.login({ email, password })
        : await api.register({
            name, email, password,
            ...(phone.trim() ? { phone: phone.trim() } : {}),
            ...(businessName.trim() ? {
              businessName: businessName.trim(),
              ...(businessGstin.trim() ? { businessGstin: businessGstin.trim().toUpperCase() } : {}),
              ...(businessStateCode ? { businessStateCode } : {}),
            } : {}),
          });
      onAuthenticated(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Authentication failed');
    } finally { setLoading(false); }
  };

  const fillDemoUser = () => { setMode('login'); setEmail('owner@hoko-demo.local'); setPassword('DemoPass@123'); setError(null); setInfo(null); };

  return (
    <div className="flex min-h-dvh bg-bg text-text">
      <aside className="auth-hero-gradient relative hidden min-[980px]:flex min-[980px]:w-[52%] flex-col justify-between overflow-hidden p-12 xl:p-16 text-white">
        <div className="auth-dot-grid pointer-events-none absolute inset-0" />
        <div className="auth-orbit -right-24 -top-24 h-72 w-72" />
        <div className="auth-orbit right-24 top-40 h-28 w-28" />
        <div className="auth-orbit -left-10 bottom-28 h-44 w-44" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-white text-primary shadow-[0_10px_30px_rgba(0,0,0,0.18)]">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" /></svg>
          </div>
          <div>
            <div className="font-display text-xl font-bold tracking-[-0.02em]">Hoko Travel</div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65">Agency Console</div>
          </div>
        </div>
        <div className="relative z-10 max-w-xl">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white/85 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-200" />Built for Indian travel agencies
          </p>
          <h2 className="font-display text-[48px] xl:text-[56px] leading-[1.04] font-extrabold tracking-[-0.04em]">
            Bookings, GST billing,
            <span className="block text-amber-200">collections. In one place.</span>
          </h2>
          <p className="mt-6 max-w-lg text-[15px] leading-7 text-white/82">Run your travel business with clarity: track trips, raise proforma &amp; tax invoices, record receipts, and know exactly what is due.</p>
          <div className="mt-10 grid gap-3 sm:grid-cols-3 max-w-lg">
            {[{k:'GST-ready',v:'Proforma to tax invoice'},{k:'Paise-accurate',v:'Clean payment tracking'},{k:'Multi-agency',v:'One login, many businesses'}].map((item) => (
              <div key={item.k} className="rounded-2xl border border-white/12 bg-white/8 p-4 backdrop-blur-[2px]">
                <div className="text-[12px] font-extrabold tracking-[-0.01em] text-white">{item.k}</div>
                <div className="mt-1 text-[11px] leading-5 text-white/70">{item.v}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/14 bg-black/10 px-4 py-2 text-xs font-semibold text-white/90 backdrop-blur-sm">
            <span className={`h-2 w-2 rounded-full ${healthOk === true ? 'bg-emerald-300' : healthOk === false ? 'bg-rose-300' : 'bg-white/60'}`} />
            <span>{healthText || 'Checking system status...'}</span>
          </div>
          <span className="text-[11px] text-white/55">Secure workspace • INR • PostgreSQL</span>
        </div>
      </aside>

      <main className="relative flex flex-1 items-center justify-center p-5 sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute inset-0 overflow-hidden min-[980px]:hidden">
          <div className="absolute -top-24 -right-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute bottom-0 -left-16 h-56 w-56 rounded-full bg-accent/10 blur-3xl" />
        </div>
        <div className="animate-enter relative w-full max-w-[500px]">
          <div className="mb-6 flex items-center gap-3 min-[980px]:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" /></svg>
            </div>
            <div>
              <div className="font-display text-lg font-bold tracking-[-0.02em] text-text">Hoko Travel</div>
              <div className="text-[11px] text-muted">Billing &amp; operations for travel agencies</div>
            </div>
          </div>
          <div className="hk-card p-7 sm:p-8 shadow-[var(--shadow-lg)]">
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <p className="section-kicker mb-2">Secure sign in</p>
                <h1 className="font-display text-[28px] leading-tight font-extrabold tracking-[-0.03em] text-text">
                  {mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Set up your agency' : 'Verify your email'}
                </h1>
                <p className="mt-2 text-[13px] leading-6 text-muted">
                  {mode === 'login' ? 'Sign in to manage bookings, invoices, and collections.' : mode === 'register' ? 'Create your account and start your 15-day free trial.' : 'Confirm your email token to activate your account.'}
                </p>
              </div>
              {import.meta.env.DEV && <button type="button" onClick={fillDemoUser} className="hk-btn hk-btn-sm hk-btn-outline shrink-0">Use demo</button>}
            </div>

            {sessionNotice && <div className="mb-4 rounded-[var(--radius-ctrl)] border border-border bg-warning-soft px-3.5 py-3 text-xs font-semibold text-warning">{sessionNotice}</div>}

            <div className="mb-5 grid grid-cols-3 gap-1 rounded-[14px] border border-border bg-surface-2 p-1">
              {([['login', 'Sign In'], ['register', 'Register'], ['verify', 'Verify']] as const).map(([key, label]) => (
                <button key={key} type="button" onClick={() => { setMode(key); setError(null); setInfo(null); setShowUnavailableNotice(false); }}
                  className={`rounded-[10px] py-2 text-xs transition-all ${mode === key ? 'bg-surface font-bold text-text shadow-[var(--shadow-sm)]' : 'font-semibold text-muted hover:text-text'}`}>{label}</button>
              ))}
            </div>

            {error && <div role="alert" className="mb-4 rounded-[var(--radius-ctrl)] border border-danger/15 bg-danger-soft px-3.5 py-3 text-xs font-semibold text-danger">{error}</div>}
            {info && <div className="mb-4 rounded-[var(--radius-ctrl)] border border-success/15 bg-success-soft px-3.5 py-3 text-xs font-semibold text-success">{info}</div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'verify' ? (
                <>
                  <p className="text-xs leading-6 text-muted">Paste the verification token from your email. Opening the link in the email verifies your address automatically.</p>
                  <div><label className="field-label">Verification token *</label><input type="text" required value={verifyToken} onChange={(e) => setVerifyToken(e.target.value)} placeholder="ht_verify_..." className="hk-input num" /></div>
                </>
              ) : (
                <>
                  {mode === 'register' && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div><label className="field-label">Full name *</label><input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Aarav Sharma" className="hk-input" /></div>
                      <div><label className="field-label">Phone</label><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+919876543210" className="hk-input num" /></div>
                    </div>
                  )}
                  <div><label className="field-label">Email address *</label><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@agency.in" className="hk-input" /></div>
                  <div className={mode === 'register' ? 'grid gap-3 sm:grid-cols-2' : undefined}>
                    <div><label className="field-label">Password *</label><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" className="hk-input" /></div>
                    {mode === 'register' && <div><label className="field-label">Confirm password *</label><input type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" className="hk-input" /></div>}
                  </div>
                  {mode === 'login' && (
                    <div className="flex items-center justify-between pt-0.5 text-xs">
                      <span className="text-faint">Session stays active for 7 days</span>
                      <button type="button" onClick={() => setShowUnavailableNotice((v) => !v)} className="font-semibold text-primary hover:text-primary-hover">Forgot password?</button>
                    </div>
                  )}
                  {mode === 'login' && showUnavailableNotice && <div className="rounded-[var(--radius-ctrl)] border border-border bg-surface-2 px-3.5 py-3 text-xs leading-5 text-muted">Password reset is not available in V1 yet. Contact your agency administrator.</div>}
                  {mode === 'register' && (
                    <div className="rounded-[14px] border border-border bg-surface-2/60 p-4">
                      <p className="mb-3 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">Optional agency setup</p>
                      <div className="space-y-2.5">
                        <input type="text" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Travel agency name" className="hk-input" />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input type="text" value={businessGstin} onChange={(e) => setBusinessGstin(e.target.value)} placeholder="GSTIN (optional)" maxLength={15} className="hk-input num uppercase" />
                          <select value={businessStateCode} onChange={(e) => setBusinessStateCode(e.target.value)} className="hk-input">
                            {INDIAN_STATES.map((st) => (<option key={st.code} value={st.code}>{st.code} - {st.name}</option>))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
              <button type="submit" disabled={loading} className="hk-btn hk-btn-lg hk-btn-primary w-full shadow-[0_10px_24px_-10px_color-mix(in_srgb,var(--primary)_70%,transparent)]">
                {loading ? 'Please wait...' : mode === 'login' ? 'Sign in to workspace' : mode === 'register' ? 'Create account' : 'Verify email token'}
              </button>
            </form>
          </div>
          <p className="mt-5 text-center text-[11px] leading-5 text-muted">By continuing, you agree to use this workspace for authorised agency operations.</p>
        </div>
      </main>
    </div>
  );
}
