import { Link } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import { formatBDT, formatFullDate, formatNumber } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useMakerDashboard } from '../../hooks/useEarnings.js';
import { useMakerBundles } from '../../hooks/useBundles.js';
import { useMakerBriefs, useSellerPieces } from '../../hooks/usePieces.js';

export default function MakerDashboardPage() {
  const dashboardQuery = useMakerDashboard();
  const bundlesQuery = useMakerBundles();
  const briefsQuery = useMakerBriefs();
  const piecesQuery = useSellerPieces();

  if (
    dashboardQuery.isPending
    || bundlesQuery.isPending
    || briefsQuery.isPending
    || piecesQuery.isPending
  ) {
    return <LoadingSkeleton className="min-h-72" />;
  }
  if (
    dashboardQuery.isError
    || bundlesQuery.isError
    || briefsQuery.isError
    || piecesQuery.isError
  ) {
    return <StorefrontError onRetry={() => {
      dashboardQuery.refetch();
      bundlesQuery.refetch();
      briefsQuery.refetch();
      piecesQuery.refetch();
    }} />;
  }

  const dashboard = dashboardQuery.data;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-ink">
        {t('seller.dashboardTitle')}
      </h1>
      <section aria-label={t('seller.earningsStats')} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('seller.totalEarnings')} value={formatBDT(dashboard.totalEarnings)} />
        <StatCard label={t('seller.thisMonth')} value={formatBDT(dashboard.thisMonth)} />
        <StatCard label={t('seller.accruedEarnings')} value={formatBDT(dashboard.accruedEarnings)} />
        <StatCard label={t('seller.paidEarnings')} value={formatBDT(dashboard.paidEarnings)} />
      </section>
      <section aria-label={t('seller.rating')} className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label={t('seller.rating')}
          note={t('seller.ratingCount', { count: formatNumber(dashboard.ratingCount, 0) })}
          value={dashboard.averageRating === null
            ? t('seller.noRatings')
            : t('seller.ratingValue', { rating: formatNumber(dashboard.averageRating, 1) })}
        />
      </section>
      <Card title={t('seller.nextPayDay')}>
        <p className="font-medium text-ink">{formatFullDate(dashboard.nextPayDay)}</p>
        <p className="mt-1 text-sm text-ink-muted">{t('seller.nextPayDayHint')}</p>
      </Card>
      <section aria-label={t('seller.workspaceLinks')} className="grid gap-4 md:grid-cols-3">
        <Card title={t('route.bundles')}>
          <p className="text-sm text-ink-muted">
            {t('seller.bundleCount', { count: formatNumber(bundlesQuery.data.length, 0) })}
          </p>
          <Link className="mt-3 inline-flex min-h-11 items-center text-primary-700 underline" to="/seller/bundles">
            {t('seller.openBundles')}
          </Link>
        </Card>
        <Card title={t('route.briefs')}>
          <p className="text-sm text-ink-muted">
            {t('seller.briefCount', { count: formatNumber(briefsQuery.data.length, 0) })}
          </p>
          <Link className="mt-3 inline-flex min-h-11 items-center text-primary-700 underline" to="/seller/briefs">
            {t('seller.openBriefs')}
          </Link>
        </Card>
        <Card title={t('route.pieces')}>
          <p className="text-sm text-ink-muted">
            {t('seller.pieceCount', { count: formatNumber(piecesQuery.data.length, 0) })}
          </p>
          <Link className="mt-3 inline-flex min-h-11 items-center text-primary-700 underline" to="/seller/pieces">
            {t('seller.openPieces')}
          </Link>
        </Card>
      </section>
      <Link className="inline-flex min-h-11 items-center font-medium text-primary-700 underline" to="/seller/pieces/new">
        {t('piece.startSubmission')}
      </Link>
    </div>
  );
}
