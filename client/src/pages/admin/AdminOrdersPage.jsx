import { Link } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatusChip from '../../components/ui/StatusChip.jsx';
import { formatBDT, formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useAdminOrders } from '../../hooks/useOrders.js';

export default function AdminOrdersPage() {
  const ordersQuery = useAdminOrders();
  if (ordersQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (ordersQuery.isError) return <StorefrontError onRetry={ordersQuery.refetch} />;

  return (
    <div className="space-y-5">
      <h1 className="font-display text-3xl font-semibold text-ink">
        {t('adminOrders.title')}
      </h1>
      {ordersQuery.data.length === 0 ? (
        <EmptyState message={t('adminOrders.empty')} />
      ) : (
        <ul className="space-y-4">
          {ordersQuery.data.map((order) => (
            <li key={order.id}>
              <Card className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-ink">
                      {t('orders.orderNumber', { id: order.id })}
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">
                      {t('adminOrders.customer')}: {order.customer?.name ?? ''}
                    </p>
                    <p className="text-sm text-ink-muted">{formatFullDate(order.createdAt)}</p>
                  </div>
                  <StatusChip
                    label={t(`order.status.${order.status}`)}
                    status={order.status}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <div>
                    <p className="font-semibold text-ink">{formatBDT(order.total)}</p>
                    <p className="text-sm text-ink-muted">
                      {t(`payment.status.${order.paymentStatus}`)}
                    </p>
                  </div>
                  <Link
                    className="inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-surface px-4 font-medium text-ink hover:bg-surface-muted"
                    to={`/admin/orders/${order.id}`}
                  >
                    {t('adminOrders.view')}
                  </Link>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
