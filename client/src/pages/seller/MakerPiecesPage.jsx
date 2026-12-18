import { Link } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatusChip from '../../components/ui/StatusChip.jsx';
import { formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useSellerPieces } from '../../hooks/usePieces.js';

export default function MakerPiecesPage() {
  const piecesQuery = useSellerPieces();
  if (piecesQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (piecesQuery.isError) return <StorefrontError onRetry={piecesQuery.refetch} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold text-ink">{t('seller.piecesTitle')}</h1>
        <Link className="inline-flex min-h-11 items-center rounded-md bg-primary-600 px-4 font-medium text-white hover:bg-primary-700" to="/seller/pieces/new">
          {t('piece.startSubmission')}
        </Link>
      </div>
      {piecesQuery.data.length === 0 ? (
        <EmptyState message={t('seller.piecesEmpty')} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {piecesQuery.data.map((piece) => (
            <li key={piece.id}>
              <Card className="h-full space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words font-display text-xl font-semibold text-ink">
                      {piece.title || t('piece.untitled')}
                    </h2>
                    <p className="text-sm text-ink-muted">
                      {t('seller.pieceBriefBundle', {
                        brief: piece.briefTitle ?? t('piece.briefUnavailable'),
                        bundle: piece.bundleCode ?? t('piece.bundleUnavailable'),
                      })}
                    </p>
                  </div>
                  <StatusChip label={t(`piece.status.${piece.status}`)} status={piece.status} />
                </div>
                <p className="text-sm text-ink-muted">{formatFullDate(piece.createdAt)}</p>
                {piece.reviewNote && (
                  <p className="rounded-md bg-warning-bg p-3 text-sm text-warning">
                    {t('piece.latestReviewNote', { note: piece.reviewNote })}
                  </p>
                )}
                <Link
                  className="inline-flex min-h-11 items-center text-primary-700 underline"
                  to={`/seller/pieces/${piece.id}`}
                >
                  {t('piece.viewDetails')}
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
