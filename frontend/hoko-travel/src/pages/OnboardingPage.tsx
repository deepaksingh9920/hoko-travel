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

      // Apply extended business settings (UPI, bank, prefixes, terms, due days)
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
    <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Agency Onboarding
          </h1>
          <p className="text-xs text-slate-500">
            Configure your travel agency profile, GST registration, bank/UPI
            details, and document numbering prefixes. New agencies start with a
            15-day free trial.
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Business Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Hoko Holidays Pvt Ltd"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              GSTIN (optional)
            </label>
            <input
              type="text"
              maxLength={15}
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              placeholder="27AABCU9603R1ZM"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              State
            </label>
            <select
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.code} — {st.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+912226401234"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Business Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="billing@agency.in"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Office Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="402 Linking Road, Bandra West, Mumbai 400050"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Bank & UPI Collection Details
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="UPI ID (e.g. agency@upi)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="Bank Name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={bankAccountNo}
              onChange={(e) => setBankAccountNo(e.target.value)}
              placeholder="Bank Account Number"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              maxLength={11}
              value={bankIfsc}
              onChange={(e) => setBankIfsc(e.target.value)}
              placeholder="IFSC (e.g. HDFC0000123)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Numbering & Invoice Defaults
          </h2>
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] text-slate-600">
                Tax Invoice Prefix
              </label>
              <input
                type="text"
                maxLength={16}
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-600">
                Proforma Prefix
              </label>
              <input
                type="text"
                maxLength={16}
                value={proformaPrefix}
                onChange={(e) => setProformaPrefix(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-600">
                Receipt Prefix
              </label>
              <input
                type="text"
                maxLength={16}
                value={receiptPrefix}
                onChange={(e) => setReceiptPrefix(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-600">
                Default Due Days
              </label>
              <input
                type="number"
                min={0}
                max={365}
                value={defaultDueDays}
                onChange={(e) => setDefaultDueDays(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="mt-3">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Terms & Conditions
            </label>
            <textarea
              rows={2}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {saving ? 'Creating Agency...' : 'Complete Agency Onboarding'}
        </button>
      </form>
    </div>
  );
}
