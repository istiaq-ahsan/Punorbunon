import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DonationTimeline from '../../components/donations/DonationTimeline.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { DONATION_STATUS } from '../../lib/constants.js';
import { formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import {
  useAdminDonation,
  useDeliveryAgents,
  useRejectDonation,
  useScheduleDonation,
} from '../../hooks/useDonations.js';

export default function AdminDonationDetailPage() {
  const { id } = useParams();
  const donationQuery = useAdminDonation(id);
  const agentsQuery = useDeliveryAgents();
  const scheduleDonation = useScheduleDonation();
  const rejectDonation = useRejectDonation();
  const [agentId, setAgentId] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [actionError, setActionError] = useState(false);

  useEffect(() => {
    if (agentsQuery.data && !agentsQuery.data.some((agent) => agent.id === agentId)) {
      setAgentId(agentsQuery.data[0]?.id ?? '');
    }
  }, [agentsQuery.data, agentId]);

  async function handleSchedule(event) {
    event.preventDefault();
    setActionError(false);
    try {
      await scheduleDonation.mutateAsync({ id, agentId });
    } catch {
      setActionError(true);
    }
  }

  async function handleReject() {
    setActionError(false);
    try {
      await rejectDonation.mutateAsync({ id, reason: rejectReason });
      setRejectModalOpen(false);
      setRejectReason('');
    } catch {
      setActionError(true);
    }
  }

  if (donationQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (donationQuery.isError) return <StorefrontError onRetry={donationQuery.refetch} />;
  if (!donationQuery.data) return <EmptyState message={t('donation.notFound')} />;

  const donation = donationQuery.data;
  const agent = agentsQuery.data?.find((entry) => entry.id === donation.agentId);
  const canSchedule = donation.status === DONATION_STATUS.SUBMITTED;
  const canReject = [
    DONATION_STATUS.SUBMITTED,
    DONATION_STATUS.SCHEDULED,
  ].includes(donation.status);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="break-words font-display text-3xl font-semibold text-ink">
          {t('donation.trackingNumber', { id: donation.id })}
        </h1>
        <Link
          className="inline-flex min-h-11 items-center font-medium text-primary-700 underline"
          to="/admin/donations"
        >
          {t('admin.backToDonations')}
        </Link>
      </div>
      <Card className="space-y-3">
        <p className="text-ink">
          <span className="font-medium">{t('donation.statusLabel')} </span>
          {t(`donation.status.${donation.status}`)}
        </p>
        <p className="text-ink">
          <span className="font-medium">{t('donation.name')} </span>
          {donation.name}
        </p>
        <a className="inline-flex min-h-11 items-center text-primary-700 underline" href={`tel:${donation.phone}`}>
          {donation.phone}
        </a>
        <p className="break-words text-ink">{donation.address}</p>
        <p className="text-ink">
          {t('admin.donationAreaDate', {
            area: donation.area,
            date: formatFullDate(donation.pickupDate),
          })}
        </p>
        <p className="text-ink">
          {donation.itemTypes
            .map((itemType) => t(`donation.itemType.${itemType}`))
            .join(t('ui.listSeparator'))}
        </p>
        <p className="text-ink">{t('admin.estimatedBagsValue', { count: donation.estBags })}</p>
        {agent && <p className="text-ink">{t('admin.assignedAgent', { name: agent.name })}</p>}
      </Card>

      {canSchedule && (
        <Card title={t('admin.schedulePickupTitle')}>
          {agentsQuery.isPending ? (
            <p className="text-sm text-ink-muted">{t('storefront.loading')}</p>
          ) : agentsQuery.isError ? (
            <StorefrontError onRetry={agentsQuery.refetch} />
          ) : agentsQuery.data.length === 0 ? (
            <p className="text-sm text-ink-muted">{t('admin.noDeliveryAgents')}</p>
          ) : (
            <form className="space-y-4" onSubmit={handleSchedule}>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-ink">{t('admin.deliveryAgent')}</span>
                <select
                  className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
                  onChange={(event) => setAgentId(event.target.value)}
                  required
                  value={agentId}
                >
                  {agentsQuery.data.map((deliveryAgent) => (
                    <option key={deliveryAgent.id} value={deliveryAgent.id}>
                      {deliveryAgent.name}
                    </option>
                  ))}
                </select>
              </label>
              <Button disabled={scheduleDonation.isPending} type="submit">
                {t(scheduleDonation.isPending ? 'admin.schedulingPickup' : 'admin.schedulePickup')}
              </Button>
            </form>
          )}
        </Card>
      )}

      {canReject && (
        <Card title={t('admin.rejectDonationTitle')}>
          <div className="space-y-4">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-ink">{t('admin.rejectReason')}</span>
              <textarea
                className="min-h-24 w-full rounded-md border border-line bg-surface px-3 py-2 text-ink"
                onChange={(event) => setRejectReason(event.target.value)}
                required
                value={rejectReason}
              />
            </label>
            <Button
              disabled={!rejectReason.trim() || rejectDonation.isPending}
              onClick={() => setRejectModalOpen(true)}
              variant="danger"
            >
              {t('admin.reviewRejection')}
            </Button>
          </div>
        </Card>
      )}

      {actionError && (
        <p className="text-sm text-danger" role="alert">{t('admin.donationActionError')}</p>
      )}
      <Card title={t('donation.timelineTitle')}>
        <DonationTimeline events={donation.timeline} />
      </Card>

      <Modal
        footer={(
          <>
            <Button onClick={() => setRejectModalOpen(false)} variant="secondary">
              {t('ui.cancel')}
            </Button>
            <Button
              disabled={rejectDonation.isPending}
              onClick={handleReject}
              variant="danger"
            >
              {t(rejectDonation.isPending ? 'admin.rejectingDonation' : 'admin.confirmReject')}
            </Button>
          </>
        )}
        onClose={() => setRejectModalOpen(false)}
        open={rejectModalOpen}
        title={t('admin.confirmRejectTitle')}
      >
        <p className="text-ink-muted">{t('admin.confirmRejectMessage')}</p>
        <p className="mt-3 break-words font-medium text-ink">{rejectReason}</p>
        {actionError && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {t('admin.donationActionError')}
          </p>
        )}
      </Modal>
    </div>
  );
}
