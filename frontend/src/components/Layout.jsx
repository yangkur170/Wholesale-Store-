// ============================================================
// App shell: top navigation bar + routed page content.
// ============================================================

import { useState } from 'react';
import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom';
import { Landmark, LogOut, Settings as SettingsIcon, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import ConfirmDialog from './ConfirmDialog';

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [confirmLogout, setConfirmLogout] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 dark:bg-gray-900">
      <header className="border-b border-indigo-700/40 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 shadow-sm dark:border-gray-700 dark:from-indigo-950 dark:via-violet-950 dark:to-purple-950">
        <div className="flex w-full items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Logo doubles as a "home" link. */}
          <Link to="/" className="flex items-center gap-2 font-heading text-lg font-bold tracking-tight text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-white ring-1 ring-white/30">
              <Landmark size={18} />
            </span>
            Wholesale-Store
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden text-sm text-indigo-100 sm:inline">{user?.full_name}</span>
            {/* Dark / light toggle */}
            <button onClick={toggle} className="btn-secondary !px-2.5" title="Toggle dark mode">
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <NavLink to="/settings" className="btn-secondary" title="Shop settings">
              <SettingsIcon size={16} /> <span className="hidden sm:inline">Settings</span>
            </NavLink>
            <button onClick={() => setConfirmLogout(true)} className="btn-secondary">
              <LogOut size={16} /> <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="w-full px-4 py-6 sm:px-6">
        <Outlet />
      </main>

      {/* Confirm before logging out */}
      <ConfirmDialog
        open={confirmLogout}
        title="Log out?"
        message="Are you sure you want to log out of the system?"
        confirmLabel="Logout"
        tone="danger"
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}
