import { Link, useLocation, useParams } from 'react-router-dom';
import DonationTimeline from '../../components/donations/DonationTimeline.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useDonation } from '../../hooks/useDonations.js';

export default function DonationDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const donationQuery = useDonation(id);
  if (donationQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (donationQuery.isError) return <StorefrontError onRetry={donationQuery.refetch} />;
  if (!donationQuery.data) return <EmptyState message={t('donation.notFound')} />;

  const donation = donationQuery.data;
  const isAccountRoute = location.pathname.startsWith('/account/');
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="break-words font-display text-2xl font-semibold text-ink">
          {t('donation.trackingNumber', { id: donation.id })}
        </h2>
        <Link
          className="inline-flex min-h-11 items-center font-medium text-primary-700 underline"
          to={isAccountRoute ? '/account/donations' : '/donate'}
        >
          {t(isAccountRoute ? 'donation.backToDonations' : 'donation.submitAnother')}
        </Link>
      </div>
      <Card className="space-y-3">
        <p className="text-ink">
          <span className="font-medium">{t('donation.statusLabel')} </span>
          {t(`donation.status.${donation.status}`)}
        </p>
        <p className="text-ink">
          <span className="font-medium">{t('donation.area')} </span>
          {donation.area}
        </p>
        <p className="text-ink">
          <span className="font-medium">{t('donation.pickupDate')} </span>
          {formatFullDate(donation.pickupDate)}
        </p>
        <p className="text-ink">
          <span className="font-medium">{t('donation.itemTypes')} </span>
          {donation.itemTypes
            .map((itemType) => t(`donation.itemType.${itemType}`))
            .join(t('ui.listSeparator'))}
        </p>
        <p className="text-ink">
          <span className="font-medium">{t('donation.estimatedBags')} </span>
          {t('donation.bagCount', { count: donation.estBags })}
        </p>
        {donation.weightKg !== null && (
          <p className="text-ink">
            <span className="font-medium">{t('donation.pickupWeight')} </span>
            {t('donation.weightValue', { value: donation.weightKg })}
          </p>
        )}
        {donation.rejectReason && (
          <p className="rounded-md bg-danger-bg p-3 text-sm text-danger">
            {t('donation.rejectReason', { reason: donation.rejectReason })}
          </p>
        )}
        {donation.pickupNotes && (
          <p className="text-sm text-ink-muted">
            {t('donation.pickupNotes', { notes: donation.pickupNotes })}
          </p>
        )}
      </Card>
      <Card title={t('donation.timelineTitle')}>
        <DonationTimeline events={donation.timeline} />
      </Card>
    </div>
  );
}
