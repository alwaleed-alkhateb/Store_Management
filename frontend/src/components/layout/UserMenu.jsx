import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { t } from '../../i18n';
import { humanize } from '../../utils/format';

export default function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const signOut = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-slate-100">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-600 text-sm font-semibold text-white">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="hidden text-start text-sm leading-tight sm:block">
          <span className="block font-medium">{user.name}</span>
          <span className="block text-xs text-slate-500">{humanize(user.role)}</span>
        </span>
      </button>
      {open && (
        <div className="absolute end-0 z-40 mt-2 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          <Link to="/profile" onClick={() => setOpen(false)} className="block px-4 py-2 text-sm hover:bg-slate-50">{t('Profile')}</Link>
          <button type="button" onClick={signOut} className="block w-full px-4 py-2 text-start text-sm hover:bg-slate-50">{t('Logout')}</button>
        </div>
      )}
    </div>
  );
}
