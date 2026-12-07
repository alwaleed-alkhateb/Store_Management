import { t } from '../../i18n';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { downloadFile, errorMessage, post } from '../../api/client';
import CrudPage from '../../components/crud/CrudPage';
import FormModal from '../../components/forms/FormModal';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { productConfig } from '../../config/products';
import { MANAGEMENT } from '../../utils/roles';
import ImportModal from './ImportModal';
import ProductLabelModal from './ProductLabelModal';

export default function ProductsPage() {
  const { hasRole } = useAuth();
  const [labelFor, setLabelFor] = useState(null);
  const [importing, setImporting] = useState(false);
  const [stockFor, setStockFor] = useState(null);
  const manage = hasRole(MANAGEMENT);
  // Suppliers are for Admin / Manager only, so cashiers get the product form without them
  const allowed = (f) => manage || f.name !== 'supplierId';
  const config = { ...productConfig, filters: productConfig.filters.filter(allowed), fields: productConfig.fields.filter(allowed) };

  const exportExcel = () =>
    downloadFile('/products/export', undefined, 'products.xlsx').catch((e) => toast.error(errorMessage(e)));

  return (
    <>
      <CrudPage
        config={config}
        toolbar={
          <>
            {manage && <Button variant="secondary" onClick={exportExcel}>{t('Export Excel')}</Button>}
            {manage && <Button variant="secondary" onClick={() => setImporting(true)}>{t('Import Excel')}</Button>}
          </>
        }
        rowActions={(p) => (
          <>
            <Button size="sm" onClick={() => setStockFor(p)}>{t('Add stock')}</Button>
            <Button variant="secondary" size="sm" onClick={() => setLabelFor(p)}>{t('Label')}</Button>
          </>
        )}
      />
      {stockFor && (
        <FormModal
          title={t('Add stock - {name}', { name: stockFor.name })}
          fields={[
            { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0.001 },
            { name: 'reason', label: 'Reason', type: 'textarea', full: true },
          ]}
          initial={{ quantity: '', reason: '' }}
          successMessage="Stock updated"
          onSubmit={(payload) => post(`/products/${stockFor.id}/add-stock`, payload)}
          onClose={() => setStockFor(null)}
        />
      )}
      {labelFor && <ProductLabelModal product={labelFor} onClose={() => setLabelFor(null)} />}
      {importing && <ImportModal onClose={() => setImporting(false)} />}
    </>
  );
}
