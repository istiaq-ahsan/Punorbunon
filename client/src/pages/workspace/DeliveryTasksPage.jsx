import { Link } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatusChip from '../../components/ui/StatusChip.jsx';
import { formatBDT, formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { usePickupTasks } from '../../hooks/usePickupTasks.js';
import { useDeliveryOrderTasks } from '../../hooks/useDeliveryOrderTasks.js';

export default function DeliveryTasksPage() {
  const tasksQuery = usePickupTasks();
  const orderTasksQuery = useDeliveryOrderTasks();
  if (tasksQuery.isPending || orderTasksQuery.isPending) {
    return <LoadingSkeleton className="min-h-72" />;
  }
  if (tasksQuery.isError) return <StorefrontError onRetry={tasksQuery.refetch} />;
  if (orderTasksQuery.isError) return <StorefrontError onRetry={orderTasksQuery.refetch} />;
  const hasPickupTasks = tasksQuery.data.some((group) => group.tasks.length > 0);
  const hasOrderTasks = orderTasksQuery.data.some((group) => group.tasks.length > 0);

  return (
    <div className="space-y-5">
      <h1 className="font-display text-3xl font-semibold text-ink">
        {t('route.deliveryDashboard')}
      </h1>
      {!hasPickupTasks && !hasOrderTasks ? (
        <EmptyState message={t('delivery.noTasks')} />
      ) : (
        <>
          {hasPickupTasks && (
            <section className="space-y-3">
              <h2 className="font-display text-2xl font-semibold text-ink">
                {t('delivery.pickupsTitle')}
              </h2>
              {tasksQuery.data.map((group) => (
                <section
                  aria-labelledby={`pickup-area-${group.area}`}
                  className="space-y-3"
                  key={group.area}
                >
                  <h3 className="font-display text-xl font-semibold text-ink" id={`pickup-area-${group.area}`}>
                    {group.area}
                  </h3>
                  <ul className="grid gap-4 lg:grid-cols-2">
                    {group.tasks.map((task) => (
                      <li key={task.id}>
                        <Card className="h-full space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-semibold text-ink">{task.donation.name}</p>
                              <p className="break-words text-sm text-ink-muted">{task.donation.address}</p>
                            </div>
                            <span className="rounded-full bg-primary-50 px-3 py-1 text-sm text-primary-800">
                              {t('delivery.pickupTask')}
                            </span>
                          </div>
                          <a
                            className="inline-flex min-h-11 items-center text-primary-700 underline"
                            href={`tel:${task.donation.phone}`}
                          >
                            {task.donation.phone}
                          </a>
                          <p className="text-sm text-ink-muted">
                            {t('delivery.pickupDateValue', {
                              date: formatFullDate(task.donation.pickupDate),
                            })}
                          </p>
                          <Link
                            className="inline-flex min-h-11 items-center font-medium text-primary-700 underline"
                            to={`/delivery/pickups/${task.id}`}
                          >
                            {t('delivery.openPickup')}
                          </Link>
                        </Card>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </section>
          )}

          {hasOrderTasks && (
            <section className="space-y-3">
              <h2 className="font-display text-2xl font-semibold text-ink">
                {t('delivery.orderTasksTitle')}
              </h2>
              {orderTasksQuery.data.map((group) => (
                <section
                  aria-labelledby={`order-area-${group.area}`}
                  className="space-y-3"
                  key={group.area}
                >
                  <h3 className="font-display text-xl font-semibold text-ink" id={`order-area-${group.area}`}>
                    {group.area}
                  </h3>
                  <ul className="grid gap-4 lg:grid-cols-2">
                    {group.tasks.map((task) => (
                      <li key={task.id}>
                        <Card className="h-full space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="break-words font-semibold text-ink">
                                {t('orders.orderNumber', { id: task.order.id })}
                              </p>
                              <p className="text-sm text-ink-muted">
                                {task.order.customer?.name ?? ''}
                              </p>
                              <p className="break-words text-sm text-ink-muted">
                                {t('orders.address', task.order.addressSnapshot)}
                              </p>
                            </div>
                            <StatusChip
                              label={t(`order.status.${task.order.status}`)}
                              status={task.order.status}
                            />
                          </div>
                          <p className="font-medium text-ink">{formatBDT(task.order.total)}</p>
                          <Link
                            className="inline-flex min-h-11 items-center font-medium text-primary-700 underline"
                            to={`/delivery/orders/${task.id}`}
                          >
                            {t('delivery.openOrder')}
                          </Link>
                        </Card>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
