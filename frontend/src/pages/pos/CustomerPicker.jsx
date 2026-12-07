import { t } from '../../i18n';
import { useState } from 'react';
import { post } from '../../api/client';
import FormModal, { initialValues } from '../../components/forms/FormModal';
import Button from '../../components/ui/Button';
import { customerConfig } from '../../config/crud';
import { useDebounce } from '../../hooks/useDebounce';
import { useList } from '../../hooks/useApi';

export default function CustomerPicker({ customer, onChange }) {
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const debounced = useDebounce(query);
  const { data } = useList('/customers', { search: debounced, limit: 6 }, { enabled: debounced.length >= 2 });

  if (customer) {
    return (
      <div className="flex items-center justify-between rounded-md bg-accent-50 px-3 py-2 text-sm">
        <span><strong>{customer.name}</strong> {customer.phone}</span>
        <button type="button" onClick={() => onChange(null)} className="text-accent-700 hover:underline">{t('Change customer')}</button>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="flex gap-2">
        <input
          type="search"
          aria-label={t('Find customer by phone or name')}
          placeholder={t('Customer phone or name')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
        />
        <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>{t('New')}</Button>
      </div>
      {debounced.length >= 2 && data?.rows && (
        <ul className="absolute z-10 mt-1 w-full rounded-md border border-slate-200 bg-white shadow-lg">
          {data.rows.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => { onChange(c); setQuery(''); }} className="block w-full px-3 py-1.5 text-start text-sm hover:bg-slate-50">
                {c.name} <span className="text-slate-500">{c.phone}</span>
              </button>
            </li>
          ))}
          {data.rows.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">{t('No customers found')}</li>}
        </ul>
      )}
      {adding && (
        <FormModal
          title={t('Add customer')}
          size="sm"
          fields={customerConfig.fields}
          initial={initialValues(customerConfig.fields)}
          successMessage={t('Customer added')}
          onSubmit={(payload) => post('/customers', payload)}
          onSuccess={onChange}
          onClose={() => setAdding(false)}
        />
      )}
    </div>
  );
}
