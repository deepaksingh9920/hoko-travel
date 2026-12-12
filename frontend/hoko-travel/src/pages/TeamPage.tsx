import { useEffect, useState } from 'react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
} from '../components/ui/FeedbackStates';
import { RoleBadge } from '../components/ui/StatusBadge';
import { ApiError, api } from '../lib/api';
import { formatDate } from '../lib/format';
import type { MembershipItem, MembershipRole } from '../lib/types';

interface TeamPageProps {
  role: MembershipRole;
  currentUserId: string;
  writeAllowed: boolean;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export function TeamPage({
  role,
  currentUserId,
  writeAllowed,
  onNotify,
}: TeamPageProps) {
  const [members, setMembers] = useState<MembershipItem[]>([]);
  const [loading, setLoading] = useState(role === 'OWNER');
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [inviteRole, setInviteRole] = useState<MembershipRole>('STAFF');
  const [inviting, setInviting] = useState(false);

  const [removingMember, setRemovingMember] = useState<MembershipItem | null>(
    null,
  );
  const [busyRemove, setBusyRemove] = useState(false);

  useEffect(() => {
    if (role !== 'OWNER') {
      return;
    }

    let active = true;
    api
      .listMembers()
      .then((res) => {
        if (!active) return;
        setMembers(res);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : 'Failed to load team members',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [role, refreshTick]);

  if (role !== 'OWNER') {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <strong>Access Restricted:</strong> Only business <strong>OWNER</strong>{' '}
        accounts can manage team members and roles.
      </div>
    );
  }

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    setError(null);
    try {
      await api.inviteMember({
        email: email.trim(),
        ...(name.trim() ? { name: name.trim() } : {}),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        role: inviteRole,
      });
      setEmail('');
      setName('');
      setPhone('');
      onNotify('success', 'Team member added to business.');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to invite member';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setInviting(false);
    }
  };

  const handleRoleChange = async (
    member: MembershipItem,
    nextRole: MembershipRole,
  ) => {
    setError(null);
    try {
      await api.updateMemberRole(member.id, nextRole);
      onNotify('success', `Updated ${member.user.name}'s role to ${nextRole}.`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to update role';
      setError(msg);
      onNotify('error', msg);
    }
  };

  const confirmRemove = async () => {
    if (!removingMember) return;
    setBusyRemove(true);
    try {
      await api.removeMember(removingMember.id);
      onNotify('success', `${removingMember.user.name} removed from team.`);
      setRemovingMember(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to remove member';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setBusyRemove(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Team Management</h1>
        <p className="text-xs text-slate-500">
          Invite staff or co-owners and manage active memberships.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Invite Team Member
        </h2>
        <form
          onSubmit={handleInvite}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
        >
          <input
            type="email"
            required
            disabled={!writeAllowed}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address *"
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="text"
            disabled={!writeAllowed}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name (if new user)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="tel"
            disabled={!writeAllowed}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (optional)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <select
            disabled={!writeAllowed}
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as MembershipRole)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="STAFF">STAFF</option>
            <option value="OWNER">OWNER</option>
          </select>
          <button
            type="submit"
            disabled={inviting || !writeAllowed}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {inviting ? 'Inviting...' : 'Invite Member'}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Active Members ({members.length})
        </h2>
        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : members.length === 0 ? (
          <EmptyState
            title="No team members"
            description="Invite staff members using the form above."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {m.user.name}
                    </span>
                    <RoleBadge role={m.role} />
                    {m.user.id === currentUserId && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                        You
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-slate-500">
                    {m.user.email} · {m.user.phone || 'No phone'} · Joined{' '}
                    {formatDate(m.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Role for ${m.user.name}`}
                    disabled={!writeAllowed}
                    value={m.role}
                    onChange={(e) =>
                      void handleRoleChange(m, e.target.value as MembershipRole)
                    }
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                  >
                    <option value="STAFF">STAFF</option>
                    <option value="OWNER">OWNER</option>
                  </select>
                  <button
                    type="button"
                    disabled={!writeAllowed}
                    onClick={() => setRemovingMember(m)}
                    className="rounded-lg border border-rose-200 px-2.5 py-1 text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(removingMember)}
        title="Remove Team Member"
        description={`Remove ${removingMember?.user.name} (${removingMember?.user.email}) from this business? Their active session access to this business will be cleared.`}
        confirmLabel="Remove Member"
        tone="danger"
        busy={busyRemove}
        onConfirm={() => void confirmRemove()}
        onCancel={() => setRemovingMember(null)}
      />
    </div>
  );
}
