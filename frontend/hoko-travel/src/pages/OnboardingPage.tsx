import { useState } from 'react';
import { ApiError, api } from '../lib/api';
import { INDIAN_STATES } from '../lib/format';

interface OnboardingPageProps {
  onBusinessCreated: (businessId: string) => void;
  onCancel?: () => void;
}

export function OnboardingPage({
  onBusinessCreated,
  onCancel,
}: OnboardingPageProps) {
  const [name, setName] = useState('');
  const [gstin, setGstin] = useState('');
  const [stateCode, setStateCode] = useState('27');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNo, setBankAccountNo] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [invoicePrefix, setInvoicePrefix] = useState('INV');
  const [proformaPrefix, setProformaPrefix] = useState('PI');
  const [receiptPrefix, setReceiptPrefix] = useState('RCP');
  const [defaultDueDays, setDefaultDueDays] = useState('7');
  const [terms, setTerms] = useState(
    '50% advance on confirmation, balance 7 days before departure.',
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedDueDays = Number(defaultDueDays);
    if (
      !Number.isInteger(parsedDueDays) ||
      parsedDueDays < 0 ||
      parsedDueDays > 365
    ) {
      setError('Default payment due days must be an integer between 0 and 365.');
      return;
    }

    setSaving(true);
    try {
      const created = await api.createBusiness({
        name: name.trim(),
        ...(gstin.trim() ? { gstin: gstin.trim().toUpperCase() } : {}),
        ...(stateCode ? { stateCode } : {}),
        ...(address.trim() ? { address: address.trim() } : {}),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        ...(email.trim() ? { email: email.trim() } : {}),
      });

      await api.updateCurrentBusiness({
        ...(upiId.trim() ? { upiId: upiId.trim() } : {}),
        ...(bankName.trim() ? { bankName: bankName.trim() } : {}),
        ...(bankAccountNo.trim()
          ? { bankAccountNo: bankAccountNo.trim() }
          : {}),
        ...(bankIfsc.trim() ? { bankIfsc: bankIfsc.trim().toUpperCase() } : {}),
        invoicePrefix: invoicePrefix.trim().toUpperCase() || 'INV',
        proformaPrefix: proformaPrefix.trim().toUpperCase() || 'PI',
        receiptPrefix: receiptPrefix.trim().toUpperCase() || 'RCP',
        defaultDueDays: parsedDueDays,
        ...(terms.trim() ? { terms: terms.trim() } : {}),
      });

      onBusinessCreated(created.id);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to create business',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-enter hk-card mx-auto max-w-3xl shadow-[var(--shadow-md)]">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-6 py-5">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">
            15-Day Free Trial
          </span>
          <h1 className="mt-0.5 font-display text-xl font-bold tracking-[-0.02em] text-text">
            Agency Onboarding
          </h1>
          <p className="mt-1 text-xs text-muted">
            Configure your travel agency profile, GST registration, bank/UPI
            details, and document numbering prefixes.
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="hk-btn hk-btn-sm hk-btn-outline"
          >
            Cancel
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 p-6">
        {error && (
          <div
            role="alert"
            className="rounded-[var(--radius-ctrl)] border border-border bg-danger-soft px-4 py-3 text-xs font-semibold text-danger"
          >
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-text-2">
              Business Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Hoko Holidays Pvt Ltd"
              className="hk-input"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text-2">
              GSTIN (optional)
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
              {INDIAN_STATES.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.code} — {st.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text-2">
              Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+912226401234"
              className="hk-input num"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text-2">
              Business Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="billing@agency.in"
              className="hk-input"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-text-2">
              Office Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="402 Linking Road, Bandra West, Mumbai 400050"
              className="hk-input"
            />
          </div>
        </div>

        <div className="border-t border-border pt-5">
          <h2 className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.12em] text-faint">
            Bank &amp; UPI Collection Details
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="UPI ID (e.g. agency@upi)"
              className="hk-input"
            />
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="Bank Name"
              className="hk-input"
            />
            <input
              type="text"
              value={bankAccountNo}
              onChange={(e) => setBankAccountNo(e.target.value)}
              placeholder="Bank Account Number"
              className="hk-input num"
            />
            <input
              type="text"
              maxLength={11}
              value={bankIfsc}
              onChange={(e) => setBankIfsc(e.target.value)}
              placeholder="IFSC (e.g. HDFC0000123)"
              className="hk-input num uppercase"
            />
          </div>
        </div>

        <div className="border-t border-border pt-5">
          <h2 className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.12em] text-faint">
            Numbering &amp; Invoice Defaults
          </h2>
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted">
                Tax Invoice Prefix
              </label>
              <input
                type="text"
                maxLength={16}
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value)}
                className="hk-input num uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted">
                Proforma Prefix
              </label>
              <input
                type="text"
                maxLength={16}
                value={proformaPrefix}
                onChange={(e) => setProformaPrefix(e.target.value)}
                className="hk-input num uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted">
                Receipt Prefix
              </label>
              <input
                type="text"
                maxLength={16}
                value={receiptPrefix}
                onChange={(e) => setReceiptPrefix(e.target.value)}
                className="hk-input num uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted">
                Default Due Days
              </label>
              <input
                type="number"
                min={0}
                max={365}
                value={defaultDueDays}
                onChange={(e) => setDefaultDueDays(e.target.value)}
                className="hk-input num"
              />
            </div>
          </div>
          <div className="mt-3">
            <label className="mb-1.5 block text-xs font-semibold text-text-2">
              Terms &amp; Conditions
            </label>
            <textarea
              rows={2}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="hk-textarea"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="hk-btn hk-btn-lg hk-btn-primary w-full"
        >
          {saving ? 'Creating Agency...' : 'Complete Agency Onboarding'}
        </button>
      </form>
    </div>
  );
}
