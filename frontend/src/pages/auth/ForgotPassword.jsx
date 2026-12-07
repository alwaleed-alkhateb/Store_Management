import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { post, translateMessage } from '../../api/client';
import { t } from '../../i18n';
import AuthForm from './AuthForm';
import AuthShell from './AuthShell';

const FIELDS = [{ name: 'email', label: 'Email', type: 'email', required: true }];

export default function ForgotPassword() {
  const navigate = useNavigate();
  return (
    <AuthShell title={t('Forgot password')} subtitle={t('We will email you a 6-digit reset code.')}>
      <AuthForm
        fields={FIELDS}
        submitLabel={t('Send code')}
        onSubmit={async ({ email }) => {
          const res = await post('/auth/forgot-password', { email });
          toast.success(translateMessage(res.message) || t('Code sent'));
          navigate(`/reset-password?email=${encodeURIComponent(email)}`);
        }}
      >
        <p className="text-center text-sm"><Link to="/login" className="text-accent-600 hover:underline">{t('Back to sign in')}</Link></p>
      </AuthForm>
    </AuthShell>
  );
}
