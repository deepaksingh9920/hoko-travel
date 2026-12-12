import type {
  DerivedPaymentStatus,
  MembershipRole,
  SubscriptionStatus,
} from '../../lib/types';

export function PaymentStatusBadge({
  status,
  cancelled,
}: {
  status: DerivedPaymentStatus | null;
  cancelled?: boolean;
}) {
  if (cancelled) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-0.5 text-[11.5px] font-extrabold text-muted">
        <span className="h-[5px] w-[5px] rounded-full bg-current" />
        CANCELLED
      </span>
    );
  }

  const map: Record<DerivedPaymentStatus, string> = {
    PAID: 'bg-success-soft text-success',
    PARTIAL: 'bg-accent-soft text-accent',
    OVERDUE_PARTIAL: 'bg-warning-soft text-warning',
    OVERDUE: 'bg-danger-soft text-danger',
    UNPAID: 'bg-surface-2 text-muted',
  };

  const label = status ?? 'UNPAID';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold ${map[label]}`}
    >
      <span className="h-[5px] w-[5px] rounded-full bg-current" />
      {label}
    </span>
  );
}

export function SubscriptionStatusBadge({
  status,
}: {
  status: SubscriptionStatus;
}) {
  const map: Record<SubscriptionStatus, string> = {
    TRIALING: 'bg-primary-soft text-primary',
    TRIAL_EXPIRED: 'bg-danger-soft text-danger',
    ACTIVE: 'bg-success-soft text-success',
    GRACE: 'bg-warning-soft text-warning',
    READ_ONLY: 'bg-danger-soft text-danger',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold ${map[status]}`}
    >
      <span className="h-[5px] w-[5px] rounded-full bg-current" />
      {status}
    </span>
  );
}

export function RoleBadge({ role }: { role: MembershipRole }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] ${
        role === 'OWNER'
          ? 'bg-primary-soft text-primary'
          : 'bg-surface-2 text-muted'
      }`}
    >
      {role}
    </span>
  );
}
