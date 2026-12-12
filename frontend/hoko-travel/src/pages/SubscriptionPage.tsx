import { useEffect, useState } from 'react';
import { ErrorBanner, LoadingSkeleton } from '../components/ui/FeedbackStates';
import { SubscriptionStatusBadge } from '../components/ui/StatusBadge';
import { ApiError, api } from '../lib/api';
import { formatDate, formatPaise } from '../lib/format';
import type {
  MembershipRole,
  PurchaseItem,
  SubscriptionSummary,
} from '../lib/types';

export function SubscriptionPage({ role }: { role: MembershipRole }) {
  const [subscription, setSubscription] = useState<SubscriptionSummary | null>(
    null,
  );
  const [purchases, setPurchases] = useState<PurchaseItem[]>([]);
  const [loading, setLoading] = useState(role === 'OWNER');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (role !== 'OWNER') {
      return;
    }

    let active = true;
    Promise.all([api.getSubscription(), api.listPurchases()])
      .then(([sub, pur]) => {
        if (!active) return;
        setSubscription(sub);
        setPurchases(pur);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Failed to load subscription details',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [role]);

  if (role !== 'OWNER') {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <strong>Access Restricted:</strong> Only business <strong>OWNER</strong>{' '}
        accounts can view Subscription and billing plan details.
      </div>
    );
  }

  if (loading) {
    return <LoadingSkeleton rows={4} />;
  }

  if (error) {
    return <ErrorBanner message={error} />;
  }

  if (!subscription) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-slate-900">
          Subscription & Trial
        </h1>
        <p className="text-xs text-slate-500">
          Server-enforced subscription status and plan catalog
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Current State</p>
            <div className="mt-1 flex items-center gap-2">
              <SubscriptionStatusBadge status={subscription.effectiveStatus} />
              <span className="text-sm font-semibold text-slate-900">
                Plan: {subscription.planCode || 'TRIAL'}
              </span>
            </div>
          </div>
          <div className="text-right text-xs">
            <p className="text-slate-600">
              Write Operations:{' '}
              <strong
                className={
                  subscription.writeAllowed
                    ? 'text-emerald-700'
                    : 'text-rose-700'
                }
              >
                {subscription.writeAllowed ? 'Enabled' : 'Disabled (Read-Only)'}
              </strong>
            </p>
            <p className="text-slate-500">
              Trial Days Remaining:{' '}
              <strong>{subscription.trialDaysRemaining}</strong>
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:grid-cols-4">
          <div>
            Trial Started: <strong>{formatDate(subscription.trialStartedAt)}</strong>
          </div>
          <div>
            Trial Ends: <strong>{formatDate(subscription.trialEndsAt)}</strong>
          </div>
          <div>
            Licence Paid: <strong>{formatDate(subscription.licencePaidAt)}</strong>
          </div>
          <div>
            Cloud Plan Until:{' '}
            <strong>{formatDate(subscription.cloudPlanUntil)}</strong>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-1 text-sm font-semibold text-slate-900">
          Configured Plans Catalog
        </h2>
        <p className="mb-4 text-xs text-slate-500">
          Online payment gateway checkout and automated renewals are not enabled
          in V1.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {subscription.plansCatalog.map((plan) => (
            <div
              key={plan.code}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900">
                  {plan.name}
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {formatPaise(plan.pricePaise)}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Billing Cycle: {plan.billingCycleMonths} month(s) · Code:{' '}
                {plan.code}
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-slate-700">
                {plan.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Purchase History ({purchases.length})
        </h2>
        {purchases.length === 0 ? (
          <p className="text-xs text-slate-500">No purchases recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {purchases.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {p.kind} · {p.ourInvoiceNumber || p.id}
                  </p>
                  <p className="text-slate-500">
                    Paid: {formatDate(p.paidAt ?? p.createdAt)}
                  </p>
                </div>
                <span className="font-semibold text-slate-900">
                  {formatPaise(p.amount + p.gst)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
