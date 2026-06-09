// ============================================================
// A small toast notification (top-right) that replaces ugly
// native alert() calls. Auto-dismisses after a few seconds.
//   props: toast = { type: 'error'|'success', message } | null
//          onClose - callback to clear it
// ============================================================

import { useEffect } from 'react';
import { CheckCircle2, XCircle, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(onClose, 4000); // auto-dismiss
    return () => clearTimeout(id);
  }, [toast, onClose]);

  if (!toast) return null;

  const isError = toast.type === 'error';
  const Icon = isError ? XCircle : CheckCircle2;

  return (
    <div className="fixed right-4 top-4 z-[60] animate-[fadeIn_0.15s_ease-out]">
      <div
        className={`flex items-start gap-3 rounded-xl px-4 py-3 shadow-lg ring-1 ${
          isError
            ? 'bg-red-50 text-red-800 ring-red-100'
            : 'bg-emerald-50 text-emerald-800 ring-emerald-100'
        }`}
      >
        <Icon size={20} className={isError ? 'text-red-500' : 'text-emerald-500'} />
        <span className="text-sm font-medium">{toast.message}</span>
        <button onClick={onClose} className="ml-2 text-gray-400 hover:text-gray-600">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
