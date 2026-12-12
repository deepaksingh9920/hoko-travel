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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Account Profile
          </h1>
          <p className="text-xs text-slate-500">
            Manage your personal account details and email verification
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
        >
          Sign Out
        </button>
      </div>

      {error && <ErrorBanner message={error} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Email (Read-Only in V1)
              </label>
              <input
                type="email"
                disabled
                value={profile?.email ?? ''}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Last Login
              </label>
              <input
                type="text"
                disabled
                value={formatDate(profile?.lastLoginAt)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Update Profile'}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-2 text-sm font-semibold text-slate-900">
          Email Verification
        </h2>
        {profile?.emailVerifiedAt ? (
          <p className="text-xs text-emerald-700">
            Verified on {formatDate(profile.emailVerifiedAt)}.
          </p>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-amber-800">
              Verification pending. Automated email delivery is not configured
              in V1; generate a verification token below and confirm it.
            </p>
            <button
              type="button"
              disabled={verifying}
              onClick={() => void handleRequestVerification()}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Generate Verification Token
            </button>
            {verifyInfo && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700">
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
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={verifying}
                className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white"
              >
                Verify
              </button>
            </form>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
        <strong>Security & Credentials Note:</strong> Email change and password
        change endpoints are not exposed by the V1 backend API yet.
      </section>
    </div>
  );
}
