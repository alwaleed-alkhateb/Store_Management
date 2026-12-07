import { useState } from 'react';
import toast from 'react-hot-toast';
import { errorMessage, serverFieldErrors } from '../../api/client';
import { TextInput } from '../../components/forms/Field';
import { t } from '../../i18n';
import Button from '../../components/ui/Button';
import { validateFields } from '../../utils/validation';

/** Small form used by the public auth pages. fields use the shared validation rules. */
export default function AuthForm({ fields, submitLabel, onSubmit, children }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.name, f.default ?? ''])));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const found = validateFields(fields, values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (error) {
      setErrors(serverFieldErrors(error));
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {fields.map((f) => (
        <TextInput
          key={f.name}
          label={f.label}
          type={f.type || 'text'}
          required={f.required}
          error={errors[f.name]}
          hint={f.hint}
          inputMode={f.inputMode}
          dir={f.inputMode === 'numeric' ? 'ltr' : undefined}
          maxLength={f.maxLength}
          autoComplete={f.autoComplete}
          value={values[f.name]}
          onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
        />
      ))}
      <Button type="submit" className="w-full" disabled={busy}>{busy ? t('Please wait...') : t(submitLabel)}</Button>
      {children}
    </form>
  );
}
