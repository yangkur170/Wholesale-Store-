// ============================================================
// Login — pure-CSS mesh-gradient background (no images → instant load).
// Centered glass card with show/hide password.
// ============================================================

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Landmark, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Layered radial gradients = modern "mesh gradient" (no image needed).
const meshBg = {
  backgroundColor: '#4f46e5',
  backgroundImage: [
    'radial-gradient(at 18% 22%, rgba(129,140,248,0.85) 0px, transparent 55%)',
    'radial-gradient(at 82% 12%, rgba(192,132,252,0.80) 0px, transparent 50%)',
    'radial-gradient(at 10% 85%, rgba(124,58,237,0.75) 0px, transparent 50%)',
    'radial-gradient(at 92% 88%, rgba(236,72,153,0.55) 0px, transparent 50%)',
    'radial-gradient(at 50% 50%, rgba(99,102,241,0.45) 0px, transparent 60%)',
  ].join(','),
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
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
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-4"
      style={meshBg}
    >
      {/* Soft floating glows for extra depth */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-white/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-fuchsia-300/20 blur-3xl" />

      <div className="relative w-full max-w-sm">
        {/* Brand */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 text-white shadow-lg ring-1 ring-white/30 backdrop-blur">
            <Landmark size={30} />
          </div>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-white drop-shadow-sm">
            Wholesale-Store
          </h1>
          <p className="mt-1 text-sm text-indigo-100">Sign in to your account</p>
        </div>

        {/* Card */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl bg-white/95 p-6 shadow-2xl ring-1 ring-white/40 backdrop-blur-md dark:bg-gray-800/95 dark:ring-gray-700"
        >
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
              placeholder="Enter your username"
              autoComplete="off"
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
                placeholder="Enter your password"
                autoComplete="new-password"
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
        </form>

        <p className="mt-6 text-center text-xs text-indigo-100">
          © {new Date().getFullYear()} Wholesale-Store
        </p>
      </div>
    </div>
  );
}
