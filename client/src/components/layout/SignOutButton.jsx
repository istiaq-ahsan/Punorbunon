import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../ui/Button.jsx';
import useAuth from '../../hooks/useAuth.js';
import { t } from '../../lib/i18n.js';

export default function SignOutButton() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState(false);

  async function handleSignOut() {
    setError(false);
    try {
      await signOut();
      navigate('/', { replace: true });
    } catch {
      setError(true);
    }
  }

  return (
    <div className="flex flex-col items-end">
      <Button onClick={handleSignOut} size="sm" variant="ghost">
        {t('nav.signOut')}
      </Button>
      {error && <span className="text-xs text-danger" role="alert">{t('auth.signOutError')}</span>}
    </div>
  );
}
