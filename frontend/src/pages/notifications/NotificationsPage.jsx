import { useNavigate } from 'react-router-dom';
import { patch, remove } from '../../api/client';
import DataTable from '../../components/table/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import { useAction } from '../../hooks/useApi';
import { t } from '../../i18n';

/** The API sends notification messages in English; translate the known patterns, leave anything else as is. */
function translateMessage(message) {
  if (typeof message !== 'string') return message;
  let m = message.match(/^(.+) (fully|partially) received$/);
  if (m) return m[2] === 'fully' ? t('{po} fully received', { po: m[1] }) : t('{po} partially received', { po: m[1] });
  m = message.match(/^New return request (.+) for (.+)$/);
  if (m) return t('New return request {number} for {invoice}', { number: m[1], invoice: m[2] });
  m = message.match(/^Low stock: "(.*)" has (\S+) left \(reorder level (\S+)\)$/);
  if (m) return t('Low stock: "{name}" has {left} left (reorder level {level})', { name: m[1], left: m[2], level: m[3] });
  return message;
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const markRead = useAction((n) => patch(`/notifications/${n.id}/read`));
  const markAll = useAction(() => patch('/notifications/read-all'), { success: t('All notifications marked as read') });
  const del = useAction((n) => remove(`/notifications/${n.id}`), { success: t('Notification deleted') });

  return (
    <>
      <PageHeader title={t('Notifications')}>
        <Button variant="secondary" onClick={() => markAll.mutate()}>{t('Mark all read')}</Button>
      </PageHeader>
      <DataTable
        endpoint="/notifications"
        searchable={false}
        filters={[{ name: 'unread', label: t('Show'), type: 'select', options: [{ value: 'true', label: t('Unread only') }] }]}
        columns={[
          { key: 'message', label: t('Message'), render: (n) => <span className={n.isRead ? 'text-slate-500' : 'font-semibold'}>{translateMessage(n.message)}</span> },
          { key: 'type', label: t('Type'), type: 'badge' },
          { key: 'createdAt', label: t('Date'), type: 'datetime', sortable: true },
          { key: 'isRead', label: t('Status'), render: (n) => (n.isRead ? <Badge value="read" /> : <Badge value="new" tone="blue" />) },
        ]}
        rowActions={(n) => (
          <>
            {n.link && <Button variant="secondary" size="sm" onClick={() => { if (!n.isRead) markRead.mutate(n); navigate(n.link); }}>{t('Open link')}</Button>}
            {!n.isRead && <Button variant="secondary" size="sm" onClick={() => markRead.mutate(n)}>{t('Mark read')}</Button>}
            <Button variant="danger" size="sm" onClick={() => del.mutate(n)}>{t('Delete')}</Button>
          </>
        )}
      />
    </>
  );
}
