import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { NAV } from '../../config/nav';
import { t } from '../../i18n';
import { useAuth } from '../../context/AuthContext';
import { SettingsProvider, useSettings } from '../../context/SettingsContext';
import LanguageSwitcher from '../ui/LanguageSwitcher';
import NotificationBell from './NotificationBell';
import UserMenu from './UserMenu';

function Shell() {
  const { hasRole } = useAuth();
  const { storeName } = useSettings();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const fullBleed = pathname === '/pos';

  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="min-h-screen lg:flex">
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden print:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={`fixed inset-y-0 start-0 z-40 w-60 shrink-0 transform overflow-y-auto bg-slate-900 text-slate-300 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:rtl:translate-x-0 print:hidden ${open ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full'}`}
      >
        <div className="px-5 py-4 text-lg font-semibold text-white">{storeName}</div>
        <nav aria-label={t('Main')} className="space-y-0.5 px-2 pb-4">
          {NAV.filter((item) => hasRole(item.roles)).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `block rounded-md px-3 py-2 text-sm ${isActive ? 'bg-accent-600 text-white' : 'hover:bg-slate-800 hover:text-white'}`}
            >
              {t(item.label)}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 print:hidden">
          <button type="button" onClick={() => setOpen(true)} aria-label={t('Open menu')} className="rounded p-2 text-slate-600 hover:bg-slate-100 lg:hidden">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
          </button>
          <div className="ms-auto flex items-center gap-2">
            <LanguageSwitcher />
            <NotificationBell />
            <UserMenu />
          </div>
        </header>
        <main className={fullBleed ? 'p-2' : 'p-4 sm:p-6'}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default function AppLayout() {
  return (
    <SettingsProvider>
      <Shell />
    </SettingsProvider>
  );
}
