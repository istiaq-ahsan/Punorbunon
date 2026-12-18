import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import { formatBDT } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';

export default function MockPaymentModal({
  order,
  paymentMethod,
  open,
  isPending,
  error,
  onClose,
  onSimulate,
}) {
  return (
    <Modal
      footer={(
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            disabled={isPending}
            onClick={() => onSimulate('success')}
          >
            {t('checkout.simulateSuccess')}
          </Button>
          <Button
            disabled={isPending}
            onClick={() => onSimulate('failure')}
            variant="secondary"
          >
            {t('checkout.simulateFailure')}
          </Button>
        </div>
      )}
      onClose={onClose}
      open={open}
      title={t('checkout.paymentTitle')}
    >
      <div className="space-y-3">
        <p className="text-ink-muted">
          {t('checkout.paymentPrompt', {
            method: t(`checkout.method.${paymentMethod}`),
          })}
        </p>
        {order && (
          <p className="font-semibold text-ink">
            {t('checkout.paymentAmount', { amount: formatBDT(order.total) })}
          </p>
        )}
        {isPending && (
          <p aria-live="polite" className="text-sm text-ink-muted">
            {t('checkout.paymentProcessing')}
          </p>
        )}
        {error && (
          <p className="text-sm text-danger" role="alert">{t('checkout.paymentError')}</p>
        )}
      </div>
    </Modal>
  );
}
