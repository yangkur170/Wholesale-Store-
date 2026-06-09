// ============================================================
// Slide-over panel showing a customer's full details, editable.
// Opens from the right. Saves via PUT /api/customers/:id.
//   props:
//     open     - boolean
//     customer - the customer object to edit
//     context  - { contract_number, item_name } shown read-only for reference
//     onClose  - close callback
//     onSaved  - called with the updated customer after a successful save
// ============================================================

import { useState, useEffect } from 'react';
import { X, User, Upload, Camera } from 'lucide-react';
import api from '../api/client';

export default function CustomerEditPanel({ open, customer, context, onClose, onSaved }) {
  const [form, setForm] = useState(customer || {});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [idUploading, setIdUploading] = useState(false);
  const [error, setError] = useState('');

  // Reset the form whenever a different customer is opened.
  useEffect(() => {
    setForm(customer || {});
    setError('');
  }, [customer]);

  if (!open) return null;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function handlePhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/uploads', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, photo_url: data.url }));
    } catch {
      setError('Photo upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function handleIdPhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    setIdUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/uploads', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, national_id_photo_url: data.url }));
    } catch {
      setError('National ID photo upload failed.');
    } finally {
      setIdUploading(false);
    }
    e.target.value = '';
  }

  async function save() {
    setSaving(true);
    setError('');
    try {
      const { data } = await api.put(`/customers/${customer.id}`, {
        first_name: form.first_name,
        last_name: form.last_name,
        phone: form.phone,
        national_id: form.national_id,
        national_id_photo_url: form.national_id_photo_url,
        address: form.address,
        photo_url: form.photo_url,
      });
      onSaved?.(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[65] flex justify-end bg-black/40"
      onClick={onClose}
    >
      <div
        className="h-full w-full max-w-md overflow-y-auto bg-white shadow-2xl animate-[fadeIn_0.15s_ease-out] dark:bg-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
              <User size={18} />
            </span>
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-gray-100">Edit Customer</h3>
              {context && (
                <p className="text-xs text-gray-400">
                  {context.contract_number} · {context.item_name}
                </p>
              )}
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-6">
          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
          )}

          {/* Photo */}
          <div className="flex items-center gap-4">
            {form.photo_url ? (
              <img
                src={form.photo_url}
                alt="customer"
                className="h-20 w-20 rounded-full object-cover ring-1 ring-gray-200"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-slate-400 ring-1 ring-gray-200">
                <User size={28} />
              </div>
            )}
            <label className="btn-secondary cursor-pointer">
              <Upload size={16} /> {uploading ? 'Uploading…' : 'Change photo'}
              <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">First name</label>
              <input className="input" value={form.first_name || ''} onChange={set('first_name')} />
            </div>
            <div>
              <label className="label">Last name</label>
              <input className="input" value={form.last_name || ''} onChange={set('last_name')} />
            </div>
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" value={form.phone || ''} onChange={set('phone')} />
          </div>
          <div>
            <label className="label">National ID</label>
            <input className="input" value={form.national_id || ''} onChange={set('national_id')} />
            <div className="mt-2 flex items-center gap-2">
              <label className="btn-secondary cursor-pointer !px-3 !py-1.5 text-xs">
                <Camera size={14} /> Take Photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleIdPhoto}
                />
              </label>
              <label className="btn-secondary cursor-pointer !px-3 !py-1.5 text-xs">
                <Upload size={14} /> Upload
                <input type="file" accept="image/*" className="hidden" onChange={handleIdPhoto} />
              </label>
              {idUploading && <span className="text-xs text-indigo-500">Uploading…</span>}
            </div>
            {form.national_id_photo_url && (
              <img
                src={form.national_id_photo_url}
                alt="National ID"
                className="mt-2 max-h-72 w-auto max-w-full rounded-lg ring-1 ring-gray-200"
              />
            )}
          </div>
          <div>
            <label className="label">Address</label>
            <textarea className="input" rows={3} value={form.address || ''} onChange={set('address')} />
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 flex justify-end gap-3 border-t bg-white px-6 py-4 dark:border-gray-700 dark:bg-gray-800">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="btn-primary" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
