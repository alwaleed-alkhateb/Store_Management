import DataTable from '../../components/table/DataTable';
import PageHeader from '../../components/ui/PageHeader';
import { t } from '../../i18n';
import { humanize } from '../../utils/format';

export default function AuditLogPage() {
  return (
    <>
      <PageHeader title={t('Audit log')} subtitle={t('Click a row to see the recorded changes.')} />
      <DataTable
        endpoint="/audit-logs"
        searchable={false}
        filters={[
          { name: 'userId', label: t('User'), type: 'select', remote: { endpoint: '/users' } },
          { name: 'action', label: t('Action'), type: 'text' },
          { name: 'entity', label: t('Entity'), type: 'text' },
          { name: 'from', label: t('From'), type: 'date' },
          { name: 'to', label: t('To'), type: 'date' },
        ]}
        columns={[
          { key: 'createdAt', label: t('Date'), type: 'datetime', sortable: true },
          { key: 'user', label: t('User'), render: (l) => l.user?.name || '-' },
          { key: 'action', label: t('Action'), type: 'badge' },
          { key: 'entity', label: t('Entity'), render: (l) => humanize(l.entity) },
          { key: 'entityId', label: t('Entity ID') },
          { key: 'ip', label: t('IP') },
        ]}
        expandRow={(l) => (
          <pre dir="ltr" className="max-h-72 overflow-auto rounded bg-slate-900 p-3 text-xs text-slate-100">
            {l.changes ? JSON.stringify(l.changes, null, 2) : t('No changes recorded')}
          </pre>
        )}
      />
    </>
  );
}
