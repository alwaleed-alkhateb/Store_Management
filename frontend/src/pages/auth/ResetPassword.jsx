import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { post } from '../../api/client';
import { t } from '../../i18n';
import { useAuth } from '../../context/AuthContext';
import AuthForm from './AuthForm';
import AuthShell from './AuthShell';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const fields = [
    { name: 'email', label: 'Email', type: 'email', required: true, default: params.get('email') || '' },
    { name: 'code', label: '6-digit code', required: true, inputMode: 'numeric', maxLength: 6 },
    { name: 'newPassword', label: 'New password', type: 'password', required: true, minLength: 6, autoComplete: 'new-password' },
  ];

  return (
    <AuthShell title={t('Reset password')}>
      <AuthForm
        fields={fields}
        submitLabel={t('Reset password')}
        onSubmit={async (values) => {
          if (!/^\d{6}$/.test(values.code)) throw new Error(t('The code must be 6 digits'));
          setSession(await post('/auth/reset-password', values));
          toast.success(t('Password updated'));
          navigate('/');
        }}
      >
        <p className="text-center text-sm"><Link to="/login" className="text-accent-600 hover:underline">{t('Back to sign in')}</Link></p>
      </AuthForm>
    </AuthShell>
  );
}
