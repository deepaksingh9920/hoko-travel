import { useState } from 'react';
import { navigateTo, type NavSection } from '../../lib/router';
import type {
  BusinessSummary,
  MembershipRole,
  SubscriptionStatus,
  UserProfile,
} from '../../lib/types';
import { RoleBadge, SubscriptionStatusBadge } from '../ui/StatusBadge';

interface NavItem {
  key: NavSection;
  label: string;
  ownerOnly?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'clients', label: 'Clients' },
  { key: 'bookings', label: 'Bookings' },
  { key: 'invoices', label: 'Invoices' },
  { key: 'payments', label: 'Payments & Receipts' },
  { key: 'reports', label: 'Reports' },
  { key: 'team', label: 'Team', ownerOnly: true },
  { key: 'settings', label: 'Business Settings', ownerOnly: true },
  { key: 'subscription', label: 'Subscription', ownerOnly: true },
  { key: 'profile', label: 'Profile' },
];

interface AppShellProps {
  user: UserProfile;
  businesses: BusinessSummary[];
  activeBusinessId: string;
  role: MembershipRole;
  subscriptionStatus: SubscriptionStatus | null;
  writeAllowed: boolean;
  healthText: string;
  healthOk: boolean | null;
  activeSection: NavSection;
  breadcrumbDetail?: string;
  onSwitchBusiness: (businessId: string) => void;
  onNewBusiness: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function AppShell({
  user,
  businesses,
  activeBusinessId,
  role,
  subscriptionStatus,
  writeAllowed,
  healthText,
  healthOk,
  activeSection,
  breadcrumbDetail,
  onSwitchBusiness,
  onNewBusiness,
  onLogout,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.ownerOnly || role === 'OWNER',
  );
  const currentNavLabel =
    NAV_ITEMS.find((i) => i.key === activeSection)?.label ?? 'Dashboard';

  const renderNavLinks = (closeOnClick: boolean) => (
    <nav className="space-y-1 px-3 py-4" aria-label="Main navigation">
      {visibleNav.map((item) => {
        const active = activeSection === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              navigateTo(item.key);
              if (closeOnClick) setMobileOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
              active
                ? 'bg-slate-900 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>{item.label}</span>
            {item.ownerOnly && (
              <span
                className={`text-[10px] ${
                  active ? 'text-slate-300' : 'text-slate-400'
                }`}
              >
                OWNER
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="border-b border-slate-200 px-4 py-4">
          <div className="flex items-center justify-between">
            <span className="text-base font-bold tracking-tight text-slate-900">
              Hoko Travel
            </span>
            <RoleBadge role={role} />
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Agency Billing & GST Console
          </p>
        </div>
        <div className="flex-1 overflow-y-auto">{renderNavLinks(false)}</div>
        <div className="border-t border-slate-200 p-3 text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                healthOk === true
                  ? 'bg-emerald-500'
                  : healthOk === false
                    ? 'bg-rose-500'
                    : 'bg-slate-400'
              }`}
            />
            <span>{healthText}</span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <span className="text-base font-bold text-slate-900">
                Hoko Travel
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded px-2 py-1 text-xs text-slate-600"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(true)}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 lg:hidden"
                aria-label="Open menu"
              >
                Menu
              </button>
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => navigateTo('dashboard')}
                  className="font-medium text-slate-500 hover:text-slate-900"
                >
                  Hoko Travel
                </button>
                <span className="text-slate-400">/</span>
                <button
                  type="button"
                  onClick={() => navigateTo(activeSection)}
                  className="font-semibold text-slate-900"
                >
                  {currentNavLabel}
                </button>
                {breadcrumbDetail && (
                  <>
                    <span className="text-slate-400">/</span>
                    <span className="max-w-[180px] truncate text-slate-600">
                      {breadcrumbDetail}
                    </span>
                  </>
                )}
              </nav>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {subscriptionStatus && (
                <SubscriptionStatusBadge status={subscriptionStatus} />
              )}

              <select
                aria-label="Active business"
                value={activeBusinessId}
                onChange={(e) => onSwitchBusiness(e.target.value)}
                className="max-w-[200px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.role})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onNewBusiness}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                + Agency
              </button>

              <button
                type="button"
                onClick={() => navigateTo('profile')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
              >
                {user.name}
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                Logout
              </button>
            </div>
          </div>

          {!writeAllowed && (
            <div className="border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800 sm:px-6">
              <strong>Read-Only Mode ({subscriptionStatus}):</strong> Write
              operations are disabled by the server subscription guard. Read
              access remains available.
            </div>
          )}

          {!user.emailVerifiedAt && (
            <div className="flex items-center justify-between border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-[11px] text-amber-900 sm:px-6">
              <span>
                Email verification pending for <strong>{user.email}</strong>.
              </span>
              <button
                type="button"
                onClick={() => navigateTo('profile')}
                className="font-semibold underline"
              >
                Manage verification
              </button>
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
