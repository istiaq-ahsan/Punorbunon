import { Link, useNavigate } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatBDT, formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useOrders } from '../../hooks/useOrders.js';

export default function OrdersPage() {
  const navigate = useNavigate();
  const ordersQuery = useOrders();
  if (ordersQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (ordersQuery.isError) return <StorefrontError onRetry={ordersQuery.refetch} />;

  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl font-semibold text-ink">{t('orders.title')}</h2>
      {ordersQuery.data.length === 0 ? (
        <EmptyState
          actionLabel={t('cart.continueShopping')}
          message={t('orders.empty')}
          onAction={() => navigate('/shop')}
        />
      ) : (
        <ul className="space-y-4">
          {ordersQuery.data.map((order) => (
            <li key={order.id}>
              <Card className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="break-words font-semibold text-ink">
                      {t('orders.orderNumber', { id: order.id })}
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">
                      {formatFullDate(order.createdAt)}
                    </p>
                  </div>
                  <p className="rounded-full bg-primary-50 px-3 py-1 text-sm font-medium text-primary-800">
                    {t(`order.status.${order.status}`)}
                  </p>
                </div>
                <p className="text-sm text-ink-muted">
                  {t('orders.itemCount', { count: order.itemCount })}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <p className="font-semibold text-ink">{formatBDT(order.total)}</p>
                  <Link
                    className="inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-surface px-4 font-medium text-ink hover:bg-surface-muted"
                    to={`/account/orders/${order.id}`}
                  >
                    {t('orders.viewDetails')}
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
