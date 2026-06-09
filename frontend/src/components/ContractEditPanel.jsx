// ============================================================
// Full contract edit slide-over: Customer + Item + Loan terms,
// all editable in one place. Saves via PUT /api/contracts/:id/full.
// ============================================================

import { useState, useEffect } from 'react';
import { X, User, Package, DollarSign, Camera, Upload } from 'lucide-react';
import api from '../api/client';

// Add N days to a 'YYYY-MM-DD' date.
function addDays(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// Whole days between two 'YYYY-MM-DD' dates (b - a).
function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / (1000 * 60 * 60 * 24));
}

export default function ContractEditPanel({ open, contract, onClose, onSaved }) {
  const [customer, setCustomer] = useState({});
  const [item, setItem] = useState({});
  const [terms, setTerms] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(''); // '', 'id', 'item'
  const [error, setError] = useState('');

  // Load values when a contract is opened.
  useEffect(() => {
    if (!contract) return;
    setCustomer({ ...contract.customer });
    setItem({ ...contract.item });
    setTerms({
      principal_amount: contract.principal_amount,
      interest_rate_percentage: contract.interest_rate_percentage,
      start_date: contract.start_date,
      due_date: contract.due_date,
    });
    setError('');
  }, [contract]);

  if (!open) return null;

  // Live preview of the prorated interest (matches the backend math).
  const termDays =
    terms.start_date && terms.due_date ? Math.max(1, daysBetween(terms.start_date, terms.due_date)) : 0;
  const termInterest =
    terms.principal_amount && terms.interest_rate_percentage && termDays
      ? (Number(terms.principal_amount) * Number(terms.interest_rate_percentage) * termDays) / 100 / 30
      : 0;

  const setC = (k) => (e) => setCustomer({ ...customer, [k]: e.target.value });
  const setI = (k) => (e) => setItem({ ...item, [k]: e.target.value });
  const setT = (k) => (e) => setTerms({ ...terms, [k]: e.target.value });

  // Changing the start date shifts the due date by +30 days (still editable).
  const setStartDate = (e) => {
    const start = e.target.value;
    setTerms((prev) => ({ ...prev, start_date: start, due_date: addDays(start, 30) }));
  };

  async function upload(file, kind) {
    setUploading(kind);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/uploads', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (kind === 'id') setCustomer((p) => ({ ...p, national_id_photo_url: data.url }));
      else setItem((p) => ({ ...p, photo_url: data.url }));
    } catch {
      setError('Photo upload failed.');
    } finally {
      setUploading('');
    }
  }

  async function save() {
    setSaving(true);
    setError('');
    try {
      const data = await api.put(`/contracts/${contract.id}/full`, {
        customer,
        item,
        principal_amount: Number(terms.principal_amount),
        interest_rate_percentage: Number(terms.interest_rate_percentage),
        start_date: terms.start_date,
        due_date: terms.due_date,
      });
      onSaved?.(data.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[65] flex justify-end bg-black/40" onClick={onClose}>
      <div
        className="h-full w-full max-w-lg overflow-y-auto bg-white shadow-2xl animate-[fadeIn_0.15s_ease-out] dark:bg-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-700 dark:bg-gray-800">
          <div>
            <h3 className="font-semibold text-gray-800 dark:text-gray-100">Edit Contract</h3>
            <p className="text-xs text-gray-400">{contract?.contract_number}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
          )}

          {/* CUSTOMER */}
          <Section icon={User} title="Customer">
            <div className="grid grid-cols-2 gap-3">
              <Field label="First name"><input className="input" value={customer.first_name || ''} onChange={setC('first_name')} /></Field>
              <Field label="Last name"><input className="input" value={customer.last_name || ''} onChange={setC('last_name')} /></Field>
              <Field label="Phone"><input className="input" value={customer.phone || ''} onChange={setC('phone')} /></Field>
              <Field label="National ID"><input className="input" value={customer.national_id || ''} onChange={setC('national_id')} /></Field>
            </div>
            <PhotoField
              label="National ID photo"
              url={customer.national_id_photo_url}
              uploading={uploading === 'id'}
              onPick={(f) => upload(f, 'id')}
            />
            <Field label="Address"><textarea className="input" rows={2} value={customer.address || ''} onChange={setC('address')} /></Field>
          </Section>

          {/* ITEM */}
          <Section icon={Package} title="Item">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category"><input className="input" value={item.category || ''} onChange={setI('category')} /></Field>
              <Field label="Item name"><input className="input" value={item.item_name || ''} onChange={setI('item_name')} /></Field>
              <Field label="Serial / IMEI"><input className="input" value={item.serial_number || ''} onChange={setI('serial_number')} /></Field>
              <Field label="Condition"><input className="input" value={item.condition || ''} onChange={setI('condition')} /></Field>
              <Field label="Storage location tag"><input className="input" value={item.storage_location_tag || ''} onChange={setI('storage_location_tag')} /></Field>
            </div>
            <PhotoField
              label="Item photo"
              url={item.photo_url}
              uploading={uploading === 'item'}
              onPick={(f) => upload(f, 'item')}
            />
          </Section>

          {/* LOAN TERMS */}
          <Section icon={DollarSign} title="Loan Terms">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Principal amount (USD)"><input type="number" min="0" className="input" value={terms.principal_amount || ''} onChange={setT('principal_amount')} /></Field>
              <Field label="Monthly interest rate (%)"><input type="number" min="0" className="input" value={terms.interest_rate_percentage || ''} onChange={setT('interest_rate_percentage')} /></Field>
              <Field label="Start date"><input type="date" className="input" value={terms.start_date || ''} onChange={setStartDate} /></Field>
              <Field label="Due date (Deadline)"><input type="date" className="input" value={terms.due_date || ''} onChange={setT('due_date')} /></Field>
            </div>

            {/* Live interest summary (same as the New Pawn Loan form) */}
            <div className="rounded-lg bg-indigo-50 p-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Term length</span>
                <span className="font-semibold text-gray-800">{termDays} days</span>
              </div>
              <div className="mt-1 flex justify-between text-sm">
                <span className="text-gray-600">Interest for this term</span>
                <span className="font-semibold text-indigo-700">${termInterest.toFixed(2)}</span>
              </div>
              <div className="mt-1 flex justify-between text-sm">
                <span className="text-gray-600">Due date (Deadline)</span>
                <span className="font-semibold text-gray-800">{terms.due_date || '—'}</span>
              </div>
              <p className="mt-2 text-xs text-gray-400">
                Interest = principal × {terms.interest_rate_percentage || 0}% × ({termDays}÷30 days)
              </p>
            </div>
          </Section>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 flex justify-end gap-3 border-t bg-white px-6 py-4 dark:border-gray-700 dark:bg-gray-800">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-200">
        <Icon size={16} className="text-indigo-600" /> {title}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

function PhotoField({ label, url, uploading, onPick }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex items-center gap-2">
        <label className="btn-secondary cursor-pointer !px-3 !py-1.5 text-xs">
          <Camera size={14} /> Take Photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => e.target.files[0] && onPick(e.target.files[0])}
          />
        </label>
        <label className="btn-secondary cursor-pointer !px-3 !py-1.5 text-xs">
          <Upload size={14} /> Upload
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files[0] && onPick(e.target.files[0])}
          />
        </label>
        {uploading && <span className="text-xs text-indigo-500">Uploading…</span>}
      </div>
      {url && (
        <img src={url} alt={label} className="mt-2 max-h-40 w-auto max-w-full rounded-lg ring-1 ring-gray-200" />
      )}
    </div>
  );
}
