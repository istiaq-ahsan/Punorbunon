import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import FormField from '../components/ui/FormField.jsx';
import useAuth from '../hooks/useAuth.js';
import { getAuthErrorKey } from '../lib/authErrorMessage.js';
import { getRoleHome } from '../lib/guards.js';
import { t } from '../lib/i18n.js';

export default function RegisterPage() {
  const { error: bootstrapError, isLoading, isRegistering, register, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [errorKey, setErrorKey] = useState(null);
  const [pendingUserId, setPendingUserId] = useState(null);

  useEffect(() => {
    if (pendingUserId && user?.id === pendingUserId) {
      navigate(getRoleHome(user.role), { replace: true });
    }
  }, [navigate, pendingUserId, user]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorKey(null);
    try {
      const customer = await register(form);
      setPendingUserId(customer.id);
    } catch (error) {
      setErrorKey(getAuthErrorKey(error, 'auth.registrationError'));
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <Card
        description={t('auth.registerDescription')}
        title={t('auth.registerTitle')}
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          <FormField
            autoComplete="name"
            id="register-name"
            label={t('auth.name')}
            name="name"
            onChange={updateField}
            required
            value={form.name}
          />
          <FormField
            autoComplete="email"
            id="register-email"
            label={t('auth.email')}
            name="email"
            onChange={updateField}
            required
            type="email"
            value={form.email}
          />
          <FormField
            autoComplete="tel"
            id="register-phone"
            label={t('auth.phone')}
            name="phone"
            onChange={updateField}
            required
            type="tel"
            value={form.phone}
          />
          <FormField
            autoComplete="new-password"
            id="register-password"
            label={t('auth.password')}
            name="password"
            onChange={updateField}
            required
            type="password"
            value={form.password}
          />
          {(errorKey || bootstrapError) && (
            <p className="rounded-md bg-danger-bg px-3 py-2 text-sm text-danger" role="alert">
              {t(errorKey || 'auth.bootstrapError')}
            </p>
          )}
          <Button className="w-full" disabled={isLoading || isRegistering} type="submit">
            {isRegistering ? t('auth.loadingAction') : t('auth.createAccount')}
          </Button>
        </form>
        <p className="mt-5 text-sm text-ink-muted">
          {t('auth.haveAccount')}{' '}
          <Link className="font-medium text-primary-700 underline" to="/login">
            {t('nav.signIn')}
          </Link>
        </p>
      </Card>
    </div>
  );
}
