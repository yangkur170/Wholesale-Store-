// ============================================================
// Login — modern two-panel design.
//   Left  : branded gradient hero with feature highlights (desktop)
//   Right : clean sign-in card with show/hide password
// ============================================================

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Landmark, Eye, EyeOff, FileText, BellRing, Printer, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  { icon: FileText, title: 'Contracts & Inventory', text: 'Track every loan, item and customer in one place.' },
  { icon: BellRing, title: 'Due-date Reminders', text: 'Never miss a payment — get alerted on time.' },
  { icon: Printer, title: 'Printable PDF', text: 'Generate professional contracts in one click.' },
  { icon: ShieldCheck, title: 'Secure Access', text: 'Role-based login keeps your data safe.' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* ---------- Left brand panel (desktop only) ---------- */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 p-12 text-white lg:flex">
        {/* Decorative glow blobs */}
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-fuchsia-400/20 blur-3xl" />

        {/* Brand */}
        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 ring-1 ring-white/30">
            <Landmark size={22} />
          </span>
          <span className="font-heading text-xl font-bold tracking-tight">Wholesale-Store</span>
        </div>

        {/* Headline + features */}
        <div className="relative">
          <h1 className="font-heading text-4xl font-extrabold leading-tight tracking-tight">
            Manage your business,<br />beautifully.
          </h1>
          <p className="mt-3 max-w-md text-indigo-100">
            A clean, modern system to handle contracts, customers, payments and
            reports — all in one dashboard.
          </p>

          <ul className="mt-8 space-y-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20">
                  <Icon size={18} />
                </span>
                <div>
                  <div className="font-semibold">{title}</div>
                  <div className="text-sm text-indigo-100">{text}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative text-sm text-indigo-200">
          © {new Date().getFullYear()} Wholesale-Store. All rights reserved.
        </div>
      </div>

      {/* ---------- Right sign-in panel ---------- */}
      <div className="flex w-full items-center justify-center bg-slate-50 px-6 py-10 dark:bg-gray-900 lg:w-1/2">
        <div className="w-full max-w-sm">
          {/* Logo (mobile + as header) */}
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30">
              <Landmark size={28} />
            </div>
            <h2 className="font-heading text-2xl font-bold tracking-tight text-gray-800 dark:text-gray-100">
              Welcome back
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Sign in to your Wholesale-Store account
            </p>
          </div>

          <form onSubmit={handleSubmit} className="card space-y-5">
            {error && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
                {error}
              </div>
            )}

            <div>
              <label className="label">Username</label>
              <input
                className="input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
              />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  className="input pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  tabIndex={-1}
                >
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-primary w-full !py-2.5" disabled={loading}>
              {loading ? 'Signing in…' : <>Sign In <ArrowRight size={16} /></>}
            </button>

            <p className="text-center text-xs text-gray-400">
              Default login — admin / admin123
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
