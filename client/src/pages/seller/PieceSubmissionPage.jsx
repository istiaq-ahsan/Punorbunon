import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import PriceSplitPreview from '../../components/shared/PriceSplitPreview.jsx';
import SafeImage from '../../components/shared/SafeImage.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import FormField from '../../components/ui/FormField.jsx';
import {
  MAX_PIECE_PHOTO_BYTES,
  MATERIAL_WEIGHT_STEP_KG,
  MIN_PIECE_PRICE_BDT,
  INTEGER_BDT_STEP,
  PIECE_STATUS,
  PIECE_SUBMISSION_STEPS,
} from '../../lib/constants.js';
import { formatBDT, formatNumber } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { usePieceSubmissionOptions, useSellerPiece, useStartPiece, useSubmitPiece } from '../../hooks/usePieces.js';

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('The selected image could not be read.'));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => reject(new Error('The selected image could not be read.'));
    reader.readAsDataURL(file);
  });
}

export default function PieceSubmissionPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const pieceId = searchParams.get('pieceId');
  const optionsQuery = usePieceSubmissionOptions();
  const pieceQuery = useSellerPiece(pieceId);
  const startPiece = useStartPiece();
  const submitPiece = useSubmitPiece();
  const [step, setStep] = useState(
    pieceId ? PIECE_SUBMISSION_STEPS[1] : PIECE_SUBMISSION_STEPS[0],
  );
  const [bundleId, setBundleId] = useState('');
  const [briefId, setBriefId] = useState('');
  const [photos, setPhotos] = useState([]);
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [materials, setMaterials] = useState('');
  const [kgUsed, setKgUsed] = useState('');
  const [proposedPrice, setProposedPrice] = useState('');
  const [photoError, setPhotoError] = useState(false);
  const [actionError, setActionError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const options = optionsQuery.data;
    if (!options) return;
    if (!bundleId) setBundleId(options.bundles[0]?.id ?? '');
    if (!briefId) setBriefId(options.briefs[0]?.id ?? '');
    if (!materials) setMaterials(options.fabricTypes[0] ?? '');
  }, [briefId, bundleId, materials, optionsQuery.data]);

  useEffect(() => {
    if (!pieceId || !pieceQuery.data) return;
    if (pieceQuery.data.status !== PIECE_STATUS.IN_PROGRESS) return;
    setBundleId(pieceQuery.data.bundleId);
    setBriefId(pieceQuery.data.briefId);
    setTitle(pieceQuery.data.title ?? '');
    setStory(pieceQuery.data.story ?? '');
    setMaterials(pieceQuery.data.materials ?? '');
    setKgUsed(pieceQuery.data.proposedKgUsed?.toString() ?? '');
    setProposedPrice(
      pieceQuery.data.proposedPrice > 0 ? pieceQuery.data.proposedPrice.toString() : '',
    );
    setPhotos(pieceQuery.data.photos ?? []);
  }, [navigate, pieceId, pieceQuery.data]);

  if (optionsQuery.isPending || (pieceId && pieceQuery.isPending)) {
    return <LoadingSkeleton className="min-h-72" />;
  }
  if (optionsQuery.isError) return <StorefrontError onRetry={optionsQuery.refetch} />;
  if (pieceId && pieceQuery.isError) return <StorefrontError onRetry={pieceQuery.refetch} />;
  if (pieceId && !pieceQuery.data) return <EmptyState message={t('piece.notFound')} />;
  if (
    pieceId
    && pieceQuery.data.status !== PIECE_STATUS.IN_PROGRESS
    && !submitting
  ) {
    return (
      <EmptyState
        actionLabel={t('piece.viewDetails')}
        message={t('piece.notEditable')}
        onAction={() => navigate(`/seller/pieces/${encodeURIComponent(pieceId)}`)}
      />
    );
  }

  const options = optionsQuery.data;
  const selectedBundle = options.bundles.find((bundle) => bundle.id === bundleId);
  const stepIndex = PIECE_SUBMISSION_STEPS.indexOf(step);
  const allOptionsAvailable = options.bundles.length > 0 && options.briefs.length > 0;

  async function handleStart() {
    setActionError(false);
    try {
      const piece = await startPiece.mutateAsync({ bundleId, briefId });
      setSearchParams({ pieceId: piece.id });
      setStep(PIECE_SUBMISSION_STEPS[1]);
    } catch {
      setActionError(true);
    }
  }

  async function handlePhotoChange(event) {
    const files = Array.from(event.currentTarget.files ?? []);
    setPhotoError(false);
    if (files.length === 0) {
      setPhotos([]);
      return;
    }
    const totalBytes = files.reduce((total, file) => total + file.size, 0);
    if (totalBytes > MAX_PIECE_PHOTO_BYTES) {
      setPhotoError(true);
      setPhotos([]);
      return;
    }
    try {
      setPhotos(await Promise.all(files.map(readImage)));
    } catch {
      setPhotoError(true);
      setPhotos([]);
    }
  }

  function moveToNextStep() {
    setActionError(false);
    setStep(PIECE_SUBMISSION_STEPS[stepIndex + 1]);
  }

  function moveToPreviousStep() {
    setActionError(false);
    setStep(PIECE_SUBMISSION_STEPS[stepIndex - 1]);
  }

  async function handleSubmit() {
    setActionError(false);
    setSubmitting(true);
    try {
      const piece = await submitPiece.mutateAsync({
        pieceId,
        details: { title, story, materials, kgUsed, proposedPrice, photos },
      });
      navigate(`/seller/pieces/${encodeURIComponent(piece.id)}`, {
        state: { noticeKey: 'piece.submittedToast' },
      });
    } catch {
      setSubmitting(false);
      setActionError(true);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="font-display text-3xl font-semibold text-ink">{t('piece.submitTitle')}</h1>
      <ol aria-label={t('piece.stepperLabel')} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PIECE_SUBMISSION_STEPS.map((stepKey, index) => (
          <li
            aria-current={stepKey === step ? 'step' : undefined}
            className={`rounded-md border px-3 py-2 text-sm ${
              stepKey === step ? 'border-primary-600 bg-primary-50 font-medium text-primary-800' : 'border-line text-ink-muted'
            }`}
            key={stepKey}
          >
            <span className="block text-xs">{t('piece.stepCount', {
              current: formatNumber(index + 1, 0),
              total: formatNumber(PIECE_SUBMISSION_STEPS.length, 0),
            })}</span>
            {t(`piece.step.${stepKey}`)}
          </li>
        ))}
      </ol>

      {step === PIECE_SUBMISSION_STEPS[0] && (
        <Card description={t('piece.selectionDescription')} title={t('piece.chooseBundleBrief')}>
          {!allOptionsAvailable ? (
            <div className="space-y-3">
              <EmptyState message={t('piece.optionsEmpty')} />
              <Link className="inline-flex min-h-11 items-center text-primary-700 underline" to="/seller/bundles">
                {t('seller.openBundles')}
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <label className="block space-y-1">
                <span className="text-sm font-medium text-ink">{t('piece.bundle')}</span>
                <select
                  className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
                  onChange={(event) => setBundleId(event.target.value)}
                  required
                  value={bundleId}
                >
                  {options.bundles.map((bundle) => (
                    <option key={bundle.id} value={bundle.id}>
                      {t('piece.bundleOption', {
                        code: bundle.code,
                        available: formatNumber(bundle.availableKg, 2),
                        total: formatNumber(bundle.totalKg, 2),
                      })}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-ink">{t('piece.brief')}</span>
                <select
                  className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
                  onChange={(event) => setBriefId(event.target.value)}
                  required
                  value={briefId}
                >
                  {options.briefs.map((brief) => (
                    <option key={brief.id} value={brief.id}>
                      {t('piece.briefOption', { title: brief.title, category: brief.category })}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-sm text-ink-muted">
                {options.briefs.find((brief) => brief.id === briefId)?.spec}
              </p>
              <Button disabled={startPiece.isPending || !selectedBundle} onClick={handleStart}>
                {t(startPiece.isPending ? 'piece.starting' : 'piece.startMaking')}
              </Button>
            </div>
          )}
        </Card>
      )}

      {step === PIECE_SUBMISSION_STEPS[1] && (
        <Card description={t('piece.photoHint')} title={t('piece.photosTitle')}>
          <div className="space-y-4">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-ink">{t('piece.uploadPhotos')}</span>
              <input
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-ink"
                multiple
                onChange={handlePhotoChange}
                required
                type="file"
              />
            </label>
            <p className="text-sm text-ink-muted">
              {t('piece.photoLimit', {
                size: formatNumber(MAX_PIECE_PHOTO_BYTES / 1024 / 1024, 0),
                count: formatNumber(photos.length, 0),
              })}
            </p>
            {photoError && <p className="text-sm text-danger" role="alert">{t('piece.photoError')}</p>}
            {photos.length > 0 && (
              <ul className="grid gap-3 sm:grid-cols-2">
                {photos.map((photo, index) => (
                  <li key={`${pieceId}-upload-${index}`}>
                    <SafeImage
                      alt={t('piece.photoAlt', { title: title || t('piece.untitled') })}
                      className="aspect-square w-full rounded-md bg-surface-muted object-cover"
                      src={photo}
                    />
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-3">
              <Button onClick={moveToPreviousStep} variant="secondary">{t('piece.back')}</Button>
              <Button disabled={!photos.length} onClick={moveToNextStep}>{t('piece.continue')}</Button>
            </div>
          </div>
        </Card>
      )}

      {step === PIECE_SUBMISSION_STEPS[2] && (
        <Card description={t('piece.detailsDescription')} title={t('piece.detailsTitle')}>
          <div className="space-y-4">
            <FormField
              id="piece-title"
              label={t('piece.title')}
              onChange={(event) => setTitle(event.target.value)}
              required
              value={title}
            />
            <label className="block space-y-1">
              <span className="text-sm font-medium text-ink">{t('piece.story')}</span>
              <textarea
                className="min-h-28 w-full rounded-md border border-line bg-surface px-3 py-2 text-ink"
                onChange={(event) => setStory(event.target.value)}
                required
                value={story}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-ink">{t('piece.materials')}</span>
              <select
                className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
                onChange={(event) => setMaterials(event.target.value)}
                required
                value={materials}
              >
                {options.fabricTypes.map((fabricType) => (
                  <option key={fabricType} value={fabricType}>{fabricType}</option>
                ))}
              </select>
            </label>
            <FormField
              id="piece-kg-used"
              label={t('piece.kgUsed')}
              max={selectedBundle?.availableKg}
              min={MATERIAL_WEIGHT_STEP_KG}
              onChange={(event) => setKgUsed(event.target.value)}
              required
              step={MATERIAL_WEIGHT_STEP_KG}
              type="number"
              value={kgUsed}
            />
            <FormField
              id="piece-proposed-price"
              label={t('piece.proposedPrice')}
              min={MIN_PIECE_PRICE_BDT}
              onChange={(event) => setProposedPrice(event.target.value)}
              required
              step={INTEGER_BDT_STEP}
              type="number"
              value={proposedPrice}
            />
            <PriceSplitPreview price={proposedPrice} settings={options.settings} />
            <div className="flex flex-wrap gap-3">
              <Button onClick={moveToPreviousStep} variant="secondary">{t('piece.back')}</Button>
              <Button
                disabled={
                  !title.trim()
                  || !story.trim()
                  || !materials
                  || !kgUsed
                  || !Number.isFinite(Number(kgUsed))
                  || Number(kgUsed) <= 0
                  || !Number.isInteger(Number(proposedPrice))
                  || Number(proposedPrice) < MIN_PIECE_PRICE_BDT
                }
                onClick={moveToNextStep}
              >
                {t('piece.reviewSubmission')}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {step === PIECE_SUBMISSION_STEPS[3] && (
        <Card description={t('piece.reviewHint')} title={t('piece.reviewBeforeSubmit')}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-ink">{title}</h2>
                <p className="text-sm text-ink-muted">
                  {t('piece.reviewBundleBrief', {
                    bundle: selectedBundle?.code ?? pieceQuery.data?.bundleCode ?? '',
                    brief: options.briefs.find((brief) => brief.id === briefId)?.title
                      ?? pieceQuery.data?.briefTitle
                      ?? '',
                  })}
                </p>
              </div>
              <span className="font-semibold text-ink">
                {Number.isInteger(Number(proposedPrice))
                  ? formatBDT(Number(proposedPrice))
                  : t('piece.invalidPrice')}
              </span>
            </div>
            <p className="whitespace-pre-wrap text-ink">{story}</p>
            <p className="text-sm text-ink-muted">
              {t('piece.reviewMaterialUse', {
                material: materials,
                kg: formatNumber(Number(kgUsed), 2),
              })}
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {photos.map((photo, index) => (
                <li key={`${pieceId}-review-${index}`}>
                  <SafeImage
                    alt={t('piece.photoAlt', { title })}
                    className="aspect-square w-full rounded-md bg-surface-muted object-cover"
                    src={photo}
                  />
                </li>
              ))}
            </ul>
            {actionError && (
              <p className="text-sm text-danger" role="alert">{t('piece.submitError')}</p>
            )}
            <div className="flex flex-wrap gap-3">
              <Button onClick={moveToPreviousStep} variant="secondary">{t('piece.back')}</Button>
              <Button disabled={submitPiece.isPending} onClick={handleSubmit}>
                {t(submitPiece.isPending ? 'piece.submitting' : 'piece.submit')}
              </Button>
            </div>
          </div>
        </Card>
      )}
      {actionError && step !== PIECE_SUBMISSION_STEPS[3] && (
        <p className="text-sm text-danger" role="alert">{t('piece.actionError')}</p>
      )}
      {pieceId && (
        <Link className="inline-flex min-h-11 items-center text-primary-700 underline" to={`/seller/pieces/${encodeURIComponent(pieceId)}`}>
          {t('piece.leaveSubmission')}
        </Link>
      )}
    </div>
  );
}
