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
          err instanceof ApiError
            ? err.message
            : 'Failed to load team members',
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
      <div className="rounded-[var(--radius-card)] border border-border bg-warning-soft p-6 text-sm font-medium text-warning">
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
    <div className="animate-enter space-y-5">
      <section className="page-hero p-5 sm:p-6">
        <div className="relative z-10">
          <p className="section-kicker mb-1.5">Administration</p>
          <h2 className="page-title">Team</h2>
          <p className="mt-2 text-[13px] leading-6 text-muted">Invite staff, manage roles, and control access to this agency.</p>
        </div>
      </section>
      <p className="text-xs text-muted">
        Invite staff or co-owners and manage active memberships.
      </p>

      {error && <ErrorBanner message={error} />}

      <section className="hk-card p-6">
        <h2 className="mb-3 text-[14px] font-extrabold text-text">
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
            className="hk-input-sm"
          />
          <input
            type="text"
            disabled={!writeAllowed}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name (if new user)"
            className="hk-input-sm"
          />
          <input
            type="tel"
            disabled={!writeAllowed}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (optional)"
            className="hk-input-sm num"
          />
          <select
            disabled={!writeAllowed}
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as MembershipRole)}
            className="hk-input-sm"
          >
            <option value="STAFF">STAFF</option>
            <option value="OWNER">OWNER</option>
          </select>
          <button
            type="submit"
            disabled={inviting || !writeAllowed}
            className="hk-btn hk-btn-sm hk-btn-primary h-[36px]"
          >
            {inviting ? 'Inviting...' : 'Invite Member'}
          </button>
        </form>
      </section>

      <section className="hk-card">
        <div className="border-b border-border px-6 py-4">
          <h2 className="text-[14px] font-extrabold text-text">
            Active Members ({members.length})
          </h2>
        </div>
        {loading ? (
          <div className="p-4">
            <LoadingSkeleton rows={3} />
          </div>
        ) : members.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No team members"
              description="Invite staff members using the form above."
            />
          </div>
        ) : (
          <div className="divide-y divide-border px-6">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-text">
                      {m.user.name}
                    </span>
                    <RoleBadge role={m.role} />
                    {m.user.id === currentUserId && (
                      <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-bold text-muted">
                        You
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-muted">
                    {m.user.email} ·{' '}
                    <span className="num">{m.user.phone || 'No phone'}</span> ·
                    Joined {formatDate(m.createdAt)}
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
                    className="hk-input-sm h-8"
                  >
                    <option value="STAFF">STAFF</option>
                    <option value="OWNER">OWNER</option>
                  </select>
                  <button
                    type="button"
                    disabled={!writeAllowed}
                    onClick={() => setRemovingMember(m)}
                    className="hk-btn hk-btn-sm hk-btn-danger h-8 px-2.5 text-[11px]"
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
