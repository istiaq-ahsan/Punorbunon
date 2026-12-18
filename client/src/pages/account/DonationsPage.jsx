import { Link, useNavigate } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useMyDonations } from '../../hooks/useDonations.js';

export default function DonationsPage() {
  const navigate = useNavigate();
  const donationsQuery = useMyDonations();
  if (donationsQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (donationsQuery.isError) return <StorefrontError onRetry={donationsQuery.refetch} />;

  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl font-semibold text-ink">{t('donation.myDonations')}</h2>
      {donationsQuery.data.length === 0 ? (
        <EmptyState
          actionLabel={t('donation.startDonation')}
          message={t('donation.empty')}
          onAction={() => navigate('/donate')}
        />
      ) : (
        <ul className="space-y-4">
          {donationsQuery.data.map((donation) => (
            <li key={donation.id}>
              <Card className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-ink">
                      {t('donation.trackingNumber', { id: donation.id })}
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">
                      {t('donation.areaPickup', {
                        area: donation.area,
                        date: formatFullDate(donation.pickupDate),
                      })}
                    </p>
                  </div>
                  <span className="rounded-full bg-primary-50 px-3 py-1 text-sm font-medium text-primary-800">
                    {t(`donation.status.${donation.status}`)}
                  </span>
                </div>
                <Link
                  className="inline-flex min-h-11 items-center font-medium text-primary-700 underline"
                  to={`/account/donations/${donation.id}`}
                >
                  {t('donation.viewDetails')}
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
