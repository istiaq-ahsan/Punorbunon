import { Link, useParams } from 'react-router-dom';
import OrderTimeline from '../../components/orders/OrderTimeline.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatBDT, formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useOrder } from '../../hooks/useOrders.js';

export default function OrderDetailPage() {
  const { id } = useParams();
  const orderQuery = useOrder(id);
  if (orderQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (orderQuery.isError) return <StorefrontError onRetry={orderQuery.refetch} />;
  if (!orderQuery.data) return <EmptyState message={t('orders.notFound')} />;

  const order = orderQuery.data;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="break-words font-display text-2xl font-semibold text-ink">
          {t('orders.orderNumber', { id: order.id })}
        </h2>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-surface px-4 font-medium text-ink hover:bg-surface-muted"
          to="/account/orders"
        >
          {t('orders.backToOrders')}
        </Link>
      </div>
      <Card className="space-y-3">
        <p className="text-ink">
          <span className="font-medium">{t('orders.placedOn')} </span>
          {formatFullDate(order.createdAt)}
        </p>
        <p className="text-ink">
          <span className="font-medium">{t('orders.orderStatus')} </span>
          {t(`order.status.${order.status}`)}
        </p>
        <p className="text-ink">
          <span className="font-medium">{t('orders.paymentStatus')} </span>
          {t(`payment.status.${order.paymentStatus}`)}
        </p>
        <p className="text-ink">
          <span className="font-medium">{t('orders.paymentMethod')} </span>
          {t(`checkout.method.${order.paymentMethod}`)}
        </p>
        <div className="border-t border-line pt-3">
          <p className="font-medium text-ink">{t('orders.deliveryAddress')}</p>
          <p className="mt-1 break-words text-sm text-ink-muted">
            {t('orders.address', order.addressSnapshot)}
          </p>
        </div>
      </Card>
      <Card title={t('orders.itemsTitle')}>
        <ul className="divide-y divide-line">
          {order.items.map((item) => (
            <li className="flex flex-wrap justify-between gap-3 py-3 first:pt-0 last:pb-0" key={item.id}>
              <div className="min-w-0">
                <p className="break-words font-medium text-ink">{item.productName}</p>
                <p className="text-sm text-ink-muted">
                  {t('orders.itemQuantity', { count: item.qty })}
                </p>
              </div>
              <p className="font-medium text-ink">{formatBDT(item.lineTotal)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-2 border-t border-line pt-4">
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-ink-muted">{t('checkout.subtotal')}</span>
            <span className="text-ink">{formatBDT(order.subtotal)}</span>
          </div>
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-ink-muted">{t('checkout.deliveryFee')}</span>
            <span className="text-ink">{formatBDT(order.deliveryFee)}</span>
          </div>
          <div className="flex justify-between gap-3 border-t border-line pt-3 font-semibold">
            <span className="text-ink">{t('checkout.total')}</span>
            <span className="text-ink">{formatBDT(order.total)}</span>
          </div>
        </div>
      </Card>
      <Card title={t('order.timelineTitle')}>
        <OrderTimeline events={order.timeline} />
      </Card>
    </div>
  );
}
