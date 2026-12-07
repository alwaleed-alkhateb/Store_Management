import { useState } from 'react';
import { patch } from '../../api/client';
import CrudPage from '../../components/crud/CrudPage';
import FormModal from '../../components/forms/FormModal';
import Button from '../../components/ui/Button';
import { userConfig } from '../../config/crud';
import { useAuth } from '../../context/AuthContext';
import { useAction } from '../../hooks/useApi';
import { t } from '../../i18n';
import { ADMIN } from '../../utils/roles';

const buildPasswordFields = () => [{ name: 'newPassword', label: t('New password'), type: 'password', required: true, minLength: 6, full: true }];

export default function UsersPage() {
  const { hasRole, user: me } = useAuth();
  const [passwordFor, setPasswordFor] = useState(null);
  const toggleActive = useAction((u) => patch(`/users/${u.id}/active`, { active: !u.active }), { success: t('User updated') });
  const isAdmin = hasRole([ADMIN]);

  return (
    <>
      <CrudPage
        config={userConfig}
        rowActions={
          isAdmin &&
          ((u) => (
            <>
              <Button variant="secondary" size="sm" onClick={() => setPasswordFor(u)}>{t('Password')}</Button>
              <Button variant="secondary" size="sm" disabled={u.id === me.id} onClick={() => toggleActive.mutate(u)}>
                {u.active ? t('Deactivate') : t('Activate')}
              </Button>
            </>
          ))
        }
      />
      {passwordFor && (
        <FormModal
          title={t('Change password - {name}', { name: passwordFor.name })}
          size="sm"
          fields={buildPasswordFields()}
          initial={{ newPassword: '' }}
          successMessage={t('Password changed')}
          onSubmit={(payload) => patch(`/users/${passwordFor.id}/password`, payload)}
          onClose={() => setPasswordFor(null)}
        />
      )}
    </>
  );
}
