import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Modal from '../../components/ui/Modal.jsx';
import useCart from '../../hooks/useCart.js';
import { resetDemo } from '../../providers/mock/seed.js';
import { t } from '../../lib/i18n.js';

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { clearCart } = useCart();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [result, setResult] = useState(null);

  async function handleReset() {
    setResult(null);
    setIsResetting(true);
    try {
      resetDemo();
      await clearCart();
      await queryClient.invalidateQueries();
      setConfirmOpen(false);
      setResult('success');
    } catch {
      setResult('error');
    } finally {
      setIsResetting(false);
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="font-display text-3xl font-semibold text-ink">
        {t('adminSettings.title')}
      </h1>
      <Card
        className="space-y-4"
        description={t('adminSettings.resetDescription')}
        title={t('adminSettings.resetTitle')}
      >
        {result && (
          <p
            className={`text-sm ${result === 'error' ? 'text-danger' : 'text-success'}`}
            role={result === 'error' ? 'alert' : 'status'}
          >
            {t(`adminSettings.reset${result === 'error' ? 'Error' : 'Success'}`)}
          </p>
        )}
        <Button onClick={() => setConfirmOpen(true)} variant="danger">
          {t('adminSettings.resetButton')}
        </Button>
      </Card>
      <Modal
        footer={(
          <>
            <Button
              disabled={isResetting}
              onClick={() => setConfirmOpen(false)}
              variant="secondary"
            >
              {t('ui.cancel')}
            </Button>
            <Button disabled={isResetting} onClick={handleReset} variant="danger">
              {t(isResetting ? 'adminSettings.resetWorking' : 'adminSettings.resetButton')}
            </Button>
          </>
        )}
        onClose={() => setConfirmOpen(false)}
        open={confirmOpen}
        title={t('adminSettings.resetConfirmTitle')}
      >
        <p className="text-ink-muted">{t('adminSettings.resetConfirmMessage')}</p>
      </Modal>
    </div>
  );
}
