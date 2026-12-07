import { useState } from 'react';
import { patch, post, remove } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useAction } from '../../hooks/useApi';
import { isRTL, t } from '../../i18n';
import FormModal, { initialValues } from '../forms/FormModal';
import DataTable from '../table/DataTable';
import Button from '../ui/Button';
import ConfirmDialog from '../ui/ConfirmDialog';
import PageHeader from '../ui/PageHeader';

/**
 * Generic list + create/edit/delete page driven by a config object:
 * { title, entity, endpoint, columns, fields, filters, createRoles, editRoles, deleteRoles, initialSort, size }.
 * `rowActions(row)` and `toolbar` add page specific controls.
 */
export default function CrudPage({ config, rowActions, toolbar }) {
  const { hasRole } = useAuth();
  const [editing, setEditing] = useState(null); // null | 'new' | row
  const [deleting, setDeleting] = useState(null);

  const entity = t(config.entity);
  const entityLower = isRTL() ? entity : entity.toLowerCase();
  const canCreate = hasRole(config.createRoles);
  const canEdit = hasRole(config.editRoles);
  const canDelete = hasRole(config.deleteRoles);

  const deleteMutation = useAction((row) => remove(`${config.endpoint}/${row.id}`), {
    success: (res) => (res?.deactivated ? t('{entity} is in use and was deactivated instead', { entity }) : t('{entity} deleted', { entity })),
    onSuccess: () => setDeleting(null),
  });

  const isNew = editing === 'new';
  const fields = config.fields.filter((f) => !(editing && !isNew && f.createOnly));
  const hasActions = rowActions || canEdit || canDelete;

  return (
    <>
      <PageHeader title={t(config.title)}>
        {canCreate && <Button onClick={() => setEditing('new')}>{t('Add {entity}', { entity: entityLower })}</Button>}
      </PageHeader>
      <DataTable
        endpoint={config.endpoint}
        columns={config.columns}
        filters={config.filters}
        initialSort={config.initialSort}
        searchPlaceholder={config.searchPlaceholder}
        toolbar={toolbar}
        rowActions={
          hasActions &&
          ((row) => (
            <>
              {rowActions?.(row)}
              {canEdit && <Button variant="secondary" size="sm" onClick={() => setEditing(row)}>{t('Edit')}</Button>}
              {canDelete && <Button variant="danger" size="sm" onClick={() => setDeleting(row)}>{t('Delete')}</Button>}
            </>
          ))
        }
      />
      {editing && (
        <FormModal
          title={isNew ? t('Add {entity}', { entity: entityLower }) : t('Edit {entity}', { entity: entityLower })}
          size={config.size}
          fields={fields}
          initial={initialValues(fields, isNew ? null : editing)}
          successMessage={t('{entity} saved', { entity })}
          onSubmit={(payload) => (isNew ? post(config.endpoint, payload) : patch(`${config.endpoint}/${editing.id}`, payload))}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          danger
          title={t('Delete {entity}', { entity: entityLower })}
          message={t('Delete "{name}"? This cannot be undone.', { name: deleting.name || deleting.description || deleting.id })}
          confirmLabel={t('Delete')}
          busy={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
