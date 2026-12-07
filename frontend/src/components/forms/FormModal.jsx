import { useState } from 'react';
import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';
import { errorMessage, serverFieldErrors } from '../../api/client';
import { t } from '../../i18n';
import { buildPayload } from '../../utils/validation';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import FormFields, { useFormState } from './FormFields';

/** Config-driven modal form. `onSubmit(payload)` returns a promise; field errors from the server are shown inline. */
export default function FormModal({ title, fields, initial = {}, submitLabel = 'Save', successMessage = 'Saved', size = 'md', onSubmit, onClose, onSuccess }) {
  const queryClient = useQueryClient();
  const { values, errors, setValue, setErrors, validate } = useFormState(fields, initial);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      const result = await onSubmit(buildPayload(fields, values), values);
      toast.success(t(successMessage));
      queryClient.invalidateQueries();
      onSuccess?.(result);
      onClose();
    } catch (error) {
      const fieldErrors = serverFieldErrors(error);
      setErrors(fieldErrors);
      toast.error(errorMessage(error));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={title}
      size={size}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button type="submit" form="form-modal" disabled={busy}>{busy ? t('Saving...') : t(submitLabel)}</Button>
        </>
      }
    >
      <form id="form-modal" onSubmit={submit} noValidate>
        <FormFields fields={fields} values={values} errors={errors} onChange={setValue} />
      </form>
    </Modal>
  );
}

/** Initial values for a form from an existing record (edit) or defaults (create). */
export function initialValues(fields, record) {
  return Object.fromEntries(
    fields.map((f) => {
      const raw = record?.[f.name] ?? f.default ?? (f.type === 'checkbox' ? false : f.type === 'images' ? [] : '');
      return [f.name, f.type === 'date' ? String(raw).slice(0, 10) : raw];
    }),
  );
}
