import { Link, useParams } from 'react-router-dom';
import MakerCard from '../../components/shared/MakerCard.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import ProductCard from '../../components/shared/ProductCard.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { t } from '../../lib/i18n.js';
import { useMaker } from '../../hooks/useStorefront.js';

export default function MakerProfilePage() {
  const { id } = useParams();
  const makerQuery = useMaker(id);

  if (makerQuery.isPending) return <LoadingSkeleton className="min-h-96" />;
  if (makerQuery.isError) return <StorefrontError onRetry={makerQuery.refetch} />;
  if (!makerQuery.data) {
    return (
      <div className="space-y-4">
        <EmptyState message={t('maker.notFound')} />
        <Link className="font-medium text-primary-700 underline" to="/makers">
          {t('maker.title')}
        </Link>
      </div>
    );
  }

  const maker = makerQuery.data;

  return (
    <div className="space-y-8">
      <MakerCard maker={maker} showProfileLink={false} />
      <section aria-labelledby="maker-pieces">
        <h1 className="mb-4 font-display text-2xl font-semibold text-ink" id="maker-pieces">
          {t('maker.piecesTitle')}
        </h1>
        {maker.pieces.length === 0 ? (
          <EmptyState message={t('maker.piecesEmpty')} />
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {maker.pieces.map((piece) => (
              <ProductCard key={piece.id} product={piece} showMaker={false} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
