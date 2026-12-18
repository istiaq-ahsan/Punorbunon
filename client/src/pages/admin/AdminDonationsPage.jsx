import { Link } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useAdminDonations } from '../../hooks/useDonations.js';

export default function AdminDonationsPage() {
  const donationsQuery = useAdminDonations();
  if (donationsQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (donationsQuery.isError) return <StorefrontError onRetry={donationsQuery.refetch} />;

  return (
    <div className="space-y-5">
      <h1 className="font-display text-3xl font-semibold text-ink">
        {t('admin.donationsTitle')}
      </h1>
      {donationsQuery.data.length === 0 ? (
        <EmptyState message={t('admin.donationsEmpty')} />
      ) : (
        <ul className="space-y-4">
          {donationsQuery.data.map((donation) => (
            <li key={donation.id}>
              <Card className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-ink">{donation.name}</p>
                    <p className="break-words text-sm text-ink-muted">
                      {t('admin.donationAreaDate', {
                        area: donation.area,
                        date: formatFullDate(donation.pickupDate),
                      })}
                    </p>
                  </div>
                  <span className="rounded-full bg-primary-50 px-3 py-1 text-sm text-primary-800">
                    {t(`donation.status.${donation.status}`)}
                  </span>
                </div>
                <p className="text-sm text-ink-muted">
                  {t('admin.donationPhone', { phone: donation.phone })}
                </p>
                <Link
                  className="inline-flex min-h-11 items-center font-medium text-primary-700 underline"
                  to={`/admin/donations/${donation.id}`}
                >
                  {t('admin.manageDonation')}
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
