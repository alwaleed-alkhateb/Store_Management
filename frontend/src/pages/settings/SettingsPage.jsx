import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { errorMessage, patch, serverFieldErrors } from '../../api/client';
import FormFields, { useFormState } from '../../components/forms/FormFields';
import { initialValues } from '../../components/forms/FormModal';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { t } from '../../i18n';
import { buildPayload } from '../../utils/validation';
import { ADMIN } from '../../utils/roles';

const buildFields = () => [
  { name: 'storeName', label: t('Store name'), required: true, minLength: 2 },
  { name: 'currency', label: t('Currency code'), required: true, minLength: 2, hint: t('For example SR, USD') },
  { name: 'phone', label: t('Phone') },
  { name: 'email', label: t('Email'), type: 'email' },
  { name: 'taxNumber', label: t('Tax number') },
  { name: 'address', label: t('Address') },
  { name: 'defaultTaxRate', label: t('Default tax rate %'), type: 'number', min: 0, max: 100 },
  { name: 'taxIncludedInPrice', label: t('Prices include tax'), type: 'checkbox' },
  { name: 'loyaltyPointsRate', label: t('Loyalty points rate'), type: 'number', min: 0 },
  { name: 'maxDiscountWithoutApproval', label: t('Max cashier discount %'), type: 'number', min: 0, max: 100 },
  { name: 'lowStockAlert', label: t('Low stock alert level'), type: 'number', min: 0 },
  { name: 'receiptFooter', label: t('Receipt footer'), type: 'textarea', full: true },
  { name: 'logo', label: t('Logo'), type: 'image', full: true },
];

export default function SettingsPage() {
  const { hasRole } = useAuth();
  const settings = useSettings();
  const queryClient = useQueryClient();
  const canEdit = hasRole([ADMIN]);
  const FIELDS = buildFields();
  const { values, errors, setValue, setErrors, validate } = useFormState(FIELDS, initialValues(FIELDS, settings));
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      const updated = await patch('/settings', buildPayload(FIELDS, values));
      queryClient.setQueryData(['settings'], updated);
      toast.success(t('Settings saved'));
    } catch (error) {
      setErrors(serverFieldErrors(error));
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title={t('Settings')} subtitle={canEdit ? undefined : t('Only an Admin can change settings.')} />
      <Card className="max-w-3xl">
        <form onSubmit={save} noValidate className="space-y-4">
          <FormFields fields={FIELDS} values={values} errors={errors} onChange={setValue} readOnly={!canEdit} />
          {canEdit && <Button type="submit" disabled={busy}>{busy ? t('Saving...') : t('Save settings')}</Button>}
        </form>
      </Card>
    </>
  );
}
