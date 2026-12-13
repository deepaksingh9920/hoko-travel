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
      <div className="rounded-[var(--radius-card)] border border-border bg-warning-soft p-6 text-sm font-medium text-warning">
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
    <div className="animate-enter space-y-5">
      <section className="page-hero p-5 sm:p-6">
        <div className="relative z-10">
          <p className="section-kicker mb-1.5">Administration</p>
          <h2 className="page-title">Subscription</h2>
          <p className="mt-2 text-[13px] leading-6 text-muted">Your plan status, trial period, and available plans.</p>
        </div>
      </section>

      <section className="hk-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-faint">
              Current State
            </p>
            <div className="mt-1.5 flex items-center gap-2.5">
              <SubscriptionStatusBadge status={subscription.effectiveStatus} />
              <span className="font-display text-sm font-bold text-text">
                Plan: <span className="num">{subscription.planCode || 'TRIAL'}</span>
              </span>
            </div>
          </div>
          <div className="text-right text-xs">
            <p className="text-muted">
              Write Operations:{' '}
              <strong
                className={
                  subscription.writeAllowed ? 'text-success' : 'text-danger'
                }
              >
                {subscription.writeAllowed ? 'Enabled' : 'Disabled (Read-Only)'}
              </strong>
            </p>
            <p className="mt-0.5 text-muted">
              Trial Days Remaining:{' '}
              <strong className="num text-text">
                {subscription.trialDaysRemaining}
              </strong>
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 border-t border-border pt-4 text-xs text-muted sm:grid-cols-4">
          <div>
            Trial Started:{' '}
            <strong className="text-text">
              {formatDate(subscription.trialStartedAt)}
            </strong>
          </div>
          <div>
            Trial Ends:{' '}
            <strong className="text-text">
              {formatDate(subscription.trialEndsAt)}
            </strong>
          </div>
          <div>
            Licence Paid:{' '}
            <strong className="text-text">
              {formatDate(subscription.licencePaidAt)}
            </strong>
          </div>
          <div>
            Cloud Plan Until:{' '}
            <strong className="text-text">
              {formatDate(subscription.cloudPlanUntil)}
            </strong>
          </div>
        </div>
      </section>

      <section className="hk-card p-6">
        <h2 className="mb-1 text-[14px] font-extrabold text-text">
          Configured Plans Catalog
        </h2>
        <p className="mb-4 text-xs text-muted">
          Online payment gateway checkout and automated renewals are not enabled
          in V1.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {subscription.plansCatalog.map((plan) => (
            <div
              key={plan.code}
              className="rounded-[var(--radius-card)] border border-border bg-surface-2/60 p-5"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-text">
                  {plan.name}
                </span>
                <span className="num font-display text-base font-bold text-primary">
                  {formatPaise(plan.pricePaise)}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">
                Billing Cycle: {plan.billingCycleMonths} month(s) · Code:{' '}
                <span className="num">{plan.code}</span>
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-text-2">
                {plan.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="hk-card p-6">
        <h2 className="mb-3 text-[14px] font-extrabold text-text">
          Purchase History ({purchases.length})
        </h2>
        {purchases.length === 0 ? (
          <p className="text-xs text-muted">No purchases recorded yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {purchases.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-text">
                    {p.kind} ·{' '}
                    <span className="num">{p.ourInvoiceNumber || p.id}</span>
                  </p>
                  <p className="text-muted">
                    Paid: {formatDate(p.paidAt ?? p.createdAt)}
                  </p>
                </div>
                <span className="num font-bold text-text">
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
