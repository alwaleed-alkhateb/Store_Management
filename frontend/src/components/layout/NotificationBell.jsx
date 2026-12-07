import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getOne, patch, translateMessage } from '../../api/client';
import { t } from '../../i18n';
import { useList } from '../../hooks/useApi';
import { formatDateTime } from '../../utils/format';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: unread } = useQuery({
    queryKey: ['unread-count'],
    queryFn: () => getOne('/notifications/unread-count'),
    refetchInterval: 30000,
  });
  const { data: latest } = useList('/notifications', { limit: 8, sort: '-createdAt' }, { enabled: open });

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    queryClient.invalidateQueries({ queryKey: ['list', '/notifications'] });
  };
  const markRead = async (item) => {
    if (!item.isRead) await patch(`/notifications/${item.id}/read`);
    refresh();
    setOpen(false);
    if (item.link) navigate(item.link);
  };
  const markAll = async () => {
    await patch('/notifications/read-all');
    refresh();
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={t('Notifications, {count} unread', { count: unread?.count || 0 })}
        aria-expanded={open}
        className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0" />
        </svg>
        {unread?.count > 0 && (
          <span className="absolute -end-0.5 -top-0.5 min-w-5 rounded-full bg-red-600 px-1 text-center text-xs font-semibold text-white">
            {unread.count > 99 ? '99+' : unread.count}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute end-0 z-40 mt-2 w-80 rounded-lg border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2">
            <span className="font-semibold">{t('Notifications')}</span>
            <button type="button" onClick={markAll} className="text-xs text-accent-600 hover:underline">{t('Mark all read')}</button>
          </div>
          <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {(latest?.rows || []).map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => markRead(n)} className={`block w-full px-4 py-2 text-start text-sm hover:bg-slate-50 ${n.isRead ? 'text-slate-500' : 'font-medium text-slate-900'}`}>
                  {translateMessage(n.message)}
                  <span className="block text-xs font-normal text-slate-400">{formatDateTime(n.createdAt)}</span>
                </button>
              </li>
            ))}
            {latest?.rows?.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">{t('No notifications')}</li>}
          </ul>
          <Link to="/notifications" onClick={() => setOpen(false)} className="block border-t border-slate-200 px-4 py-2 text-center text-sm text-accent-600 hover:bg-slate-50">
            {t('View all')}
          </Link>
        </div>
      )}
    </div>
  );
}
