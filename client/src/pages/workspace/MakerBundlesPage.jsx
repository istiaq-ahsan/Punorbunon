import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatNumber } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useMakerBundles } from '../../hooks/useBundles.js';

export default function MakerBundlesPage() {
  const bundlesQuery = useMakerBundles();
  if (bundlesQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (bundlesQuery.isError) return <StorefrontError onRetry={bundlesQuery.refetch} />;

  return (
    <div className="space-y-5">
      <h1 className="font-display text-3xl font-semibold text-ink">{t('makerBundles.title')}</h1>
      {bundlesQuery.data.length === 0 ? (
        <EmptyState message={t('makerBundles.empty')} />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {bundlesQuery.data.map((bundle) => (
            <li key={bundle.id}>
              <Card className="h-full space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="break-words font-semibold text-ink">
                    {t('makerBundles.code', { code: bundle.code })}
                  </h2>
                  <span className="rounded-full bg-primary-50 px-3 py-1 text-sm text-primary-800">
                    {t(`bundle.status.${bundle.status}`)}
                  </span>
                </div>
                <p className="text-sm text-ink-muted">
                  {t('makerBundles.weight', {
                    total: formatNumber(bundle.totalKg, 2),
                    used: formatNumber(bundle.usedKg, 2),
                  })}
                </p>
                <ul className="space-y-2 border-t border-line pt-3">
                  {bundle.materialLines.map((line) => (
                    <li className="text-sm text-ink-muted" key={line.id}>
                      {t('sorting.materialLineSummary', {
                        type: line.fabricType,
                        grade: line.grade,
                        kg: formatNumber(line.kg, 2),
                      })}
                    </li>
                  ))}
                </ul>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
