// ============================================================
// Settings — lets the owner customize the shop profile that
// appears on printed pawn contracts (name, address, phone, logo,
// terms text, accent color).
// ============================================================

import { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { Link } from 'react-router-dom';
import { Upload, Save, ArrowLeft, Maximize2, X } from 'lucide-react';
import api from '../api/client';
import Toast from '../components/Toast';
import ContractDocument from '../components/ContractDocument';

// Sample contract used only to render the live PDF preview.
const SAMPLE = {
  contract_number: 'PWN-2026-0001',
  start_date: '2026-06-08',
  due_date: '2026-07-08',
  term_days: 30,
  principal_amount: 500,
  interest_rate_percentage: 10,
  term_interest: 50,
  customer: {
    first_name: 'Sok',
    last_name: 'Dara',
    phone: '012 345 678',
    national_id: '012345678',
    address: 'Phnom Penh, Cambodia',
  },
  item: {
    item_name: 'iPhone 13 Pro',
    category: 'Phone',
    serial_number: '356xxxxxxxxx',
    condition: 'Good',
    storage_location_tag: 'Shelf A-12',
  },
};

export default function Settings() {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState(null);
  const [fullPreview, setFullPreview] = useState(false);

  useEffect(() => {
    api.get('/settings').then(({ data }) => setForm(data));
  }, []);

  if (!form) {
    return <div className="card text-center text-gray-400">Loading settings…</div>;
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function handleLogo(e) {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/uploads', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, logo_url: data.url }));
    } catch {
      setToast({ type: 'error', message: 'Logo upload failed.' });
    } finally {
      setUploading(false);
    }
    e.target.value = '';
  }

  async function save() {
    setSaving(true);
    try {
      const { data } = await api.put('/settings', form);
      setForm(data);
      setToast({ type: 'success', message: 'Settings saved. They now appear on PDF documents.' });
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.error || 'Failed to save.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full">
      <Link to="/" className="btn-secondary mb-4 inline-flex">
        <ArrowLeft size={16} /> Back to Active Contracts
      </Link>
      <h1 className="mb-1 text-2xl font-bold text-gray-800 dark:text-gray-100">Shop Settings</h1>
      <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
        Edit the details below — the live preview on the right shows exactly how the PDF will look.
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
      <div className="card space-y-5">
        {/* Logo */}
        <div className="flex items-center gap-4">
          {form.logo_url ? (
            <img
              src={form.logo_url}
              alt="logo"
              className="h-20 w-20 rounded-lg object-contain ring-1 ring-gray-200"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400 ring-1 ring-gray-200">
              No logo
            </div>
          )}
          <label className="btn-secondary cursor-pointer">
            <Upload size={16} /> {uploading ? 'Uploading…' : 'Upload logo'}
            <input type="file" accept="image/*" className="hidden" onChange={handleLogo} />
          </label>
        </div>

        <div>
          <label className="label">Shop name</label>
          <input className="input" value={form.shop_name || ''} onChange={set('shop_name')} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Phone</label>
            <input className="input" value={form.shop_phone || ''} onChange={set('shop_phone')} />
          </div>
          <div>
            <label className="label">Accent color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                className="h-10 w-14 cursor-pointer rounded border border-gray-300"
                value={form.accent_color || '#111827'}
                onChange={set('accent_color')}
              />
              <span className="text-sm text-gray-500">{form.accent_color}</span>
            </div>
          </div>
        </div>
        <div>
          <label className="label">Address</label>
          <input className="input" value={form.shop_address || ''} onChange={set('shop_address')} />
        </div>
        <div>
          <label className="label">Document title (on the PDF)</label>
          <input className="input" value={form.doc_title || ''} onChange={set('doc_title')} />
        </div>
        <div>
          <label className="label">Footer note (on the PDF)</label>
          <input className="input" value={form.footer_note || ''} onChange={set('footer_note')} />
        </div>
        <div>
          <label className="label">Terms &amp; Conditions (one rule per line)</label>
          <textarea
            className="input"
            rows={6}
            value={form.terms || ''}
            onChange={set('terms')}
          />
          <p className="mt-1 text-xs text-gray-400">
            You can write Khmer and English together. Each line becomes a bullet on the contract.
          </p>
        </div>

        <div className="flex justify-end">
          <button className="btn-primary" onClick={save} disabled={saving}>
            <Save size={16} /> {saving ? 'Saving…' : 'Save Settings'}
          </button>
        </div>
      </div>

      {/* Live preview — same component used for the real PDF */}
      <div className="min-w-0">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-600 dark:text-gray-300">
            Live preview · how the PDF looks
          </span>
          <button
            onClick={() => setFullPreview(true)}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            <Maximize2 size={14} /> View full size
          </button>
        </div>
        {/* Click anywhere on the preview to open the full-size view. */}
        <div
          onClick={() => setFullPreview(true)}
          title="Click to view full size"
          className="-mx-4 cursor-zoom-in rounded-none border-y border-gray-200 bg-gray-200 p-1 sm:mx-0 sm:rounded-xl sm:border sm:p-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-7rem)] lg:overflow-auto dark:border-gray-700 dark:bg-gray-700"
        >
          <ScaledDoc>
            <ContractDocument contract={SAMPLE} shop={form} />
          </ScaledDoc>
        </div>
      </div>
      </div>

      {/* Full-size preview modal (scrollable; pinch-zoom on phones) */}
      {fullPreview && (
        <div
          className="fixed inset-0 z-[80] overflow-auto bg-black/70 p-4"
          onClick={() => setFullPreview(false)}
        >
          <button
            onClick={() => setFullPreview(false)}
            className="fixed right-4 top-4 z-[81] flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-700 shadow-lg hover:bg-gray-100"
          >
            <X size={20} />
          </button>
          <div className="my-2 w-fit" onClick={(e) => e.stopPropagation()}>
            {/* Full size (794px). The overlay scrolls; pinch-zoom on phones. */}
            <div style={{ width: 794 }}>
              <ContractDocument contract={SAMPLE} shop={form} />
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

// Renders the contract document at its full design width (794px) and
// scales it with a CSS transform. It never shrinks below `minWidth`
// (so text stays readable on phones) — when the container is narrower,
// the parent box scrolls horizontally instead of squishing the layout.
function ScaledDoc({ children, designWidth = 794, minWidth = 0 }) {
  const measureRef = useRef(null); // full-width, measures available space
  const innerRef = useRef(null);
  const [scale, setScale] = useState(0.5);
  const [dims, setDims] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const update = () => {
      const avail = measureRef.current ? measureRef.current.clientWidth : designWidth;
      const target = Math.max(avail, minWidth); // keep it readable
      const s = Math.min(1, target / designWidth);
      const h = innerRef.current ? innerRef.current.offsetHeight : 0;
      setScale(s);
      setDims({ w: designWidth * s, h: h * s });
    };
    update();
    const ro = new ResizeObserver(update);
    if (measureRef.current) ro.observe(measureRef.current);
    if (innerRef.current) ro.observe(innerRef.current);
    return () => ro.disconnect();
  }, [designWidth, minWidth]);

  return (
    <div ref={measureRef} className="w-full">
      <div style={{ width: dims.w, height: dims.h }}>
        <div
          ref={innerRef}
          style={{ width: designWidth, transformOrigin: 'top left', transform: `scale(${scale})` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
