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
      <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
        CANCELLED
      </span>
    );
  }

  const map: Record<DerivedPaymentStatus, string> = {
    PAID: 'bg-emerald-100 text-emerald-800',
    PARTIAL: 'bg-sky-100 text-sky-800',
    OVERDUE_PARTIAL: 'bg-amber-100 text-amber-900',
    OVERDUE: 'bg-rose-100 text-rose-800',
    UNPAID: 'bg-slate-100 text-slate-700',
  };

  const label = status ?? 'UNPAID';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${map[label]}`}
    >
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
    TRIALING: 'bg-indigo-100 text-indigo-800',
    TRIAL_EXPIRED: 'bg-rose-100 text-rose-800',
    ACTIVE: 'bg-emerald-100 text-emerald-800',
    GRACE: 'bg-amber-100 text-amber-900',
    READ_ONLY: 'bg-rose-100 text-rose-800',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${map[status]}`}
    >
      {status}
    </span>
  );
}

export function RoleBadge({ role }: { role: MembershipRole }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
        role === 'OWNER'
          ? 'bg-slate-900 text-white'
          : 'bg-slate-100 text-slate-700'
      }`}
    >
      {role}
    </span>
  );
}
