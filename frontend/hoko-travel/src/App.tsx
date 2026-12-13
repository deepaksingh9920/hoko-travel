import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { ToastBanner, type ToastMessage } from './components/ui/ToastBanner';
import {
  ApiError,
  api,
  getStoredToken,
  onUnauthorized,
  setStoredSession,
} from './lib/api';
import { navigateTo, parseHashRoute, type AppRoute } from './lib/router';
import type {
  AuthResponse,
  BusinessSummary,
  MembershipRole,
  SubscriptionStatus,
  UserProfile,
} from './lib/types';
import { AuthPage } from './pages/AuthPage';
import { BookingsPage } from './pages/BookingsPage';
import { BusinessSettingsPage } from './pages/BusinessSettingsPage';
import { ClientsPage } from './pages/ClientsPage';
import { DashboardPage } from './pages/DashboardPage';
import { InvoiceDetailPage } from './pages/InvoiceDetailPage';
import { InvoicesPage } from './pages/InvoicesPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReportsPage } from './pages/ReportsPage';
import { SubscriptionPage } from './pages/SubscriptionPage';
import { TeamPage } from './pages/TeamPage';

export function App() {
  const [healthText, setHealthText] = useState('Checking API...');
  const [healthOk, setHealthOk] = useState<boolean | null>(null);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [businesses, setBusinesses] = useState<BusinessSummary[]>([]);
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] =
    useState<SubscriptionStatus | null>(null);
  const [writeAllowed, setWriteAllowed] = useState(true);
  const [booting, setBooting] = useState(() => Boolean(getStoredToken()));
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const [creatingBusiness, setCreatingBusiness] = useState(false);

  const [route, setRoute] = useState<AppRoute>(() =>
    parseHashRoute(window.location.hash),
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (tone: 'success' | 'error' | 'info', text: string) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, tone, text }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    [],
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    onUnauthorized((msg) => {
      setStoredSession(null, null);
      setUser(null);
      setBusinesses([]);
      setActiveBusinessId(null);
      setSessionNotice(`Session expired or unauthorized: ${msg}`);
    });
    return () => onUnauthorized(null);
  }, []);

  const verificationHandled = useRef(false);

  useEffect(() => {
    if (verificationHandled.current) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const token = params.get('verifyToken');
    if (!token) {
      return;
    }
    verificationHandled.current = true;

    params.delete('verifyToken');
    const query = params.toString();
    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
    );

    api
      .confirmEmailVerification(token)
      .then((res) => {
        if (getStoredToken()) {
          setUser((prev) =>
            prev ? { ...prev, emailVerifiedAt: res.emailVerifiedAt } : prev,
          );
          notify('success', 'Email address verified.');
        } else {
          setSessionNotice(
            `Email verified on ${new Date(res.emailVerifiedAt).toLocaleString('en-IN')}. You can sign in.`,
          );
        }
      })
      .catch((err: unknown) => {
        const message =
          err instanceof ApiError ? err.message : 'Email verification failed.';
        if (getStoredToken()) {
          notify('error', message);
        } else {
          setSessionNotice(`Email verification failed: ${message}`);
        }
      });
  }, [notify]);

  const refreshSubscriptionState = useCallback(async () => {
    try {
      const sub = await api.getSubscription();
      setSubscriptionStatus(sub.effectiveStatus);
      setWriteAllowed(sub.writeAllowed);
    } catch {
      setSubscriptionStatus(null);
      setWriteAllowed(true);
    }
  }, []);

  useEffect(() => {
    api
      .health()
      .then((h) => {
        setHealthOk(true);
        setHealthText(`API OK · DB ${h.database.status} (${h.database.latencyMs}ms)`);
      })
      .catch((err: unknown) => {
        setHealthOk(false);
        setHealthText(
          err instanceof ApiError ? `API: ${err.message}` : 'API Unreachable',
        );
      });

    const token = getStoredToken();
    if (!token) {
      return;
    }

    api
      .me()
      .then(async (res) => {
        setUser(res.user);
        setBusinesses(res.businesses);
        const resolved = res.activeBusinessId ?? res.businesses[0]?.id ?? null;
        setActiveBusinessId(resolved);
        setStoredSession(token, resolved);
        if (resolved) {
          await refreshSubscriptionState();
        }
      })
      .catch(() => {
        setStoredSession(null, null);
        setSessionNotice('Your previous session expired. Please sign in again.');
      })
      .finally(() => {
        setBooting(false);
      });
  }, [refreshSubscriptionState]);

  const handleAuthenticated = async (auth: AuthResponse) => {
    setSessionNotice(null);
    setStoredSession(auth.token, auth.activeBusinessId);
    setUser(auth.user);
    setBusinesses(auth.businesses);
    setActiveBusinessId(auth.activeBusinessId);
    setCreatingBusiness(false);
    if (auth.activeBusinessId) {
      await refreshSubscriptionState();
    }
    navigateTo('dashboard');
  };

  const handleSwitchBusiness = async (businessId: string) => {
    try {
      await api.switchBusiness(businessId);
      setStoredSession(getStoredToken(), businessId);
      setActiveBusinessId(businessId);
      const meRes = await api.me();
      setBusinesses(meRes.businesses);
      await refreshSubscriptionState();
      notify('info', 'Switched active agency.');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'Failed to switch business',
      );
    }
  };

  const handleBusinessCreated = async (businessId: string) => {
    setStoredSession(getStoredToken(), businessId);
    const meRes = await api.me();
    setBusinesses(meRes.businesses);
    setActiveBusinessId(businessId);
    setCreatingBusiness(false);
    await refreshSubscriptionState();
    navigateTo('dashboard');
    notify('success', 'Agency onboarded with 15-day free trial.');
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Clear local session regardless
    }
    setStoredSession(null, null);
    setUser(null);
    setBusinesses([]);
    setActiveBusinessId(null);
    setSubscriptionStatus(null);
    setSessionNotice(null);
    notify('info', 'Signed out.');
  };

  const activeBusiness = businesses.find((b) => b.id === activeBusinessId);
  const role: MembershipRole = activeBusiness?.role ?? 'STAFF';

  return (
    <>
      {booting ? (
        <div className="flex min-h-screen items-center justify-center bg-bg text-sm text-muted">
          Loading Hoko Travel...
        </div>
      ) : !user ? (
        <AuthPage
          sessionNotice={sessionNotice}
          healthText={healthText}
          healthOk={healthOk}
          onAuthenticated={(res) => void handleAuthenticated(res)}
        />
      ) : !activeBusinessId || creatingBusiness ? (
        <div className="min-h-screen bg-bg p-4 sm:p-8">
          <OnboardingPage
            onBusinessCreated={(id) => void handleBusinessCreated(id)}
            onCancel={
              activeBusinessId ? () => setCreatingBusiness(false) : undefined
            }
          />
        </div>
      ) : (
        <AppShell
          key={activeBusinessId}
          user={user}
          businesses={businesses}
          activeBusinessId={activeBusinessId}
          role={role}
          subscriptionStatus={subscriptionStatus}
          writeAllowed={writeAllowed}
          healthText={healthText}
          healthOk={healthOk}
          activeSection={route.section}
          breadcrumbDetail={route.entityId?.slice(0, 8)}
          onSwitchBusiness={(id) => void handleSwitchBusiness(id)}
          onNewBusiness={() => setCreatingBusiness(true)}
          onLogout={() => void handleLogout()}
        >
          {route.section === 'dashboard' && <DashboardPage />}
          {route.section === 'clients' && (
            <ClientsPage
              selectedClientId={route.entityId}
              writeAllowed={writeAllowed}
              onNotify={notify}
            />
          )}
          {route.section === 'bookings' && (
            <BookingsPage
              selectedBookingId={route.entityId}
              writeAllowed={writeAllowed}
              onNotify={notify}
            />
          )}
          {route.section === 'invoices' &&
            (route.entityId ? (
              <InvoiceDetailPage
                invoiceId={route.entityId}
                writeAllowed={writeAllowed}
                onNotify={notify}
              />
            ) : (
              <InvoicesPage writeAllowed={writeAllowed} onNotify={notify} />
            ))}
          {route.section === 'payments' && (
            <PaymentsPage writeAllowed={writeAllowed} onNotify={notify} />
          )}
          {route.section === 'reports' && <ReportsPage />}
          {route.section === 'team' && (
            <TeamPage
              role={role}
              currentUserId={user.id}
              writeAllowed={writeAllowed}
              onNotify={notify}
            />
          )}
          {route.section === 'settings' && (
            <BusinessSettingsPage
              role={role}
              writeAllowed={writeAllowed}
              onNotify={notify}
              onBusinessUpdated={() => {
                api
                  .me()
                  .then((m) => setBusinesses(m.businesses))
                  .catch(() => undefined);
              }}
            />
          )}
          {route.section === 'subscription' && <SubscriptionPage role={role} />}
          {route.section === 'profile' && (
            <ProfilePage
              onProfileUpdated={(updated) => setUser(updated)}
              onLogout={() => void handleLogout()}
              onNotify={notify}
            />
          )}
        </AppShell>
      )}

      <ToastBanner
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }
      />
    </>
  );
}

export default App;
