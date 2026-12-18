import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import FormField from '../components/ui/FormField.jsx';
import useAuth from '../hooks/useAuth.js';
import { getAuthErrorKey } from '../lib/authErrorMessage.js';
import { getRoleHome } from '../lib/guards.js';
import { t } from '../lib/i18n.js';

export default function LoginPage() {
  const { demoAccounts, error: bootstrapError, isLoading, isSigningIn, signIn, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorKey, setErrorKey] = useState(null);
  const [pendingUserId, setPendingUserId] = useState(null);

  useEffect(() => {
    if (pendingUserId && user?.id === pendingUserId) {
      navigate(getRoleHome(user.role), { replace: true });
    }
  }, [navigate, pendingUserId, user]);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorKey(null);
    try {
      const signedInUser = await signIn({ email, password });
      setPendingUserId(signedInUser.id);
    } catch (error) {
      setErrorKey(getAuthErrorKey(error, 'auth.genericError'));
    }
  }

  function fillAccount(account) {
    setEmail(account.email);
    setPassword(account.password);
    setErrorKey(null);
  }

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6 md:grid-cols-[minmax(0,1fr)_minmax(17rem,0.8fr)]">
      <Card
        className="min-w-0"
        description={t('auth.loginDescription')}
        title={t('auth.loginTitle')}
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          <FormField
            autoComplete="email"
            id="login-email"
            label={t('auth.email')}
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
          <FormField
            autoComplete="current-password"
            id="login-password"
            label={t('auth.password')}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          {(errorKey || bootstrapError) && (
            <p className="rounded-md bg-danger-bg px-3 py-2 text-sm text-danger" role="alert">
              {t(errorKey || 'auth.bootstrapError')}
            </p>
          )}
          <Button className="w-full" disabled={isLoading || isSigningIn} type="submit">
            {isSigningIn ? t('auth.loadingAction') : t('auth.loginButton')}
          </Button>
        </form>
        <p className="mt-5 text-sm text-ink-muted">
          {t('auth.newCustomer')}{' '}
          <Link className="font-medium text-primary-700 underline" to="/register">
            {t('route.register')}
          </Link>
        </p>
      </Card>

      <Card
        className="min-w-0"
        description={t('auth.demoAccountsHint')}
        title={t('auth.demoAccounts')}
      >
        {isLoading ? (
          <p className="text-sm text-ink-muted">{t('auth.loading')}</p>
        ) : (
          <ul className="space-y-2">
            {demoAccounts.map((account) => (
              <li key={account.id}>
                <Button
                  className="w-full justify-between"
                  onClick={() => fillAccount(account)}
                  variant="secondary"
                >
                  <span>{t('auth.useDemoAccount')} {t(`role.${account.role}`)}</span>
                  <span className="min-w-0 truncate pl-2 text-xs text-ink-muted">{account.email}</span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
