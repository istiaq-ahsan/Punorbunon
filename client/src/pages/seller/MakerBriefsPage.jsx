import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { t } from '../../lib/i18n.js';
import { useMakerBriefs } from '../../hooks/usePieces.js';

export default function MakerBriefsPage() {
  const briefsQuery = useMakerBriefs();
  if (briefsQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (briefsQuery.isError) return <StorefrontError onRetry={briefsQuery.refetch} />;

  return (
    <div className="space-y-5">
      <h1 className="font-display text-3xl font-semibold text-ink">{t('seller.briefsTitle')}</h1>
      {briefsQuery.data.length === 0 ? (
        <EmptyState message={t('seller.briefsEmpty')} />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {briefsQuery.data.map((brief) => (
            <li key={brief.id}>
              <Card className="h-full space-y-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">{brief.title}</h2>
                  <p className="text-sm text-ink-muted">{brief.category}</p>
                </div>
                <p className="text-ink">{brief.spec}</p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
