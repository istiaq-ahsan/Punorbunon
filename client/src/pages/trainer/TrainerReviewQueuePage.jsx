import { Link, useLocation } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import SafeImage from '../../components/shared/SafeImage.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatRelativeDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useTrainerReviewQueue } from '../../hooks/usePieces.js';

export default function TrainerReviewQueuePage() {
  const location = useLocation();
  const queueQuery = useTrainerReviewQueue();
  if (queueQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (queueQuery.isError) return <StorefrontError onRetry={queueQuery.refetch} />;

  return (
    <div className="space-y-5">
      {location.state?.noticeKey && (
        <p className="rounded-md bg-success-bg p-3 text-success" role="status">
          {t(location.state.noticeKey)}
        </p>
      )}
      <h1 className="font-display text-3xl font-semibold text-ink">{t('trainer.reviewQueueTitle')}</h1>
      {queueQuery.data.length === 0 ? (
        <EmptyState message={t('trainer.reviewQueueEmpty')} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {queueQuery.data.map((piece) => (
            <li key={piece.id}>
              <Card className="h-full space-y-3">
                <SafeImage
                  alt={t('piece.photoAlt', { title: piece.title })}
                  className="aspect-video w-full rounded-md bg-surface-muted object-cover"
                  src={piece.photos?.[0]}
                />
                <div>
                  <h2 className="break-words font-display text-xl font-semibold text-ink">
                    {piece.title}
                  </h2>
                  <p className="text-sm text-ink-muted">
                    {t('trainer.makerAndBrief', {
                      maker: piece.makerDisplayName,
                      brief: piece.briefTitle ?? t('piece.briefUnavailable'),
                    })}
                  </p>
                  <p className="text-sm text-ink-muted">
                    {t('trainer.submittedDate', { date: formatRelativeDate(piece.updatedAt ?? piece.createdAt) })}
                  </p>
                </div>
                <Link
                  className="inline-flex min-h-11 items-center text-primary-700 underline"
                  to={`/trainer/review/${piece.id}`}
                >
                  {t('trainer.openReview')}
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
