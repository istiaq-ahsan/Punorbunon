import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatusChip from '../../components/ui/StatusChip.jsx';
import { formatBDT, formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useMakerEarnings } from '../../hooks/useEarnings.js';

export default function MakerEarningsPage() {
  const earningsQuery = useMakerEarnings();
  if (earningsQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (earningsQuery.isError) return <StorefrontError onRetry={earningsQuery.refetch} />;

  const { lines, payouts } = earningsQuery.data;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-ink">{t('seller.earningsTitle')}</h1>
      <Card title={t('seller.ledgerTitle')}>
        {lines.length === 0 ? (
          <EmptyState message={t('seller.earningsEmpty')} />
        ) : (
          <ul className="divide-y divide-line">
            {lines.map((line) => (
              <li className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0" key={line.id}>
                <div className="min-w-0">
                  <p className="break-words font-medium text-ink">
                    {line.pieceTitle || t('piece.untitled')}
                  </p>
                  <p className="text-sm text-ink-muted">{formatFullDate(line.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-ink">{formatBDT(line.amount)}</span>
                  <StatusChip label={t(`earning.status.${line.status}`)} status={line.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title={t('seller.payoutHistory')}>
        {payouts.length === 0 ? (
          <EmptyState message={t('seller.payoutsEmpty')} />
        ) : (
          <ul className="divide-y divide-line">
            {payouts.map((payout) => (
              <li className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0" key={payout.id}>
                <div>
                  <p className="font-medium text-ink">{formatBDT(payout.amount)}</p>
                  <p className="text-sm text-ink-muted">
                    {payout.paidAt ? formatFullDate(payout.paidAt) : formatFullDate(payout.createdAt)}
                  </p>
                </div>
                <StatusChip label={t(`payout.status.${payout.status}`)} status={payout.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
