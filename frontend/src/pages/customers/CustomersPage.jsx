import { useState } from 'react';
import CrudPage from '../../components/crud/CrudPage';
import DataTable from '../../components/table/DataTable';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { customerConfig } from '../../config/crud';
import { t } from '../../i18n';
import { salesColumns } from '../sales/salesColumns';

export default function CustomersPage() {
  const [selected, setSelected] = useState(null);
  return (
    <>
      <CrudPage config={customerConfig} rowActions={(row) => <Button variant="secondary" size="sm" onClick={() => setSelected(row)}>{t('History')}</Button>} />
      {selected && (
        <Modal title={t('Purchase history - {name}', { name: selected.name })} size="xl" onClose={() => setSelected(null)}>
          <DataTable endpoint={`/customers/${selected.id}/sales`} searchable={false} columns={salesColumns} />
        </Modal>
      )}
    </>
  );
}
