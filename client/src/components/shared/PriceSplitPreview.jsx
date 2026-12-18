import { formatBDT } from '../../lib/format.js';
import { priceSplit } from '../../lib/priceSplit.js';
import { t } from '../../lib/i18n.js';
import Card from '../ui/Card.jsx';

export default function PriceSplitPreview({
  price,
  settings,
  warningTextKey = 'piece.negativeContribution',
}) {
  const parsedPrice = Number(price);
  const split = Number.isInteger(parsedPrice) && parsedPrice > 0
    ? priceSplit(parsedPrice, settings)
    : null;

  return (
    <Card className="space-y-3" title={t('piece.pricePreview')}>
      {split ? (
        <>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-muted">{t('piece.makerPay')}</dt>
              <dd className="font-medium text-ink">{formatBDT(split.makerPay)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{t('piece.packagingFees')}</dt>
              <dd className="font-medium text-ink">{formatBDT(split.packagingFees)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{t('piece.marketing')}</dt>
              <dd className="font-medium text-ink">{formatBDT(split.marketing)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{t('piece.contribution')}</dt>
              <dd className="font-medium text-ink">{formatBDT(split.contribution)}</dd>
            </div>
          </dl>
          {split.negative && (
            <p className="rounded-md border border-danger/30 bg-danger-bg px-3 py-2 text-sm text-danger" role="status">
              {t(warningTextKey)}
            </p>
          )}
        </>
      ) : (
        <p className="text-sm text-ink-muted">{t('piece.pricePreviewHint')}</p>
      )}
    </Card>
  );
}
