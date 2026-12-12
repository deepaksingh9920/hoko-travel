import { useEffect, useState } from 'react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PaginationBar,
} from '../components/ui/FeedbackStates';
import { ApiError, api } from '../lib/api';
import { formatDate, INDIAN_STATES } from '../lib/format';
import { navigateTo } from '../lib/router';
import type { Client } from '../lib/types';

interface ClientsPageProps {
  selectedClientId?: string;
  writeAllowed: boolean;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export function ClientsPage({
  selectedClientId,
  writeAllowed,
  onNotify,
}: ClientsPageProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gstin, setGstin] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);

  const [detailClient, setDetailClient] = useState<Client | null>(null);
  const [deletingClient, setDeletingClient] = useState<Client | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .listClients({ page, limit: 15, search: appliedSearch })
      .then((res) => {
        if (!active) return;
        setClients(res.items);
        setTotalPages(res.meta.totalPages);
        setTotal(res.meta.total);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : 'Failed to load clients',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, appliedSearch, refreshTick]);

  useEffect(() => {
    if (!selectedClientId) {
      return;
    }
    let active = true;
    api
      .getClient(selectedClientId)
      .then((c) => {
        if (active) setDetailClient(c);
      })
      .catch((err: unknown) => {
        if (active) {
          onNotify(
            'error',
            err instanceof ApiError ? err.message : 'Client not found',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [selectedClientId, refreshTick, onNotify]);

  const visibleDetail = selectedClientId ? detailClient : null;

  const openCreateForm = () => {
    setEditingClient(null);
    setName('');
    setPhone('');
    setEmail('');
    setGstin('');
    setStateCode('');
    setAddress('');
    setShowForm(true);
  };

  const openEditForm = (client: Client) => {
    setEditingClient(client);
    setName(client.name);
    setPhone(client.phone ?? '');
    setEmail(client.email ?? '');
    setGstin(client.gstin ?? '');
    setStateCode(client.stateCode ?? '');
    setAddress(client.address ?? '');
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingClient) {
        await api.updateClient(editingClient.id, {
          name: name.trim(),
          phone: phone.trim() || null,
          email: email.trim() || null,
          gstin: gstin.trim() ? gstin.trim().toUpperCase() : null,
          stateCode: stateCode || null,
          address: address.trim() || null,
        });
        onNotify('success', 'Client updated.');
      } else {
        await api.createClient({
          name: name.trim(),
          ...(phone.trim() ? { phone: phone.trim() } : {}),
          ...(email.trim() ? { email: email.trim() } : {}),
          ...(gstin.trim() ? { gstin: gstin.trim().toUpperCase() } : {}),
          ...(stateCode ? { stateCode } : {}),
          ...(address.trim() ? { address: address.trim() } : {}),
        });
        onNotify('success', 'Client created.');
      }
      setShowForm(false);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to save client';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deletingClient) return;
    setDeletingBusy(true);
    try {
      await api.deleteClient(deletingClient.id);
      onNotify('success', `Client "${deletingClient.name}" removed.`);
      if (detailClient?.id === deletingClient.id) {
        navigateTo('clients');
      }
      setDeletingClient(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to delete client';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="animate-enter space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Manage individual and corporate B2B travel clients (GSTIN optional)
        </p>
        <button
          type="button"
          disabled={!writeAllowed}
          onClick={openCreateForm}
          className="hk-btn hk-btn-md hk-btn-primary"
        >
          + Add Client
        </button>
      </div>

      {error && <ErrorBanner message={error} />}

      {showForm && (
        <section className="animate-enter hk-card">
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <h2 className="text-[14px] font-extrabold text-text">
              {editingClient
                ? `Edit Client: ${editingClient.name}`
                : 'New Client'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="hk-btn hk-btn-sm hk-btn-ghost"
            >
              Close
            </button>
          </div>
          <form onSubmit={handleSave} className="grid gap-4 p-6 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-2">
                Client Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Rohan Mehta"
                className="hk-input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-2">
                Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919820012345"
                className="hk-input num"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rohan@example.com"
                className="hk-input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-2">
                GSTIN (optional for individuals)
              </label>
              <input
                type="text"
                maxLength={15}
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                placeholder="27AABCU9603R1ZM"
                className="hk-input num uppercase"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-2">
                State
              </label>
              <select
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                className="hk-input"
              >
                <option value="">Auto / Select State</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-2">
                Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Powai, Mumbai"
                className="hk-input"
              />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="hk-btn hk-btn-md hk-btn-primary"
              >
                {saving
                  ? 'Saving...'
                  : editingClient
                    ? 'Save Changes'
                    : 'Create Client'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="hk-btn hk-btn-md hk-btn-outline"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {visibleDetail && (
        <section className="animate-enter hk-card border-primary-border">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-6 py-4">
            <div>
              <h2 className="font-display text-base font-bold text-text">
                {visibleDetail.name}
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Phone:{' '}
                <span className="num">{visibleDetail.phone || '—'}</span> ·
                Email: {visibleDetail.email || '—'} · GSTIN:{' '}
                <span className="num">
                  {visibleDetail.gstin || 'Unregistered'}
                </span>{' '}
                · State: <span className="num">{visibleDetail.stateCode || '—'}</span>
              </p>
              {visibleDetail.address && (
                <p className="mt-1 text-xs text-muted">{visibleDetail.address}</p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!writeAllowed}
                onClick={() => openEditForm(visibleDetail)}
                className="hk-btn hk-btn-sm hk-btn-outline"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => navigateTo('clients')}
                className="hk-btn hk-btn-sm hk-btn-ghost"
              >
                Back to List
              </button>
            </div>
          </div>

          <div className="p-6">
            <h3 className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.12em] text-faint">
              Recent Bookings ({visibleDetail.bookings?.length ?? 0})
            </h3>
            {!visibleDetail.bookings || visibleDetail.bookings.length === 0 ? (
              <p className="text-xs text-muted">
                No bookings for this client yet.
              </p>
            ) : (
              <div className="space-y-2">
                {visibleDetail.bookings.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => navigateTo('bookings', b.id)}
                    className="flex w-full items-center justify-between rounded-[var(--radius-ctrl)] border border-border bg-surface-2/60 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-surface-2"
                  >
                    <span className="font-semibold text-text">{b.title}</span>
                    <span className="text-muted">
                      {b.destination || '—'} · {formatDate(b.travelStart)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <section className="hk-card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
          className="flex flex-wrap gap-2 border-b border-border px-4 py-3.5"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client name, phone, email, or GSTIN..."
            className="hk-input-sm min-w-[240px] flex-1"
          />
          <button type="submit" className="hk-btn hk-btn-sm hk-btn-outline">
            Search
          </button>
          {appliedSearch && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setAppliedSearch('');
                setPage(1);
              }}
              className="hk-btn hk-btn-sm hk-btn-ghost"
            >
              Clear
            </button>
          )}
        </form>

        {loading ? (
          <div className="p-4">
            <LoadingSkeleton rows={4} />
          </div>
        ) : clients.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No clients found"
              description="Add your first client or adjust your search filter."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-surface-2/50">
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Client Name
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Phone
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Email
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      GSTIN
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      State
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client) => (
                    <tr
                      key={client.id}
                      className="transition-colors hover:bg-surface-2"
                    >
                      <td className="border-t border-border px-4 py-[15px] text-[13px] font-semibold text-text">
                        {client.name}
                      </td>
                      <td className="num border-t border-border px-4 py-[15px] text-[13px] text-text-2">
                        {client.phone || '—'}
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-[13px] text-muted">
                        {client.email || '—'}
                      </td>
                      <td className="num border-t border-border px-4 py-[15px] text-[13px] text-text-2">
                        {client.gstin || '—'}
                      </td>
                      <td className="num border-t border-border px-4 py-[15px] text-[13px] text-muted">
                        {client.stateCode || '—'}
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigateTo('clients', client.id)}
                            className="hk-btn hk-btn-sm hk-btn-outline h-7 px-2.5 text-[11.5px]"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            disabled={!writeAllowed}
                            onClick={() => openEditForm(client)}
                            className="hk-btn hk-btn-sm hk-btn-outline h-7 px-2.5 text-[11.5px]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={!writeAllowed}
                            onClick={() => setDeletingClient(client)}
                            className="hk-btn hk-btn-sm hk-btn-danger h-7 px-2.5 text-[11.5px]"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={page}
              totalPages={totalPages}
              total={total}
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deletingClient)}
        title="Soft-Delete Client"
        description={`Delete client "${deletingClient?.name}"? Existing bookings and invoices remain intact in the database.`}
        confirmLabel="Delete Client"
        tone="danger"
        busy={deletingBusy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeletingClient(null)}
      />
    </div>
  );
}
