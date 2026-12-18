import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import SafeImage from '../../components/shared/SafeImage.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import FormField from '../../components/ui/FormField.jsx';
import {
  MAX_PICKUP_PHOTO_BYTES,
  MATERIAL_WEIGHT_STEP_KG,
  TASK_STATUS,
} from '../../lib/constants.js';
import { formatFullDate, formatNumber } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useConfirmPickup, usePickupTask } from '../../hooks/usePickupTasks.js';

function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('The selected photo could not be read.'));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => reject(new Error('The selected photo could not be read.'));
    reader.readAsDataURL(file);
  });
}

export default function PickupDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const taskQuery = usePickupTask(id);
  const confirmPickup = useConfirmPickup();
  const [weightKg, setWeightKg] = useState('');
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoError, setPhotoError] = useState(false);
  const [actionError, setActionError] = useState(false);

  async function handlePhotoChange(event) {
    const [file] = event.target.files ?? [];
    setPhotoError(false);
    setPhotoUrl('');
    if (!file) return;
    if (file.size > MAX_PICKUP_PHOTO_BYTES) {
      setPhotoError(true);
      return;
    }
    try {
      setPhotoUrl(await readPhoto(file));
    } catch {
      setPhotoError(true);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setActionError(false);
    try {
      await confirmPickup.mutateAsync({
        taskId: id,
        details: { weightKg, photoUrl, notes },
      });
      navigate('/delivery');
    } catch {
      setActionError(true);
    }
  }

  if (taskQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (taskQuery.isError) return <StorefrontError onRetry={taskQuery.refetch} />;
  if (!taskQuery.data) return <EmptyState message={t('delivery.pickupNotFound')} />;

  const task = taskQuery.data;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="break-words font-display text-3xl font-semibold text-ink">
        {t('delivery.pickupDetailTitle')}
      </h1>
      <Card className="space-y-3">
        <h2 className="font-semibold text-ink">{task.donation.name}</h2>
        <p className="break-words text-ink-muted">{task.donation.address}</p>
        <a
          className="inline-flex min-h-11 items-center text-primary-700 underline"
          href={`tel:${task.donation.phone}`}
        >
          {task.donation.phone}
        </a>
        <p className="text-ink">
          {t('delivery.pickupDateValue', {
            date: formatFullDate(task.donation.pickupDate),
          })}
        </p>
        <p className="text-sm text-ink-muted">
          {task.donation.itemTypes
            .map((itemType) => t(`donation.itemType.${itemType}`))
            .join(t('ui.listSeparator'))}
        </p>
      </Card>

      {task.status === TASK_STATUS.DONE ? (
        <Card title={t('delivery.pickupComplete')}>
          <p className="text-ink-muted">
            {t('delivery.weightValue', {
              weight: formatNumber(task.donation.weightKg, 2),
            })}
          </p>
          <SafeImage
            alt={t('delivery.photoPreview')}
            className="mt-4 aspect-[4/3] max-h-96 w-full rounded-lg object-contain"
            src={task.donation.photoUrl}
          />
        </Card>
      ) : (
        <Card title={t('delivery.confirmPickup')}>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <FormField
              id="pickup-weight"
              label={t('delivery.weightKg')}
              min={MATERIAL_WEIGHT_STEP_KG}
              onChange={(event) => setWeightKg(event.target.value)}
              required
              step={MATERIAL_WEIGHT_STEP_KG}
              type="number"
              value={weightKg}
            />
            <div className="space-y-2">
              <label className="block text-sm font-medium text-ink" htmlFor="pickup-photo">
                {t('delivery.pickupPhoto')}
              </label>
              <input
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-ink"
                id="pickup-photo"
                onChange={handlePhotoChange}
                required
                type="file"
              />
              <p className="text-sm text-ink-muted">{t('delivery.photoLimit')}</p>
              {photoError && (
                <p className="text-sm text-danger" role="alert">{t('delivery.photoError')}</p>
              )}
              {photoUrl && (
                <SafeImage
                  alt={t('delivery.photoPreview')}
                  className="aspect-[4/3] max-h-96 w-full rounded-lg object-contain"
                  src={photoUrl}
                />
              )}
            </div>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-ink">{t('delivery.pickupNotes')}</span>
              <textarea
                className="min-h-24 w-full rounded-md border border-line bg-surface px-3 py-2 text-ink"
                onChange={(event) => setNotes(event.target.value)}
                value={notes}
              />
            </label>
            {actionError && (
              <p className="text-sm text-danger" role="alert">{t('delivery.confirmPickupError')}</p>
            )}
            <Button
              className="w-full sm:w-auto"
              disabled={confirmPickup.isPending || !photoUrl}
              type="submit"
            >
              {t(confirmPickup.isPending ? 'delivery.savingPickup' : 'delivery.savePickup')}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
