import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import SafeImage from '../../components/shared/SafeImage.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Modal from '../../components/ui/Modal.jsx';
import StatusChip from '../../components/ui/StatusChip.jsx';
import { PIECE_REVIEW_CHECKS } from '../../lib/constants.js';
import { formatBDT, formatNumber } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import {
  useApprovePiece,
  useRejectPiece,
  useTrainerReview,
} from '../../hooks/usePieces.js';

function makeInitialChecklist() {
  return Object.fromEntries(PIECE_REVIEW_CHECKS.map((check) => [check, false]));
}

export default function TrainerReviewDetailPage() {
  const { pieceId } = useParams();
  const navigate = useNavigate();
  const reviewQuery = useTrainerReview(pieceId);
  const approvePiece = useApprovePiece();
  const rejectPiece = useRejectPiece();
  const [checklist, setChecklist] = useState(makeInitialChecklist);
  const [note, setNote] = useState('');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [actionError, setActionError] = useState(false);

  useEffect(() => {
    if (reviewQuery.data?.reviewChecklist) {
      setChecklist(reviewQuery.data.reviewChecklist);
    }
  }, [reviewQuery.data]);

  if (reviewQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (reviewQuery.isError) return <StorefrontError onRetry={reviewQuery.refetch} />;
  if (!reviewQuery.data) return <EmptyState message={t('trainer.reviewNotFound')} />;

  const piece = reviewQuery.data;
  const allChecksPassed = PIECE_REVIEW_CHECKS.every((check) => checklist[check]);

  async function handleApprove() {
    setActionError(false);
    try {
      await approvePiece.mutateAsync({ pieceId: piece.id, checklist });
      navigate('/trainer/review', { state: { noticeKey: 'trainer.approvedToast' } });
    } catch {
      setActionError(true);
    }
  }

  async function handleReject() {
    setActionError(false);
    try {
      await rejectPiece.mutateAsync({ pieceId: piece.id, note, checklist });
      navigate('/trainer/review', { state: { noticeKey: 'trainer.rejectedToast' } });
    } catch {
      setActionError(true);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="break-words font-display text-3xl font-semibold text-ink">
            {t('trainer.reviewTitle', { title: piece.title })}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {t('trainer.makerAndBrief', {
              maker: piece.makerDisplayName,
              brief: piece.briefTitle ?? t('piece.briefUnavailable'),
            })}
          </p>
        </div>
        <StatusChip label={t('piece.status.submitted')} status="submitted" />
      </div>

      <Card title={t('piece.photosTitle')}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {piece.photos.map((photo, index) => (
            <li key={`${piece.id}-review-photo-${index}`}>
              <SafeImage
                alt={t('piece.photoAlt', { title: piece.title })}
                className="aspect-square w-full rounded-md bg-surface-muted object-cover"
                src={photo}
              />
            </li>
          ))}
        </ul>
      </Card>

      <Card title={t('trainer.pieceDetails')}>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-ink-muted">{t('piece.brief')}</dt>
            <dd className="text-ink">{piece.briefTitle}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-muted">{t('piece.bundle')}</dt>
            <dd className="text-ink">{piece.bundleCode}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-muted">{t('piece.materials')}</dt>
            <dd className="text-ink">{piece.materials}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-muted">{t('piece.materialUse')}</dt>
            <dd className="text-ink">
              {piece.proposedKgUsed
                ? t('piece.kgValue', { kg: formatNumber(piece.proposedKgUsed, 2) })
                : t('piece.notProvided')}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-ink-muted">{t('piece.proposedPrice')}</dt>
            <dd className="text-ink">{formatBDT(piece.proposedPrice)}</dd>
          </div>
        </dl>
        <p className="mt-4 whitespace-pre-wrap text-ink">{piece.story}</p>
        <p className="mt-4 text-sm text-ink-muted">{piece.briefSpec}</p>
      </Card>

      <Card description={t('trainer.checklistDescription')} title={t('trainer.checklistTitle')}>
        <fieldset className="space-y-3">
          <legend className="sr-only">{t('trainer.checklistTitle')}</legend>
          {PIECE_REVIEW_CHECKS.map((check) => (
            <label className="flex min-h-11 items-center gap-3 text-ink" key={check}>
              <input
                checked={Boolean(checklist[check])}
                className="h-5 w-5 accent-primary-700"
                onChange={(event) => {
                  setChecklist((current) => ({ ...current, [check]: event.target.checked }));
                }}
                type="checkbox"
              />
              {t(`trainer.check.${check}`)}
            </label>
          ))}
        </fieldset>
      </Card>

      <Card title={t('trainer.decisionTitle')}>
        <div className="space-y-4">
          <FormField
            id="piece-review-note"
            label={t('trainer.rejectNote')}
            hint={t('trainer.rejectNoteHint')}
            onChange={(event) => setNote(event.target.value)}
            value={note}
          />
          {actionError && (
            <p className="text-sm text-danger" role="alert">{t('trainer.reviewActionError')}</p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={!allChecksPassed || approvePiece.isPending}
              onClick={handleApprove}
            >
              {t(approvePiece.isPending ? 'trainer.approving' : 'trainer.approve')}
            </Button>
            <Button
              disabled={!note.trim() || rejectPiece.isPending}
              onClick={() => setRejectOpen(true)}
              variant="danger"
            >
              {t('trainer.reviewReject')}
            </Button>
            <Link className="inline-flex min-h-11 items-center text-primary-700 underline" to="/trainer/review">
              {t('trainer.backToQueue')}
            </Link>
          </div>
        </div>
      </Card>

      <Modal
        footer={(
          <>
            <Button onClick={() => setRejectOpen(false)} variant="secondary">{t('ui.cancel')}</Button>
            <Button disabled={rejectPiece.isPending} onClick={handleReject} variant="danger">
              {t(rejectPiece.isPending ? 'trainer.rejecting' : 'trainer.confirmReject')}
            </Button>
          </>
        )}
        onClose={() => setRejectOpen(false)}
        open={rejectOpen}
        title={t('trainer.confirmRejectTitle')}
      >
        <p className="text-ink-muted">{t('trainer.confirmRejectMessage')}</p>
        <p className="mt-3 whitespace-pre-wrap font-medium text-ink">{note}</p>
        {actionError && (
          <p className="mt-3 text-sm text-danger" role="alert">{t('trainer.reviewActionError')}</p>
        )}
      </Modal>
    </div>
  );
}
