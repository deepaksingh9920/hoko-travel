import { useState } from 'react';
import { navigateTo, type NavSection } from '../../lib/router';
import type {
  BusinessSummary,
  MembershipRole,
  SubscriptionStatus,
  UserProfile,
} from '../../lib/types';
import { RoleBadge, SubscriptionStatusBadge } from '../ui/StatusBadge';

type ThemeMode = 'light' | 'dark';
type AccentPreset = 'terracotta' | 'blue' | 'emerald' | 'gold' | 'magenta';

interface NavItem {
  key: NavSection;
  label: string;
  group: 'OVERVIEW' | 'OPERATIONS' | 'BILLING & REPORTS' | 'ADMINISTRATION' | 'ACCOUNT';
  ownerOnly?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', group: 'OVERVIEW' },
  { key: 'clients', label: 'Clients', group: 'OPERATIONS' },
  { key: 'bookings', label: 'Bookings', group: 'OPERATIONS' },
  { key: 'invoices', label: 'Invoices', group: 'BILLING & REPORTS' },
  { key: 'payments', label: 'Payments & Receipts', group: 'BILLING & REPORTS' },
  { key: 'reports', label: 'Reports', group: 'BILLING & REPORTS' },
  { key: 'team', label: 'Team', group: 'ADMINISTRATION', ownerOnly: true },
  {
    key: 'settings',
    label: 'Business Settings',
    group: 'ADMINISTRATION',
    ownerOnly: true,
  },
  {
    key: 'subscription',
    label: 'Subscription',
    group: 'ADMINISTRATION',
    ownerOnly: true,
  },
  { key: 'profile', label: 'Profile', group: 'ACCOUNT' },
];

const ACCENT_PRESETS: ReadonlyArray<{
  key: AccentPreset;
  label: string;
  swatch: string;
}> = [
  { key: 'terracotta', label: 'Terracotta', swatch: '#C2410C' },
  { key: 'blue', label: 'Blue', swatch: '#0066FF' },
  { key: 'emerald', label: 'Emerald', swatch: '#059669' },
  { key: 'gold', label: 'Gold', swatch: '#D97706' },
  { key: 'magenta', label: 'Magenta', swatch: '#C026D3' },
];

