import { useState } from 'react';
import toast from 'react-hot-toast';
import { errorMessage, patch, serverFieldErrors } from '../../api/client';
import FormFields, { useFormState } from '../../components/forms/FormFields';
import { initialValues } from '../../components/forms/FormModal';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { t } from '../../i18n';
import { humanize } from '../../utils/format';
import { buildPayload } from '../../utils/validation';

const buildProfileFields = () => [
  { name: 'name', label: t('Name'), required: true, minLength: 2 },
  { name: 'phone', label: t('Phone (05xxxxxxxx)'), phone: true },
  { name: 'avatar', label: t('Avatar'), type: 'image', full: true },
];

const buildPasswordFields = () => [
  { name: 'currentPassword', label: t('Current password'), type: 'password', required: true, full: true },
  { name: 'newPassword', label: t('New password'), type: 'password', required: true, minLength: 6, full: true },
  { name: 'confirm', label: t('Confirm new password'), type: 'password', required: true, full: true },
];

/** A card with a config-driven form that PATCHes `endpoint`. */
function SubmitCard({ title, fields, initial, endpoint, success, reset, onSaved, extraValidate }) {
  const { values, errors, setValue, setErrors, validate } = useFormState(fields, initial);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const extra = extraValidate?.(values) || {};
    if (!validate() || Object.keys(extra).length) {
      setErrors((prev) => ({ ...prev, ...extra }));
      return;
    }
    setBusy(true);
    try {
      const { confirm, ...rest } = buildPayload(fields, values);
      onSaved(await patch(endpoint, rest));
      toast.success(success);
      if (reset) Object.keys(initial).forEach((k) => setValue(k, ''));
    } catch (error) {
      setErrors(serverFieldErrors(error));
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title={title} className="max-w-xl">
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormFields fields={fields} values={values} errors={errors} onChange={setValue} />
        <Button type="submit" disabled={busy}>{busy ? t('Saving...') : t('Save')}</Button>
      </form>
    </Card>
  );
}

export default function ProfilePage() {
  const { user, setUser, setSession } = useAuth();
  const profileFields = buildProfileFields();
  const passwordFields = buildPasswordFields();
  return (
    <>
      <PageHeader title={t('My profile')} subtitle={`${user.email} - ${humanize(user.role)}`} />
      <div className="space-y-4">
        <SubmitCard title={t('My data')} fields={profileFields} initial={initialValues(profileFields, user)} endpoint="/auth/me" success={t('Profile updated')} onSaved={setUser} />
        <SubmitCard
          title={t('Change password')}
          fields={passwordFields}
          initial={initialValues(passwordFields)}
          endpoint="/auth/me/password"
          success={t('Password changed')}
          reset
          onSaved={setSession}
          extraValidate={(v) => (v.confirm !== v.newPassword ? { confirm: t('Passwords do not match') } : {})}
        />
      </div>
    </>
  );
}
