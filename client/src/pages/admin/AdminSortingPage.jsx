import { useEffect, useState } from 'react';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { BUNDLE_STATUS, MATERIAL_WEIGHT_STEP_KG } from '../../lib/constants.js';
import { formatNumber } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useAssignBundle, useCreateBundle, useSortingQueue } from '../../hooks/useBundles.js';
import { useMarkDonationSorted } from '../../hooks/useDonations.js';

function createLineKey() {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('crypto.randomUUID is required to add a material line.');
  }
  return globalThis.crypto.randomUUID();
}

export default function AdminSortingPage() {
  const queueQuery = useSortingQueue();
  const markSorted = useMarkDonationSorted();
  const createBundle = useCreateBundle();
  const assignBundle = useAssignBundle();
  const [donationId, setDonationId] = useState('');
  const [makerId, setMakerId] = useState('');
  const [lines, setLines] = useState([]);
  const [actionError, setActionError] = useState(false);

  useEffect(() => {
    if (
      queueQuery.data
      && !queueQuery.data.donations.some((donation) => donation.id === donationId)
    ) {
      setDonationId(queueQuery.data.donations[0]?.id ?? '');
      setLines([]);
    }
  }, [donationId, queueQuery.data]);

  useEffect(() => {
    if (
      queueQuery.data
      && !queueQuery.data.makers.some((maker) => maker.id === makerId)
    ) {
      setMakerId(queueQuery.data.makers[0]?.id ?? '');
    }
  }, [makerId, queueQuery.data]);

  const donation = queueQuery.data?.donations.find((entry) => entry.id === donationId);

  function addMaterialLine() {
    const [fabricType] = queueQuery.data?.fabricTypes ?? [];
    const [grade] = queueQuery.data?.grades ?? [];
    if (!fabricType || !grade) return;
    setLines((current) => [...current, {
      clientKey: createLineKey(),
      fabricType,
      grade,
      kg: '',
    }]);
  }

  function updateLine(clientKey, field, value) {
    setLines((current) => current.map((line) => (
      line.clientKey === clientKey ? { ...line, [field]: value } : line
    )));
  }

  async function handleMarkSorted(event) {
    event.preventDefault();
    setActionError(false);
    try {
      await markSorted.mutateAsync({
        id: donation.id,
        materialLines: lines.map(({ clientKey, ...line }) => line),
      });
      setLines([]);
    } catch {
      setActionError(true);
    }
  }

  async function handleCreateBundle() {
    setActionError(false);
    try {
      await createBundle.mutateAsync(donation.id);
    } catch {
      setActionError(true);
    }
  }

  async function handleAssignBundle() {
    setActionError(false);
    try {
      await assignBundle.mutateAsync({ bundleId: donation.bundle.id, makerId });
    } catch {
      setActionError(true);
    }
  }

  if (queueQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (queueQuery.isError) return <StorefrontError onRetry={queueQuery.refetch} />;

  return (
    <div className="space-y-5">
      <h1 className="font-display text-3xl font-semibold text-ink">{t('sorting.title')}</h1>
      {queueQuery.data.donations.length === 0 ? (
        <EmptyState message={t('sorting.empty')} />
      ) : (
        <>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-ink">{t('sorting.selectDonation')}</span>
            <select
              className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
              onChange={(event) => {
                setDonationId(event.target.value);
                setLines([]);
              }}
              value={donationId}
            >
              {queueQuery.data.donations.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {t('sorting.donationOption', {
                    area: entry.area,
                    id: entry.id,
                    status: t(`donation.status.${entry.status}`),
                  })}
                </option>
              ))}
            </select>
          </label>

          {donation && (
            <Card className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-semibold text-ink">{donation.name}</p>
                  <p className="text-sm text-ink-muted">
                    {t('sorting.pickupWeight', {
                      weight: formatNumber(donation.weightKg ?? 0, 2),
                    })}
                  </p>
                </div>
                <span className="rounded-full bg-primary-50 px-3 py-1 text-sm text-primary-800">
                  {t(`donation.status.${donation.status}`)}
                </span>
              </div>
              {donation.canSort && (
                <form className="space-y-4" onSubmit={handleMarkSorted}>
                  <h2 className="font-semibold text-ink">{t('sorting.materialLines')}</h2>
                  {lines.map((line) => (
                    <div className="grid gap-3 rounded-lg border border-line p-3 sm:grid-cols-3" key={line.clientKey}>
                      <label className="space-y-1">
                        <span className="text-sm font-medium text-ink">{t('sorting.fabricType')}</span>
                        <select
                          className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
                          onChange={(event) => updateLine(line.clientKey, 'fabricType', event.target.value)}
                          required
                          value={line.fabricType}
                        >
                          {queueQuery.data.fabricTypes.map((fabricType) => (
                            <option key={fabricType} value={fabricType}>{fabricType}</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-sm font-medium text-ink">{t('sorting.grade')}</span>
                        <select
                          className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
                          onChange={(event) => updateLine(line.clientKey, 'grade', event.target.value)}
                          required
                          value={line.grade}
                        >
                          {queueQuery.data.grades.map((grade) => (
                            <option key={grade} value={grade}>{grade}</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-sm font-medium text-ink">{t('sorting.weightKg')}</span>
                        <input
                          className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
                          min={MATERIAL_WEIGHT_STEP_KG}
                          onChange={(event) => updateLine(line.clientKey, 'kg', event.target.value)}
                          required
                          step={MATERIAL_WEIGHT_STEP_KG}
                          type="number"
                          value={line.kg}
                        />
                      </label>
                      <Button
                        className="sm:col-span-3 sm:justify-self-start"
                        onClick={() => setLines((current) => (
                          current.filter((entry) => entry.clientKey !== line.clientKey)
                        ))}
                        variant="ghost"
                      >
                        {t('sorting.removeLine')}
                      </Button>
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-3">
                    <Button onClick={addMaterialLine} variant="secondary">
                      {t('sorting.addLine')}
                    </Button>
                    <Button disabled={markSorted.isPending || lines.length === 0} type="submit">
                      {t(markSorted.isPending ? 'sorting.saving' : 'sorting.markSorted')}
                    </Button>
                  </div>
                </form>
              )}

              {donation.canCreateBundle && (
                <div className="space-y-3">
                  <h2 className="font-semibold text-ink">{t('sorting.bundleTitle')}</h2>
                  <ul className="space-y-2">
                    {donation.materialLines.map((line) => (
                      <li className="text-sm text-ink-muted" key={line.id}>
                        {t('sorting.materialLineSummary', {
                          type: line.fabricType,
                          grade: line.grade,
                          kg: formatNumber(line.kg, 2),
                        })}
                      </li>
                    ))}
                  </ul>
                  <Button disabled={createBundle.isPending} onClick={handleCreateBundle}>
                    {t(createBundle.isPending ? 'sorting.creatingBundle' : 'sorting.createBundle')}
                  </Button>
                </div>
              )}

              {donation.bundle?.status === BUNDLE_STATUS.CREATED && (
                <div className="space-y-4 rounded-lg border border-line p-4">
                  <h2 className="font-semibold text-ink">
                    {t('sorting.bundleCode', { code: donation.bundle.code })}
                  </h2>
                  <p className="text-sm text-ink-muted">
                    {t('sorting.bundleWeight', {
                      weight: formatNumber(donation.bundle.totalKg, 2),
                    })}
                  </p>
                  {queueQuery.data.makers.length === 0 ? (
                    <p className="text-sm text-ink-muted">{t('sorting.noMakers')}</p>
                  ) : (
                    <>
                      <label className="block space-y-1">
                        <span className="text-sm font-medium text-ink">{t('sorting.assignMaker')}</span>
                        <select
                          className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
                          onChange={(event) => setMakerId(event.target.value)}
                          required
                          value={makerId}
                        >
                          {queueQuery.data.makers.map((maker) => (
                            <option key={maker.id} value={maker.id}>{maker.name}</option>
                          ))}
                        </select>
                      </label>
                      <Button disabled={assignBundle.isPending} onClick={handleAssignBundle}>
                        {t(assignBundle.isPending ? 'sorting.assigningBundle' : 'sorting.assignBundle')}
                      </Button>
                    </>
                  )}
                </div>
              )}

              {donation.bundle && donation.bundle.status !== BUNDLE_STATUS.CREATED && (
                <p className="text-sm text-ink-muted">
                  {t('sorting.bundleAssigned', {
                    code: donation.bundle.code,
                    maker: donation.bundle.makerName ?? t('sorting.makerUnavailable'),
                  })}
                </p>
              )}
              {actionError && (
                <p className="text-sm text-danger" role="alert">{t('sorting.actionError')}</p>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