function NavIcon({ section, active }: { section: NavSection; active: boolean }) {
  const cls = `h-[18px] w-[18px] shrink-0 ${active ? 'text-primary' : 'text-faint'}`;
  switch (section) {
    case 'dashboard':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case 'clients':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'bookings':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
        </svg>
      );
    case 'invoices':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="14" y2="17" />
        </svg>
      );
    case 'payments':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
        </svg>
      );
    case 'reports':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      );
    case 'team':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      );
    case 'settings':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'subscription':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="m12 3 2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8Z" />
        </svg>
      );
    case 'profile':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <circle cx="9" cy="10" r="2" />
          <path d="M15 8h2M15 12h2M7 16h10" />
        </svg>
      );
  }
}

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
  const [collapsed, setCollapsed] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() =>
    document.documentElement.getAttribute('data-theme') === 'dark'
      ? 'dark'
      : 'light',
  );
  const [accent, setAccent] = useState<AccentPreset>(() => {
    const attr = document.documentElement.getAttribute('data-accent');
    if (
      attr === 'blue' ||
      attr === 'emerald' ||
      attr === 'gold' ||
      attr === 'magenta'
    ) {
      return attr;
    }
    return 'terracotta';
  });

  const applyTheme = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    try {
      localStorage.setItem('hoko_theme', nextTheme);
    } catch {
      // Ignore storage failures
    }
    if (nextTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  };

  const applyAccent = (nextAccent: AccentPreset) => {
    setAccent(nextAccent);
    try {
      localStorage.setItem('hoko_accent', nextAccent);
    } catch {
      // Ignore storage failures
    }
    if (nextAccent === 'terracotta') {
      document.documentElement.removeAttribute('data-accent');
    } else {
      document.documentElement.setAttribute('data-accent', nextAccent);
    }
  };

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.ownerOnly || role === 'OWNER',
  );
  const currentItem =
    NAV_ITEMS.find((i) => i.key === activeSection) ?? NAV_ITEMS[0];

  const groups = Array.from(new Set(visibleNav.map((item) => item.group)));
  const primaryMobileTabs: readonly NavSection[] = [
    'dashboard',
    'clients',
    'bookings',
    'invoices',
  ];

  const hasAlerts = !writeAllowed || !user.emailVerifiedAt;

  return (
    <div className="flex h-dvh overflow-clip bg-bg text-text print:h-auto print:overflow-visible">
      <a href="#main-content" className="skip-to-content no-print">
        Skip to content
      </a>

      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden shrink-0 flex-col border-r border-border bg-surface p-3.5 pb-4 transition-[width] duration-200 min-[822px]:flex ${
          collapsed ? 'w-[64px] px-2' : 'w-[262px]'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-2 pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-gradient-to-br from-primary to-primary-hover text-on-primary shadow-[var(--shadow-sm)]">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
              >
                <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
              </svg>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate font-display text-[15.5px] font-bold tracking-[-0.02em] text-text">
                  Hoko Travel
                </div>
                <div className="truncate text-[11px] text-muted">
                  Agency Billing Console
                </div>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-text"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            className="mx-auto mt-1 flex h-[30px] w-[30px] items-center justify-center rounded-lg text-faint hover:bg-surface-2 hover:text-text"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        )}

        {/* Grouped Navigation */}
        <nav
          aria-label="Main navigation"
          className="flex-1 overflow-y-auto pr-0.5"
        >
          {groups.map((group) => {
            const items = visibleNav.filter((i) => i.group === group);
            return (
              <div key={group}>
                {!collapsed && group !== 'OVERVIEW' && (
                  <div className="px-2.5 pt-[18px] pb-[7px] text-[10px] font-extrabold uppercase tracking-[0.15em] text-faint">
                    {group}
                  </div>
                )}
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const active = activeSection === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        title={collapsed ? item.label : undefined}
                        onClick={() => navigateTo(item.key)}
                        className={`flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-[9px] text-left text-[13px] transition-colors ${
                          collapsed ? 'justify-center px-0' : ''
                        } ${
                          active
                            ? 'bg-primary-soft font-bold text-primary'
                            : 'font-semibold text-text-2 hover:bg-surface-2 hover:text-text'
                        }`}
                      >
                        <NavIcon section={item.key} active={active} />
                        {!collapsed && (
                          <span className="min-w-0 flex-1 truncate">
                            {item.label}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Bottom Workspace / Account Footer */}
        <div className="mt-auto border-t border-border pt-3">
          {!collapsed ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-1.5 text-[11px] text-muted">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      healthOk === true
                        ? 'bg-success'
                        : healthOk === false
                          ? 'bg-danger'
                          : 'bg-faint'
                    }`}
                  />
                  <span className="truncate">{healthText}</span>
                </div>
                <RoleBadge role={role} />
              </div>

              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Active business"
                  value={activeBusinessId}
                  onChange={(e) => onSwitchBusiness(e.target.value)}
                  className="hk-input-sm min-w-0 flex-1 font-semibold"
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
                  title="Onboard another agency"
                  className="hk-btn hk-btn-sm hk-btn-outline shrink-0 px-2.5"
                >
                  +
                </button>
              </div>

              <div className="rounded-[12px] border border-border bg-surface-2/60 p-2">
                <button
                  type="button"
                  onClick={() => setAppearanceOpen((v) => !v)}
                  className="flex w-full items-center justify-between text-left text-xs font-semibold text-text-2 hover:text-text"
                >
                  <span className="truncate">{user.name}</span>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-faint">
                    {appearanceOpen ? 'Hide' : 'Theme'}
                  </span>
                </button>
                {appearanceOpen && (
                  <div className="mt-2.5 space-y-2 border-t border-border pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-faint">
                        Accent
                      </span>
                      <div className="flex gap-1.5">
                        {ACCENT_PRESETS.map((preset) => (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() => applyAccent(preset.key)}
                            aria-label={`Accent ${preset.label}`}
                            title={preset.label}
                            className={`h-4 w-4 rounded-full transition-transform ${
                              accent === preset.key
                                ? 'scale-110 ring-2 ring-text ring-offset-2 ring-offset-surface'
                                : 'opacity-75 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: preset.swatch }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={onNewBusiness}
                title="Add agency"
                className="hk-btn hk-btn-sm hk-btn-outline w-9 px-0"
              >
                +
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="app-atmosphere flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <header className="no-print flex h-[58px] shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 min-[822px]:h-[66px] min-[822px]:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {currentItem.group !== 'OVERVIEW' && (
              <>
                <span className="hidden text-[10px] font-extrabold uppercase tracking-[0.18em] text-faint sm:inline">
                  {currentItem.group}
                </span>
                <span className="hidden h-4 w-px bg-border sm:inline-block" />
              </>
            )}
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <h1 className="truncate font-display text-[18px] font-bold tracking-[-0.02em] text-text min-[822px]:text-[22px]">
                  {currentItem.label}
                </h1>
                {breadcrumbDetail && (
                  <span className="num truncate text-xs text-muted">
                    #{breadcrumbDetail}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {subscriptionStatus && (
              <div className="hidden sm:block">
                <SubscriptionStatusBadge status={subscriptionStatus} />
              </div>
            )}

            <button
              type="button"
              onClick={() => navigateTo('profile')}
              aria-label="Account & notifications"
              title={
                hasAlerts
                  ? 'Attention: review verification or subscription alerts'
                  : 'Account profile'
              }
              className="relative flex h-9 w-9 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              <svg
                className="h-[18px] w-[18px]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {hasAlerts && (
                <span className="absolute top-2 right-2 h-[7px] w-[7px] rounded-full bg-danger ring-2 ring-surface" />
              )}
            </button>

            {/* Pill-shaped Light/Dark Segmented Toggle */}
            <div
              role="group"
              aria-label="Theme mode"
              className="flex items-center rounded-full border border-border bg-surface-2 p-[4px]"
            >
              <button
                type="button"
                onClick={() => applyTheme('light')}
                aria-label="Light mode"
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-all ${
                  theme === 'light'
                    ? 'bg-surface text-text shadow-[var(--shadow-sm)]'
                    : 'text-muted hover:text-text'
                }`}
              >
                Light
              </button>
              <button
                type="button"
                onClick={() => applyTheme('dark')}
                aria-label="Dark mode"
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-all ${
                  theme === 'dark'
                    ? 'bg-surface text-text shadow-[var(--shadow-sm)]'
                    : 'text-muted hover:text-text'
                }`}
              >
                Dark
              </button>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="hk-btn hk-btn-sm hk-btn-outline hidden sm:inline-flex"
            >
              Logout
            </button>
          </div>
        </header>

        {/* System Status Strips */}
        {!writeAllowed && (
          <div className="no-print border-b border-border bg-danger-soft px-4 py-2 text-xs font-semibold text-danger min-[822px]:px-[34px]">
            Read-Only Mode ({subscriptionStatus}): Write operations are disabled
            by the server subscription guard. Read access remains available.
          </div>
        )}

        {!user.emailVerifiedAt && (
          <div className="no-print flex items-center justify-between border-b border-border bg-warning-soft px-4 py-1.5 text-[11.5px] font-medium text-warning min-[822px]:px-[34px]">
            <span>
              Email verification pending for <strong>{user.email}</strong>.
            </span>
            <button
              type="button"
              onClick={() => navigateTo('profile')}
              className="font-bold underline"
            >
              Verify now
            </button>
          </div>
        )}

        {/* Scrollable Workspace Content */}
        <main
          id="main-content"
          className="flex-1 overflow-y-auto px-4 pt-4 pb-24 min-[822px]:p-6 print:overflow-visible print:p-0"
        >
          <div className="w-full min-w-0">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (< 822px) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed right-0 bottom-0 left-0 z-30 flex h-16 items-center justify-around border-t border-border bg-surface px-1 min-[822px]:hidden"
      >
        {primaryMobileTabs.map((key) => {
          const item = NAV_ITEMS.find((i) => i.key === key)!;
          const active = activeSection === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setMoreSheetOpen(false);
                navigateTo(key);
              }}
              className={`flex flex-col items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-semibold ${
                active ? 'text-primary' : 'text-muted'
              }`}
            >
              <NavIcon section={key} active={active} />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreSheetOpen((v) => !v)}
          className={`flex flex-col items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-semibold ${
            moreSheetOpen ? 'text-primary' : 'text-muted'
          }`}
        >
          <svg
            className="h-[18px] w-[18px]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="19" cy="12" r="1.5" />
            <circle cx="5" cy="12" r="1.5" />
          </svg>
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Slide-up More Sheet */}
      {moreSheetOpen && (
        <div className="no-print fixed inset-0 z-40 flex items-end bg-[rgba(10,12,16,0.45)] min-[822px]:hidden">
          <div
            className="fixed inset-0"
            onClick={() => setMoreSheetOpen(false)}
          />
          <div className="animate-sheet-in relative z-50 w-full rounded-t-[20px] border-t border-border bg-surface p-4 pb-8 shadow-[var(--shadow-lg)]">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border-strong" />
            <div className="mb-3 flex items-center justify-between gap-2">
              <select
                aria-label="Mobile active business"
                value={activeBusinessId}
                onChange={(e) => {
                  onSwitchBusiness(e.target.value);
                  setMoreSheetOpen(false);
                }}
                className="hk-input-sm flex-1 font-semibold"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.role})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setMoreSheetOpen(false);
                  onNewBusiness();
                }}
                className="hk-btn hk-btn-sm hk-btn-outline"
              >
                + Agency
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {visibleNav
                .filter((i) => !primaryMobileTabs.includes(i.key))
                .map((item) => {
                  const active = activeSection === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setMoreSheetOpen(false);
                        navigateTo(item.key);
                      }}
                      className={`flex items-center gap-2 rounded-[10px] px-3 py-2.5 text-left text-xs font-semibold ${
                        active
                          ? 'bg-primary-soft text-primary'
                          : 'bg-surface-2/60 text-text-2'
                      }`}
                    >
                      <NavIcon section={item.key} active={active} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
              <div className="flex gap-2">
                {ACCENT_PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => applyAccent(preset.key)}
                    aria-label={`Accent ${preset.label}`}
                    className={`h-5 w-5 rounded-full ${
                      accent === preset.key
                        ? 'ring-2 ring-text ring-offset-2 ring-offset-surface'
                        : 'opacity-75'
                    }`}
                    style={{ backgroundColor: preset.swatch }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setMoreSheetOpen(false);
                  onLogout();
                }}
                className="hk-btn hk-btn-sm hk-btn-danger"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
