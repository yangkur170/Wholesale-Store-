// ============================================================
// Active Contracts & Alerts dashboard.
//   - Summary cards (active / overdue / total lent)
//   - Table of contracts: overdue rows highlighted in red
//   - Quick actions: Pay Interest, Redeem, Forfeit (admin)
// ============================================================

import { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Plus, CreditCard, CheckCircle2, AlertTriangle, Wallet, FileText, ImageIcon, Pencil, Bell, Phone, X, MapPin, Printer, Trash2, User, FileEdit, Search } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import Toast from '../components/Toast';
import CustomerEditPanel from '../components/CustomerEditPanel';
import ContractEditPanel from '../components/ContractEditPanel';
import ContractDocument from '../components/ContractDocument';
import { exportElementToPdf } from '../utils/pdf';

const STATUS_STYLES = {
  open: 'bg-emerald-100 text-emerald-700',
  overdue: 'bg-red-100 text-red-700',
  closed: 'bg-gray-100 text-gray-500',
  forfeited: 'bg-amber-100 text-amber-700',
};

export default function Dashboard() {
  const { user } = useAuth();
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal + toast state (replaces native confirm()/alert()).
  const [dialog, setDialog] = useState(null); // pending confirmable action
  const [dialogLoading, setDialogLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [previewImg, setPreviewImg] = useState(null); // full-size image lightbox
  const [editContext, setEditContext] = useState(null); // customer edit panel
  const [editFull, setEditFull] = useState(null); // full contract edit panel
  const [showReminders, setShowReminders] = useState(false); // reminders panel
  const [search, setSearch] = useState(''); // customer search query
  const [printContract, setPrintContract] = useState(null); // contract to print as PDF
  const [settings, setSettings] = useState(null); // shop profile for the PDF

  // Load all contracts. We hit /overdue first so the backend flips any
  // newly-overdue contracts, then fetch the full list.
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      await api.get('/contracts/overdue'); // persist overdue flags
      const { data } = await api.get('/contracts');
      setContracts(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load contracts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Load the shop profile once (used on the printed PDF).
  useEffect(() => {
    api.get('/settings').then(({ data }) => setSettings(data)).catch(() => {});
  }, []);

  // Each action just opens the confirm dialog with its own config.
  const payInterest = (c) =>
    setDialog({
      title: 'Pay Interest',
      message: `Record this term's interest ($${c.term_interest}) for ${c.contract_number}? The due date will move forward ${c.term_days} days.`,
      confirmLabel: 'Pay Interest',
      tone: 'warning',
      successMsg: `Interest recorded for ${c.contract_number}.`,
      run: () => api.post('/payments', { contract_id: c.id, payment_type: 'interest' }),
    });

  const redeem = (c) =>
    setDialog({
      title: 'Redeem Contract',
      message: `Fully redeem ${c.contract_number}? The item will be returned to the customer and the contract closed.`,
      confirmLabel: 'Redeem',
      tone: 'primary',
      successMsg: `${c.contract_number} redeemed and closed.`,
      run: () => api.post('/payments', { contract_id: c.id, payment_type: 'total_redemption' }),
    });

  const forfeit = (c) =>
    setDialog({
      title: 'Forfeit Contract',
      message: `Forfeit ${c.contract_number}? The item will be moved to sales inventory. This action cannot be undone.`,
      confirmLabel: 'Forfeit',
      tone: 'danger',
      successMsg: `${c.contract_number} forfeited; item moved to sales inventory.`,
      run: () => api.post(`/contracts/${c.id}/forfeit`),
    });

  const removeContract = (c) =>
    setDialog({
      title: 'Delete Contract',
      message: `Permanently delete ${c.contract_number}? This removes the contract, its item and payment history. This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
      successMsg: `${c.contract_number} deleted.`,
      run: () => api.delete(`/contracts/${c.id}`),
    });

  // Runs the pending dialog action, then refreshes and shows a toast.
  async function handleConfirm() {
    if (!dialog) return;
    setDialogLoading(true);
    try {
      await dialog.run();
      const msg = dialog.successMsg;
      setDialog(null);
      setToast({ type: 'success', message: msg });
      await load();
    } catch (err) {
      setDialog(null);
      setToast({ type: 'error', message: err.response?.data?.error || 'Action failed.' });
    } finally {
      setDialogLoading(false);
    }
  }

  // Generate a high-resolution PDF of the contract and download it.
  useEffect(() => {
    if (!printContract) return;
    let cancelled = false;
    (async () => {
      try {
        setToast({ type: 'success', message: 'Generating high-resolution PDF…' });
        // Let the off-screen document render & images load first.
        await new Promise((r) => setTimeout(r, 350));
        if (cancelled) return;
        const el = document.getElementById('print-root');
        await exportElementToPdf(el, `${printContract.contract_number}.pdf`);
        if (!cancelled) setToast({ type: 'success', message: 'PDF downloaded.' });
      } catch (err) {
        if (!cancelled) setToast({ type: 'error', message: 'Could not generate the PDF.' });
      } finally {
        if (!cancelled) setPrintContract(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [printContract]);

  // Open the customer edit panel with context for reference.
  const openEdit = (c) =>
    setEditContext({
      customer: c.customer,
      contract_number: c.contract_number,
      item_name: c.item?.item_name,
    });

  // Reusable action buttons. `stacked` => full-width, vertical (mobile cards).
  // Edit is always available; pay/redeem/forfeit only on open contracts.
  function ActionButtons({ c, stacked }) {
    const closed = c.status === 'closed' || c.status === 'forfeited';
    const sz = stacked ? 16 : 14;
    const btn = stacked ? 'w-full justify-center !py-2.5 text-sm' : '!px-3 !py-1.5 text-xs';
    return (
      <div className={stacked ? 'flex flex-col gap-2' : 'flex flex-wrap justify-end gap-2'}>
        {!closed && (
          <>
            <button className={`btn-warning ${btn}`} onClick={() => payInterest(c)}>
              <CreditCard size={sz} /> Pay Interest
            </button>
            <button className={`btn-secondary ${btn}`} onClick={() => redeem(c)}>
              <CheckCircle2 size={sz} /> Redeem
            </button>
            {/* Forfeit only after grace period, admin only */}
            {c.can_forfeit && user?.role === 'admin' && (
              <button className={`btn-danger ${btn}`} onClick={() => forfeit(c)}>
                <AlertTriangle size={sz} /> Forfeit
              </button>
            )}
          </>
        )}
        {/* Edit customer info — available on every contract */}
        <button className={`btn-secondary ${btn}`} onClick={() => openEdit(c)}>
          <User size={sz} /> Client's Info
        </button>
        {/* Edit the whole contract (customer + item + loan terms) */}
        <button className={`btn-secondary ${btn}`} onClick={() => setEditFull(c)}>
          <FileEdit size={sz} /> Contract
        </button>
        {/* Export the pawn contract as a PDF */}
        <button className={`btn-secondary ${btn}`} onClick={() => setPrintContract(c)}>
          <Printer size={sz} /> Save PDF
        </button>
        {/* Delete the contract (admin only) */}
        {user?.role === 'admin' && (
          <button className={`btn-danger ${btn}`} onClick={() => removeContract(c)}>
            <Trash2 size={sz} /> Delete
          </button>
        )}
      </div>
    );
  }

  // --- Due-date reminders (overdue OR due within 3 days) ---
  const todayStr = new Date().toISOString().slice(0, 10);
  const daysUntil = (due) => Math.round((new Date(due) - new Date(todayStr)) / 86400000);
  const reminders = contracts
    .filter((c) => c.status === 'open' || c.status === 'overdue')
    .map((c) => ({ ...c, _due_in: daysUntil(c.due_date) }))
    .filter((c) => c._due_in <= 3) // overdue (negative) or due soon
    .sort((a, b) => a._due_in - b._due_in);

  // Fire a browser notification once per load when reminders exist & allowed.
  useEffect(() => {
    if (loading || !reminders.length) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const body = reminders
      .slice(0, 4)
      .map((c) => {
        const who = `${c.customer?.first_name} ${c.customer?.last_name}`;
        const when = c._due_in < 0 ? `${Math.abs(c._due_in)}d overdue` : c._due_in === 0 ? 'due today' : `due in ${c._due_in}d`;
        return `${who} — ${when}`;
      })
      .join('\n');
    new Notification(`🔔 ${reminders.length} pawn loan reminder(s)`, { body });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  // Ask the browser for permission to show desktop notifications.
  async function enableAlerts() {
    if (typeof Notification === 'undefined') {
      setToast({ type: 'error', message: 'Notifications are not supported in this browser.' });
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setToast({ type: 'success', message: 'Desktop alerts enabled.' });
    } else {
      setToast({ type: 'error', message: 'Alerts were not allowed.' });
    }
  }

  // --- Customer search (by full name / phone / national ID) ---
  const q = search.trim().toLowerCase();
  const visibleContracts = q
    ? contracts.filter((c) => {
        const name = `${c.customer?.first_name || ''} ${c.customer?.last_name || ''}`.toLowerCase();
        const phone = (c.customer?.phone || '').toLowerCase();
        const nid = (c.customer?.national_id || '').toLowerCase();
        return name.includes(q) || phone.includes(q) || nid.includes(q);
      })
    : contracts;

  // --- Summary metrics (always based on ALL contracts, not the filter) ---
  const activeCount = contracts.filter((c) => c.status === 'open' || c.status === 'overdue').length;
  const overdueCount = contracts.filter((c) => c.status === 'overdue').length;
  const totalLent = contracts
    .filter((c) => c.status === 'open' || c.status === 'overdue')
    .reduce((sum, c) => sum + Number(c.principal_amount), 0);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Active Contracts &amp; Alerts</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Monitor loans and act on overdue tickets.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Search customers by name / phone / national ID */}
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name / phone / ID…"
              className="input w-full !pl-9 sm:w-64"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={16} />
              </button>
            )}
          </div>
          {/* Enable desktop alerts (asks permission) */}
          {typeof Notification !== 'undefined' && Notification.permission !== 'granted' && (
            <button className="btn-secondary" onClick={enableAlerts} title="Turn on desktop notifications">
              <Bell size={16} /> Enable alerts
            </button>
          )}
          {/* Reminders bell with a count badge */}
          <button className="btn-secondary relative" onClick={() => setShowReminders(true)}>
            <Bell size={16} /> Reminders
            {reminders.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
                {reminders.length}
              </span>
            )}
          </button>
          <Link to="/new-loan" className="btn-primary">
            <Plus size={16} /> New Pawn Loan
          </Link>
        </div>
      </div>

      {/* Summary stat bar — brushed-silver / metallic finish */}
      <div className="mb-6 grid grid-cols-1 divide-y divide-slate-300/70 overflow-hidden rounded-xl bg-gradient-to-br from-slate-50 via-slate-200 to-slate-300 shadow-sm ring-1 ring-slate-300 dark:divide-gray-600/60 dark:from-gray-700 dark:via-gray-800 dark:to-gray-900 dark:ring-gray-600 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Stat icon={FileText} label="Active Loans" value={activeCount} tone="indigo" />
        <Stat icon={AlertTriangle} label="Overdue" value={overdueCount} tone="red" />
        <Stat icon={Wallet} label="Total Lent (active)" value={`$${totalLent.toFixed(2)}`} tone="emerald" />
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}

      {/* DESKTOP (>=1024px): full table. Below that we use cards so the
          page never scrolls sideways. overflow-x-auto is a safety net. */}
      <div className="card hidden overflow-x-auto p-0 lg:block">
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600 dark:bg-gray-700 dark:text-gray-300">
            <tr className="divide-x divide-slate-300 dark:divide-gray-600">
              <th className="px-4 py-3">Ticket</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Principal</th>
              <th className="px-4 py-3">Interest</th>
              <th className="px-4 py-3">Due date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-gray-400">
                  Loading…
                </td>
              </tr>
            ) : visibleContracts.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-gray-400">
                  {contracts.length === 0
                    ? 'No contracts yet. Click “New Pawn Loan” to create one.'
                    : `No customer matches “${search}”.`}
                </td>
              </tr>
            ) : (
              visibleContracts.map((c, idx) => {
                const isOverdue = c.status === 'overdue';
                // Overdue rows stay red; otherwise alternate (zebra) for readability.
                const rowBg = isOverdue
                  ? 'bg-red-50 dark:bg-red-900/20'
                  : idx % 2 === 1
                  ? 'bg-slate-50 dark:bg-gray-800/60'
                  : 'bg-white dark:bg-gray-800';
                return (
                  <tr key={c.id} className={`divide-x divide-gray-200 dark:divide-gray-700 ${rowBg}`}>
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-100">{c.contract_number}</td>
                    <td className="px-4 py-3">
                      <div className="text-[15px] font-bold text-gray-900 dark:text-gray-100">
                        {c.customer?.first_name} {c.customer?.last_name}
                      </div>
                      <a
                        href={`tel:${c.customer?.phone}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:underline"
                      >
                        <Phone size={12} /> {c.customer?.phone}
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ItemThumb url={c.item?.photo_url} size={64} onPreview={setPreviewImg} />
                        <div>
                          {c.item?.item_name}
                          <div className="text-xs text-gray-400">{c.item?.category}</div>
                          {c.item?.storage_location_tag && (
                            <div className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                              <MapPin size={11} /> {c.item.storage_location_tag}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">${Number(c.principal_amount).toFixed(2)}</td>
                    <td className="px-4 py-3">
                      ${Number(c.term_interest).toFixed(2)}
                      <div className="text-xs text-gray-400">{c.term_days}-day term</div>
                    </td>
                    <td className="px-4 py-3">
                      {c.due_date}
                      {isOverdue && (
                        <div className="text-xs font-semibold text-red-600">
                          {c.days_overdue} days overdue
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${STATUS_STYLES[c.status]}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <ActionButtons c={c} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* MOBILE / TABLET (<1024px): card list — no horizontal scroll */}
      <div className="space-y-3 lg:hidden">
        {loading ? (
          <div className="card text-center text-gray-400">Loading…</div>
        ) : visibleContracts.length === 0 ? (
          <div className="card text-center text-gray-400">
            {contracts.length === 0
              ? 'No contracts yet. Tap “New Pawn Loan” to create one.'
              : `No customer matches “${search}”.`}
          </div>
        ) : (
          visibleContracts.map((c) => {
            const isOverdue = c.status === 'overdue';
            return (
              <div
                key={c.id}
                className={`card ${
                  isOverdue
                    ? 'ring-2 ring-red-200 !bg-red-50 dark:!bg-red-900/20'
                    : '!bg-[#FDF6E3] dark:!bg-gray-800'
                }`}
              >
                {/* Header: ticket no. + status */}
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-800 dark:text-gray-100">{c.contract_number}</span>
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${STATUS_STYLES[c.status]}`}>
                    {c.status}
                  </span>
                </div>

                {/* Large item photo — portrait ~9:11 so the owner sees the
                    item clearly without cropping it too much. */}
                <div className="mt-3 aspect-[9/11] w-full overflow-hidden rounded-xl bg-slate-100 ring-1 ring-gray-200">
                  {c.item?.photo_url ? (
                    <img
                      src={c.item.photo_url}
                      alt={c.item.item_name}
                      onClick={() => setPreviewImg(c.item.photo_url)}
                      className="h-full w-full cursor-pointer object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <ImageIcon size={56} />
                    </div>
                  )}
                </div>

                {/* Customer + item details */}
                <div className="mt-3 space-y-1 text-sm">
                  <div className="text-base font-bold text-gray-900 dark:text-gray-100">
                    {c.customer?.first_name} {c.customer?.last_name}
                  </div>
                  <a
                    href={`tel:${c.customer?.phone}`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600"
                  >
                    <Phone size={13} /> {c.customer?.phone}
                  </a>
                  <div className="text-gray-600 dark:text-gray-300">
                    {c.item?.item_name}
                    <span className="ml-2 text-xs text-gray-400 dark:text-gray-500">{c.item?.category}</span>
                  </div>
                  {c.item?.storage_location_tag && (
                    <div className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                      <MapPin size={12} /> Location: {c.item.storage_location_tag}
                    </div>
                  )}
                </div>

                {/* Money grid */}
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-center text-sm dark:bg-gray-700/50">
                  <div>
                    <div className="text-xs text-gray-400 dark:text-gray-400">Principal</div>
                    <div className="font-semibold text-gray-800 dark:text-gray-100">${Number(c.principal_amount).toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-400 dark:text-gray-400">Interest ({c.term_days}d)</div>
                    <div className="font-semibold text-gray-800 dark:text-gray-100">${Number(c.term_interest).toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-400 dark:text-gray-400">Due date</div>
                    <div className={`font-semibold ${isOverdue ? 'text-red-600 dark:text-red-400' : 'text-gray-800 dark:text-gray-100'}`}>
                      {c.due_date}
                    </div>
                  </div>
                </div>

                {isOverdue && (
                  <div className="mt-2 text-center text-xs font-semibold text-red-600">
                    {c.days_overdue} days overdue
                  </div>
                )}

                {/* Full-width, thumb-friendly actions */}
                <div className="mt-4">
                  <ActionButtons c={c} stacked />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Custom confirm modal (replaces native window.confirm) */}
      <ConfirmDialog
        open={!!dialog}
        title={dialog?.title}
        message={dialog?.message}
        confirmLabel={dialog?.confirmLabel}
        tone={dialog?.tone}
        loading={dialogLoading}
        onConfirm={handleConfirm}
        onCancel={() => setDialog(null)}
      />

      {/* Toast notifications (replaces native alert) */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Portaled into #print-root (outside #root) so printing shows only
          this document — see the @media print rules in index.css. */}
      {createPortal(
        <ContractDocument contract={printContract} shop={settings} />,
        document.getElementById('print-root')
      )}

      {/* Reminders panel — overdue / due-soon loans with a Call button */}
      {showReminders && (
        <div
          className="fixed inset-0 z-[66] flex items-start justify-center bg-black/40 p-4 pt-20"
          onClick={() => setShowReminders(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl animate-[fadeIn_0.15s_ease-out] dark:bg-gray-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-6 py-4 dark:border-gray-700">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100 text-red-600">
                  <Bell size={18} />
                </span>
                <div>
                  <h3 className="font-semibold text-gray-800 dark:text-gray-100">Due-Date Reminders</h3>
                  <p className="text-xs text-gray-400">Overdue or due within 3 days — contact the customer.</p>
                </div>
              </div>
              <button onClick={() => setShowReminders(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-4">
              {reminders.length === 0 ? (
                <div className="py-10 text-center text-sm text-gray-400">
                  No reminders. Everything is on track. 🎉
                </div>
              ) : (
                <ul className="space-y-2">
                  {reminders.map((c) => {
                    const overdue = c._due_in < 0;
                    const when = overdue
                      ? `${Math.abs(c._due_in)} days overdue`
                      : c._due_in === 0
                      ? 'Due today'
                      : `Due in ${c._due_in} days`;
                    return (
                      <li
                        key={c.id}
                        className={`flex items-center justify-between gap-3 rounded-xl p-3 ring-1 ${
                          overdue ? 'bg-red-50 ring-red-100' : 'bg-amber-50 ring-amber-100'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-gray-900">
                            {c.customer?.first_name} {c.customer?.last_name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {c.contract_number} · {c.item?.item_name}
                          </div>
                          <div className={`text-xs font-semibold ${overdue ? 'text-red-600' : 'text-amber-600'}`}>
                            {when} · {c.due_date}
                          </div>
                        </div>
                        <a href={`tel:${c.customer?.phone}`} className="btn-primary flex-none !px-3 !py-2 text-xs">
                          <Phone size={14} /> Call
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Customer edit slide-over panel */}
      <CustomerEditPanel
        open={!!editContext}
        customer={editContext?.customer}
        context={editContext}
        onClose={() => setEditContext(null)}
        onSaved={() => {
          setEditContext(null);
          setToast({ type: 'success', message: 'Customer updated.' });
          load();
        }}
      />

      {/* Full contract edit slide-over panel */}
      <ContractEditPanel
        open={!!editFull}
        contract={editFull}
        onClose={() => setEditFull(null)}
        onSaved={() => {
          setEditFull(null);
          setToast({ type: 'success', message: 'Contract updated.' });
          load();
        }}
      />

      {/* Full-size image lightbox — for comparing the photo with the real item */}
      {previewImg && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewImg(null)}
        >
          <img
            src={previewImg}
            alt="item full size"
            className="max-h-[90vh] max-w-[90vw] rounded-xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}

// Small item-photo thumbnail. Click to open the full-size lightbox.
// Shows a placeholder icon when no photo.
function ItemThumb({ url, size = 40, onPreview }) {
  const style = { width: size, height: size };
  if (url) {
    return (
      <img
        src={url}
        alt="item"
        style={style}
        onClick={() => onPreview?.(url)}
        title="Click to enlarge"
        className="flex-none cursor-pointer rounded-lg object-cover ring-1 ring-gray-200 transition hover:ring-2 hover:ring-indigo-400"
      />
    );
  }
  return (
    <div
      style={style}
      className="flex flex-none items-center justify-center rounded-lg bg-slate-100 text-slate-400 ring-1 ring-gray-200"
    >
      <ImageIcon size={Math.round(size * 0.5)} />
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone }) {
  // Soft colored icon badge + bold number — clean, professional, cohesive.
  // White "metal" chips with a colored icon — pops on the silver bar.
  const tones = {
    indigo: 'text-indigo-600 dark:text-indigo-300',
    red: 'text-red-600 dark:text-red-300',
    emerald: 'text-emerald-600 dark:text-emerald-300',
  };
  return (
    <div className="flex items-center gap-4 p-5">
      <div
        className={`flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-gray-800 dark:ring-gray-700 ${tones[tone]}`}
      >
        <Icon size={24} />
      </div>
      <div>
        <div className="text-sm font-medium text-gray-600 dark:text-gray-300">{label}</div>
        <div className="mt-0.5 text-2xl font-bold text-gray-900 dark:text-gray-50">{value}</div>
      </div>
    </div>
  );
}
