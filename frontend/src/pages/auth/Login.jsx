import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { t } from '../../i18n';
import AuthForm from './AuthForm';
import AuthShell from './AuthShell';

const FIELDS = [
  { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'username' },
  { name: 'password', label: 'Password', type: 'password', required: true, autoComplete: 'current-password' },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  if (user) return <Navigate to="/" replace />;

  return (
    <AuthShell title={t('Sign in')} subtitle={t('Store Management System')}>
      <AuthForm
        fields={FIELDS}
        submitLabel={t('Sign in')}
        onSubmit={async ({ email, password }) => {
          await login(email, password);
          navigate('/');
        }}
      >
        <p className="text-center text-sm">
          <Link to="/forgot-password" className="text-accent-600 hover:underline">{t('Forgot password?')}</Link>
        </p>
      </AuthForm>
    </AuthShell>
  );
}
