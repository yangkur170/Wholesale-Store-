// ============================================================
// A clean, reusable confirmation modal that replaces the ugly
// native window.confirm() dialog.
//   props:
//     open        - boolean, whether it's visible
//     title       - heading text
//     message     - body text
//     confirmLabel- text on the confirm button (default "Confirm")
//     tone        - 'primary' | 'warning' | 'danger' (button color)
//     loading     - show a busy state on confirm
//     onConfirm / onCancel - callbacks
// ============================================================

import { AlertTriangle, CreditCard, CheckCircle2 } from 'lucide-react';

const TONES = {
  primary: { btn: 'btn-primary', ring: 'bg-indigo-100 text-indigo-600', Icon: CheckCircle2 },
  warning: { btn: 'btn-warning', ring: 'bg-amber-100 text-amber-600', Icon: CreditCard },
  danger: { btn: 'btn-danger', ring: 'bg-red-100 text-red-600', Icon: AlertTriangle },
};

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  tone = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;
  const t = TONES[tone] || TONES.primary;
  const Icon = t.Icon;

  return (
    // Backdrop
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      {/* Card — stop propagation so clicking inside doesn't close it */}
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-gray-100
                   animate-[fadeIn_0.15s_ease-out] dark:bg-gray-800 dark:ring-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex gap-4">
          <div className={`flex h-11 w-11 flex-none items-center justify-center rounded-full ${t.ring}`}>
            <Icon size={22} />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">{title}</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{message}</p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button className={t.btn} onClick={onConfirm} disabled={loading}>
            {loading ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
