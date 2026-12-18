import Button from '../ui/Button.jsx';
import { t } from '../../lib/i18n.js';

export default function StorefrontError({ onRetry }) {
  return (
    <div className="rounded-lg border border-danger/30 bg-danger-bg p-5" role="alert">
      <p className="text-sm text-danger">{t('storefront.loadError')}</p>
      {onRetry && (
        <Button className="mt-3" onClick={onRetry} variant="secondary">
          {t('storefront.tryAgain')}
        </Button>
      )}
    </div>
  );
}
