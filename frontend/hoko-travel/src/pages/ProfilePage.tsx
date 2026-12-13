import { useEffect, useState } from 'react';
import { ErrorBanner, LoadingSkeleton } from '../components/ui/FeedbackStates';
import { ApiError, api } from '../lib/api';
import { formatDate } from '../lib/format';
import type { UserProfile } from '../lib/types';

interface ProfilePageProps {
  onProfileUpdated: (user: UserProfile) => void;
  onLogout: () => void;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export function ProfilePage({
  onProfileUpdated,
  onLogout,
  onNotify,
}: ProfilePageProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [verifyInfo, setVerifyInfo] = useState<string | null>(null);
  const [verifyToken, setVerifyToken] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getProfile()
      .then((u) => {
        if (!active) return;
        setProfile(u);
        setName(u.name);
        setPhone(u.phone ?? '');
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : 'Failed to load profile',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <LoadingSkeleton rows={3} />;
  }

  if (error && !profile) {
    return <ErrorBanner message={error} />;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateProfile({
        name: name.trim(),
        phone: phone.trim() ? phone.trim() : null,
      });
      setProfile(updated);
      onProfileUpdated(updated);
      onNotify('success', 'Profile updated.');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to update profile';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleRequestVerification = async () => {
    setError(null);
    setVerifying(true);
    try {
      const res = await api.requestEmailVerification();
      if (res.alreadyVerified) {
        setVerifyInfo('Email is already verified.');
      } else {
        setVerifyInfo(
          `${res.note ?? ''}${
            res.devVerificationToken
              ? ` Dev token: ${res.devVerificationToken}`
              : ''
          }`,
        );
        if (res.devVerificationToken) {
          setVerifyToken(res.devVerificationToken);
        }
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to request verification',
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleConfirmVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    setError(null);
    try {
      const res = await api.confirmEmailVerification(verifyToken);
      const refreshed = await api.getProfile();
      setProfile(refreshed);
      onProfileUpdated(refreshed);
      setVerifyToken('');
      setVerifyInfo(
        `Email verified on ${formatDate(res.emailVerifiedAt)}.`,
      );
      onNotify('success', 'Email address verified.');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to confirm verification token',
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="animate-enter space-y-5">
      <section className="page-hero p-5 sm:p-6">
        <div className="relative z-10">
          <p className="section-kicker mb-1.5">Account</p>
          <h2 className="page-title">Your profile</h2>
          <p className="mt-2 text-[13px] leading-6 text-muted">Manage your name, contact details, and email verification.</p>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Manage your personal account details and email verification
        </p>
        <button
          type="button"
          onClick={onLogout}
          className="hk-btn hk-btn-sm hk-btn-danger"
        >
          Sign Out
        </button>
      </div>

      {error && <ErrorBanner message={error} />}

      <section className="hk-card p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="hk-input"
              />
            </div>
            <div>
              <label className="field-label">
                Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="hk-input num"
              />
            </div>
            <div>
              <label className="field-label">
                Email (Read-Only in V1)
              </label>
              <input
                type="email"
                disabled
                value={profile?.email ?? ''}
                className="hk-input"
              />
            </div>
            <div>
              <label className="field-label">
                Last Login
              </label>
              <input
                type="text"
                disabled
                value={formatDate(profile?.lastLoginAt)}
                className="hk-input"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="hk-btn hk-btn-md hk-btn-primary"
          >
            {saving ? 'Saving...' : 'Update Profile'}
          </button>
        </form>
      </section>

      <section className="hk-card p-6">
        <h2 className="mb-2 text-[14px] font-extrabold text-text">
          Email Verification
        </h2>
        {profile?.emailVerifiedAt ? (
          <p className="text-xs font-semibold text-success">
            Verified on {formatDate(profile.emailVerifiedAt)}.
          </p>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-warning">
              Verification pending. Automated email delivery is not configured
              in V1; generate a verification token below and confirm it.
            </p>
            <button
              type="button"
              disabled={verifying}
              onClick={() => void handleRequestVerification()}
              className="hk-btn hk-btn-sm hk-btn-outline"
            >
              Generate Verification Token
            </button>
            {verifyInfo && (
              <div className="rounded-[var(--radius-ctrl)] border border-border bg-surface-2 p-3 text-xs text-text-2">
                {verifyInfo}
              </div>
            )}
            <form onSubmit={handleConfirmVerification} className="flex gap-2">
              <input
                type="text"
                required
                value={verifyToken}
                onChange={(e) => setVerifyToken(e.target.value)}
                placeholder="Paste verification token..."
                className="hk-input-sm num flex-1"
              />
              <button
                type="submit"
                disabled={verifying}
                className="hk-btn hk-btn-sm hk-btn-primary"
              >
                Verify
              </button>
            </form>
          </div>
        )}
      </section>

      <section className="rounded-[var(--radius-card)] border border-border bg-surface-2/60 p-4 text-xs text-muted">
        <strong>Security &amp; Credentials Note:</strong> Email change and
        password change endpoints are not exposed by the V1 backend API yet.
      </section>
    </div>
  );
}
