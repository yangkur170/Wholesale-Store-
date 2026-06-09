// ============================================================
// New Pawn Loan — a 3-step wizard:
//   1) Customer details
//   2) Item details (+ optional photo upload)
//   3) Loan & interest terms  ->  live interest preview  ->  submit
// On submit it creates customer + item + contract in ONE API call.
// ============================================================

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Upload } from 'lucide-react';
import api from '../api/client';

const STEPS = ['Customer', 'Item', 'Loan Terms'];

// localStorage key for the in-progress draft. Lets the admin leave
// this page and come back without losing what they already typed.
const DRAFT_KEY = 'newLoanDraft';

// Add N days to a 'YYYY-MM-DD' date and return 'YYYY-MM-DD'.
function addDays(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// Whole days between two 'YYYY-MM-DD' dates (b - a).
function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / (1000 * 60 * 60 * 24));
}

const todayStr = new Date().toISOString().slice(0, 10);

// Load any saved draft (so refresh / navigation keeps the form data).
function loadDraft() {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY)) || {};
  } catch {
    return {};
  }
}

export default function NewLoan() {
  const navigate = useNavigate();
  const draft = loadDraft(); // restore previously-typed values, if any

  const [step, setStep] = useState(draft.step ?? 0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // --- Form state (initialised from the saved draft when present) ---
  const [customer, setCustomer] = useState(
    draft.customer ?? {
      first_name: '',
      last_name: '',
      phone: '',
      national_id: '',
      national_id_photo_url: '',
      address: '',
    }
  );
  const [idUploading, setIdUploading] = useState(false);
  const [item, setItem] = useState(
    draft.item ?? {
      category: '',
      item_name: '',
      serial_number: '',
      condition: '',
      storage_location_tag: '',
      description: '',
      photo_url: '',
    }
  );
  const [terms, setTerms] = useState(
    draft.terms ?? {
      principal_amount: '',
      interest_rate_percentage: '',
      start_date: todayStr,
      due_date: addDays(todayStr, 30), // ថ្ងៃកំណត់ — defaults to start + 30 days
    }
  );
  const [uploading, setUploading] = useState(false);

  // Persist the draft on every change so leaving the page keeps the data.
  useEffect(() => {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ step, customer, item, terms })
    );
  }, [step, customer, item, terms]);

  // Live interest preview, prorated by the agreed term (matches backend):
  //   interest = principal * (rate% / 100) * (termDays / 30)
  const termDays = Math.max(1, daysBetween(terms.start_date, terms.due_date));
  const termInterest =
    terms.principal_amount && terms.interest_rate_percentage
      ? (Number(terms.principal_amount) * Number(terms.interest_rate_percentage) * termDays) / 100 / 30
      : 0;

  // --- Field helpers ---
  const setC = (k) => (e) => setCustomer({ ...customer, [k]: e.target.value });
  const setI = (k) => (e) => setItem({ ...item, [k]: e.target.value });
  const setT = (k) => (e) => setTerms({ ...terms, [k]: e.target.value });

  // Changing the start date auto-shifts the due date by +30 days.
  // (The admin can still override the due date manually afterwards.)
  const setStartDate = (e) => {
    const start = e.target.value;
    setTerms((prev) => ({ ...prev, start_date: start, due_date: addDays(start, 30) }));
  };

  // Remove the saved draft (called after a successful create or on cancel).
  const clearDraft = () => localStorage.removeItem(DRAFT_KEY);

  // Upload (or camera-capture) a National ID photo -> customer.national_id_photo_url.
  async function handleIdPhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    setIdUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/uploads', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCustomer((prev) => ({ ...prev, national_id_photo_url: data.url }));
    } catch {
      setError('National ID photo upload failed.');
    } finally {
      setIdUploading(false);
    }
    e.target.value = ''; // allow re-selecting the same file
  }

  // Upload the chosen image file, store the returned URL in item.photo_url.
  async function handleImage(e) {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/uploads', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setItem((prev) => ({ ...prev, photo_url: data.url }));
    } catch (err) {
      setError('Image upload failed.');
    } finally {
      setUploading(false);
    }
  }

  // Validate the current step before advancing.
  function canNext() {
    if (step === 0)
      return customer.first_name && customer.last_name && customer.phone;
    if (step === 1) return item.category && item.item_name;
    return true;
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError('');
    try {
      await api.post('/contracts', {
        customer,
        item,
        principal_amount: Number(terms.principal_amount),
        interest_rate_percentage: Number(terms.interest_rate_percentage),
        start_date: terms.start_date,
        due_date: terms.due_date,
      });
      clearDraft(); // success: discard the saved draft
      navigate('/'); // back to the active contracts list
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create the loan.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-2xl font-bold text-gray-800 dark:text-gray-100">New Pawn Loan</h1>
      <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
        Create a new pawn ticket in three quick steps.
      </p>

      {/* Step indicator */}
      <div className="mb-6 flex items-center gap-2">
        {STEPS.map((label, i) => (
          <div key={label} className="flex flex-1 items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                i <= step ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}
            >
              {i + 1}
            </div>
            <span
              className={`text-sm font-medium ${
                i <= step ? 'text-indigo-700' : 'text-gray-400'
              }`}
            >
              {label}
            </span>
            {i < STEPS.length - 1 && <div className="h-px flex-1 bg-gray-200" />}
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="card">
        {/* STEP 1: CUSTOMER */}
        {step === 0 && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">First name *</label>
              <input className="input" value={customer.first_name} onChange={setC('first_name')} />
            </div>
            <div>
              <label className="label">Last name *</label>
              <input className="input" value={customer.last_name} onChange={setC('last_name')} />
            </div>
            <div>
              <label className="label">Phone *</label>
              <input className="input" value={customer.phone} onChange={setC('phone')} />
            </div>
            <div>
              <label className="label">National ID</label>
              <input className="input" value={customer.national_id} onChange={setC('national_id')} />
              {/* Take a photo (camera) or upload a file of the ID card */}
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
              {customer.national_id_photo_url && (
                <img
                  src={customer.national_id_photo_url}
                  alt="National ID"
                  className="mt-2 max-h-80 w-auto max-w-full rounded-lg ring-1 ring-gray-200"
                />
              )}
            </div>
            <div className="col-span-2">
              <label className="label">Address</label>
              <input className="input" value={customer.address} onChange={setC('address')} />
            </div>
          </div>
        )}

        {/* STEP 2: ITEM */}
        {step === 1 && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Category *</label>
              <input className="input" placeholder="Phone, Jewelry, Motorbike…" value={item.category} onChange={setI('category')} />
            </div>
            <div>
              <label className="label">Item name *</label>
              <input className="input" value={item.item_name} onChange={setI('item_name')} />
            </div>
            <div>
              <label className="label">Serial / IMEI</label>
              <input className="input" value={item.serial_number} onChange={setI('serial_number')} />
            </div>
            <div>
              <label className="label">Condition</label>
              <input className="input" placeholder="Good, Fair…" value={item.condition} onChange={setI('condition')} />
            </div>
            <div>
              <label className="label">Storage location tag</label>
              <input className="input" placeholder="Shelf A-12" value={item.storage_location_tag} onChange={setI('storage_location_tag')} />
            </div>
            <div>
              <label className="label">Item photo</label>
              {/* Take a photo (camera) or upload an image of the item */}
              <div className="flex items-center gap-2">
                <label className="btn-secondary cursor-pointer !px-3 !py-1.5 text-xs">
                  <Camera size={14} /> Take Photo
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handleImage}
                  />
                </label>
                <label className="btn-secondary cursor-pointer !px-3 !py-1.5 text-xs">
                  <Upload size={14} /> Upload
                  <input type="file" accept="image/*" className="hidden" onChange={handleImage} />
                </label>
                {uploading && <span className="text-xs text-indigo-500">Uploading…</span>}
              </div>
              {item.photo_url && (
                <img
                  src={item.photo_url}
                  alt="item"
                  className="mt-2 max-h-48 w-auto max-w-full rounded-lg ring-1 ring-gray-200"
                />
              )}
            </div>
            <div className="col-span-2">
              <label className="label">Description</label>
              <textarea className="input" rows={2} value={item.description} onChange={setI('description')} />
            </div>
          </div>
        )}

        {/* STEP 3: TERMS */}
        {step === 2 && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Principal amount (USD) *</label>
              <input type="number" min="0" className="input" value={terms.principal_amount} onChange={setT('principal_amount')} />
            </div>
            <div>
              <label className="label">Monthly interest rate (%) *</label>
              <input type="number" min="0" className="input" value={terms.interest_rate_percentage} onChange={setT('interest_rate_percentage')} />
            </div>
            <div>
              <label className="label">Start date</label>
              <input type="date" className="input" value={terms.start_date} onChange={setStartDate} />
            </div>
            <div>
              <label className="label">Due date (Deadline) *</label>
              <input type="date" className="input" value={terms.due_date} onChange={setT('due_date')} />
              <p className="mt-1 text-xs text-gray-400">
                Auto-set to 30 days after start. You can change it.
              </p>
            </div>

            <div className="col-span-2 rounded-lg bg-indigo-50 p-4">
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
                <span className="font-semibold text-gray-800">{terms.due_date}</span>
              </div>
              <p className="mt-2 text-xs text-gray-400">
                Interest = principal × {terms.interest_rate_percentage || 0}% × ({termDays}÷30 days)
              </p>
            </div>
          </div>
        )}

        {/* Wizard navigation */}
        <div className="mt-6 flex justify-between">
          <button
            className="btn-secondary"
            onClick={() => {
              if (step === 0) {
                clearDraft(); // explicit cancel discards the draft
                navigate('/');
              } else {
                setStep(step - 1);
              }
            }}
          >
            {step === 0 ? 'Cancel' : 'Back'}
          </button>

          {step < STEPS.length - 1 ? (
            <button className="btn-primary" disabled={!canNext()} onClick={() => setStep(step + 1)}>
              Next
            </button>
          ) : (
            <button
              className="btn-primary"
              disabled={submitting || !terms.principal_amount || !terms.interest_rate_percentage || !terms.due_date}
              onClick={handleSubmit}
            >
              {submitting ? 'Creating…' : 'Create Pawn Loan'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
