import MakerCard from '../../components/shared/MakerCard.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { t } from '../../lib/i18n.js';
import { useMakers } from '../../hooks/useStorefront.js';

export default function MakersPage() {
  const makersQuery = useMakers();

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold text-ink">{t('maker.title')}</h1>
        <p className="text-ink-muted">{t('maker.description')}</p>
      </header>
      {makersQuery.isPending && <LoadingSkeleton />}
      {makersQuery.isError && <StorefrontError onRetry={makersQuery.refetch} />}
      {makersQuery.isSuccess && makersQuery.data.length === 0 && (
        <EmptyState message={t('maker.empty')} />
      )}
      {makersQuery.isSuccess && makersQuery.data.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {makersQuery.data.map((maker) => <MakerCard key={maker.id} maker={maker} />)}
        </div>
      )}
    </div>
  );
}
