import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import SafeImage from '../../components/shared/SafeImage.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatusChip from '../../components/ui/StatusChip.jsx';
import { PIECE_STATUS } from '../../lib/constants.js';
import { formatBDT, formatFullDate, formatNumber } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useRestartPiece, useSellerPiece, useStartPiece } from '../../hooks/usePieces.js';

export default function MakerPieceDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const pieceQuery = useSellerPiece(id);
  const startPiece = useStartPiece();
  const restartPiece = useRestartPiece();
  const [actionError, setActionError] = useState(false);

  async function handleRestart() {
    setActionError(false);
    try {
      await restartPiece.mutateAsync(id);
      navigate(`/seller/pieces/new?pieceId=${encodeURIComponent(id)}`);
    } catch {
      setActionError(true);
    }
  }

  async function handleStartBriefed() {
    setActionError(false);
    try {
      await startPiece.mutateAsync({ pieceId: id });
      navigate(`/seller/pieces/new?pieceId=${encodeURIComponent(id)}`);
    } catch {
      setActionError(true);
    }
  }

  if (pieceQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (pieceQuery.isError) return <StorefrontError onRetry={pieceQuery.refetch} />;
  if (!pieceQuery.data) return <EmptyState message={t('piece.notFound')} />;

  const piece = pieceQuery.data;
  return (
    <div className="space-y-5">
      {location.state?.noticeKey && (
        <p className="rounded-md bg-success-bg p-3 text-success" role="status">
          {t(location.state.noticeKey)}
        </p>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="break-words font-display text-3xl font-semibold text-ink">
            {piece.title || t('piece.untitled')}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {t('seller.pieceBriefBundle', {
              brief: piece.briefTitle ?? t('piece.briefUnavailable'),
              bundle: piece.bundleCode ?? t('piece.bundleUnavailable'),
            })}
          </p>
        </div>
        <StatusChip label={t(`piece.status.${piece.status}`)} status={piece.status} />
      </div>

      <Card title={t('piece.detailsTitle')}>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-ink-muted">{t('piece.materials')}</dt>
            <dd className="text-ink">{piece.materials || t('piece.notProvided')}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-muted">{t('piece.materialUse')}</dt>
            <dd className="text-ink">
              {piece.kgUsed > 0
                ? t('piece.kgValue', { kg: formatNumber(piece.kgUsed, 2) })
                : piece.proposedKgUsed
                  ? t('piece.proposedKgValue', { kg: formatNumber(piece.proposedKgUsed, 2) })
                  : t('piece.notProvided')}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-ink-muted">{t('piece.proposedPrice')}</dt>
            <dd className="text-ink">
              {piece.proposedPrice > 0 ? formatBDT(piece.proposedPrice) : t('piece.notProvided')}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-ink-muted">{t('piece.created')}</dt>
            <dd className="text-ink">{formatFullDate(piece.createdAt)}</dd>
          </div>
        </dl>
        {piece.story && <p className="mt-4 whitespace-pre-wrap text-ink">{piece.story}</p>}
      </Card>

      {piece.photos.length > 0 && (
        <Card title={t('piece.photosTitle')}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {piece.photos.map((photo, index) => (
              <li key={`${piece.id}-photo-${index}`}>
                <SafeImage
                  alt={t('piece.photoAlt', { title: piece.title || t('piece.untitled') })}
                  className="aspect-square w-full rounded-md bg-surface-muted object-cover"
                  src={photo}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {piece.reviewHistory.length > 0 && (
        <Card title={t('piece.reviewHistory')}>
          <ol className="space-y-4">
            {piece.reviewHistory.map((review, index) => (
              <li className="border-l-2 border-line pl-4" key={`${piece.id}-review-${index}`}>
                <p className="font-medium text-ink">
                  {t(`piece.reviewDecision.${review.decision}`)}
                </p>
                <p className="text-sm text-ink-muted">{formatFullDate(review.reviewedAt)}</p>
                {review.note && <p className="mt-2 text-ink">{review.note}</p>}
              </li>
            ))}
          </ol>
        </Card>
      )}

      {piece.reviewNote && (
        <Card title={t('piece.remakeNote')}>
          <p className="whitespace-pre-wrap text-ink">{piece.reviewNote}</p>
        </Card>
      )}

      {piece.status === PIECE_STATUS.BRIEFED && (
        <Button disabled={startPiece.isPending} onClick={handleStartBriefed}>
          {t(startPiece.isPending ? 'piece.starting' : 'piece.startMaking')}
        </Button>
      )}
      {piece.status === PIECE_STATUS.REMAKE && (
        <Button disabled={restartPiece.isPending} onClick={handleRestart}>
          {t(restartPiece.isPending ? 'piece.restarting' : 'piece.restart')}
        </Button>
      )}
      {piece.status === PIECE_STATUS.IN_PROGRESS && (
        <Link className="inline-flex min-h-11 items-center text-primary-700 underline" to={`/seller/pieces/new?pieceId=${encodeURIComponent(piece.id)}`}>
          {t('piece.continueSubmission')}
        </Link>
      )}
      {actionError && (
        <p className="text-sm text-danger" role="alert">{t('piece.actionError')}</p>
      )}
      <Link className="inline-flex min-h-11 items-center text-primary-700 underline" to="/seller/pieces">
        {t('seller.backToPieces')}
      </Link>
    </div>
  );
}
