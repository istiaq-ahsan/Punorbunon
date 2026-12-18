import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import OrderTimeline from '../../components/orders/OrderTimeline.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import FormField from '../../components/ui/FormField.jsx';
import StatusChip from '../../components/ui/StatusChip.jsx';
import {
  INTEGER_BDT_STEP,
  MIN_COD_AMOUNT_BDT,
  ORDER_STATUS,
  PAYMENT_METHOD,
  TASK_STATUS,
} from '../../lib/constants.js';
import { formatBDT } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import {
  useDeliverOrder,
  useDeliveryOrderTask,
  useDispatchOrder,
  useFailOrderDelivery,
} from '../../hooks/useDeliveryOrderTasks.js';

export default function DeliveryOrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const taskQuery = useDeliveryOrderTask(id);
  const dispatchOrder = useDispatchOrder();
  const deliverOrder = useDeliverOrder();
  const failOrder = useFailOrderDelivery();
  const [codAmount, setCodAmount] = useState('');
  const [failureReason, setFailureReason] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const order = taskQuery.data?.order;
    if (order?.paymentMethod === PAYMENT_METHOD.COD) {
      setCodAmount(String(order.total));
    }
  }, [taskQuery.data]);

  async function handleDispatch() {
    setActionError('');
    try {
      await dispatchOrder.mutateAsync(id);
      navigate('/delivery');
    } catch {
      setActionError('delivery.dispatchError');
    }
  }

  async function handleDeliver(event) {
    event.preventDefault();
    setActionError('');
    try {
      await deliverOrder.mutateAsync({ taskId: id, details: { codAmount } });
      navigate('/delivery');
    } catch {
      setActionError('delivery.deliverError');
    }
  }

  async function handleFail() {
    setActionError('');
    try {
      await failOrder.mutateAsync({ taskId: id, reason: failureReason });
      navigate('/delivery');
    } catch {
      setActionError('delivery.failError');
    }
  }

  if (taskQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (taskQuery.isError) return <StorefrontError onRetry={taskQuery.refetch} />;
  if (!taskQuery.data) return <EmptyState message={t('delivery.orderTaskNotFound')} />;

  const task = taskQuery.data;
  const { order } = task;
  const isCod = order.paymentMethod === PAYMENT_METHOD.COD;
  const canDispatch = task.status === TASK_STATUS.ASSIGNED
    && order.status === ORDER_STATUS.PACKED;
  const canDeliver = task.status === TASK_STATUS.IN_PROGRESS
    && order.status === ORDER_STATUS.OUT_FOR_DELIVERY;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="break-words font-display text-3xl font-semibold text-ink">
        {t('delivery.orderDetailTitle')}
      </h1>
      <Card className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="break-words font-semibold text-ink">
            {t('orders.orderNumber', { id: order.id })}
          </h2>
          <StatusChip label={t(`order.status.${order.status}`)} status={order.status} />
        </div>
        <p className="text-ink">
          {t('delivery.customer', { name: order.customer?.name ?? '' })}
        </p>
        {order.customer?.phone && (
          <a className="inline-flex min-h-11 items-center text-primary-700 underline" href={`tel:${order.customer.phone}`}>
            {order.customer.phone}
          </a>
        )}
        <p className="break-words text-ink">
          {t('orders.address', order.addressSnapshot)}
        </p>
        <p className="text-ink">
          {t('delivery.payment', {
            method: t(`checkout.method.${order.paymentMethod}`),
            status: t(`payment.status.${order.paymentStatus}`),
          })}
        </p>
        <p className="font-semibold text-ink">
          {t('delivery.orderTotal', { amount: formatBDT(order.total) })}
        </p>
      </Card>

      <Card title={t('orders.itemsTitle')}>
        <ul className="divide-y divide-line">
          {order.items.map((item) => (
            <li className="flex flex-wrap justify-between gap-3 py-3 first:pt-0 last:pb-0" key={item.id}>
              <span className="text-ink">
                {item.productName} · {t('orders.itemQuantity', { count: item.qty })}
              </span>
              <span className="font-medium text-ink">{formatBDT(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
      </Card>

      {canDispatch && (
        <Card>
          <Button disabled={dispatchOrder.isPending} onClick={handleDispatch}>
            {t(dispatchOrder.isPending ? 'delivery.dispatching' : 'delivery.dispatch')}
          </Button>
        </Card>
      )}
      {task.status === TASK_STATUS.ASSIGNED && order.status === ORDER_STATUS.CONFIRMED && (
        <p className="rounded-md bg-info-bg p-3 text-sm text-info" role="status">
          {t('delivery.waitingToPack')}
        </p>
      )}
      {canDeliver && (
        <Card title={t('delivery.deliver')}>
          <form className="space-y-4" onSubmit={handleDeliver}>
            {isCod && (
              <FormField
                hint={t('delivery.codAmountHint')}
                id="delivery-cod-amount"
                label={t('delivery.codAmount')}
                min={MIN_COD_AMOUNT_BDT}
                onChange={(event) => setCodAmount(event.target.value)}
                required
                step={INTEGER_BDT_STEP}
                type="number"
                value={codAmount}
              />
            )}
            <Button disabled={deliverOrder.isPending} type="submit">
              {t(deliverOrder.isPending ? 'delivery.delivering' : 'delivery.deliver')}
            </Button>
          </form>
          <div className="mt-5 space-y-3 border-t border-line pt-5">
            <h2 className="font-semibold text-ink">{t('delivery.failTitle')}</h2>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-ink">{t('delivery.failureReason')}</span>
              <textarea
                className="min-h-24 w-full rounded-md border border-line bg-surface px-3 py-2 text-ink"
                onChange={(event) => setFailureReason(event.target.value)}
                required
                value={failureReason}
              />
            </label>
            <Button
              disabled={!failureReason.trim() || failOrder.isPending}
              onClick={handleFail}
              variant="danger"
            >
              {t(failOrder.isPending ? 'delivery.failing' : 'delivery.fail')}
            </Button>
          </div>
        </Card>
      )}
      {task.status === TASK_STATUS.DONE && (
        <Card>
          <p className="text-ink">{t('order.status.delivered')}</p>
          {isCod && task.codAmount !== null && (
            <p className="text-sm text-ink-muted">{formatBDT(task.codAmount)}</p>
          )}
        </Card>
      )}
      {task.status === TASK_STATUS.FAILED && (
        <Card>
          <p className="text-ink">{t('delivery.returnedToAdmin')}</p>
          {task.failureReason && (
            <p className="mt-2 text-sm text-danger">
              {t('delivery.failureSaved', { reason: task.failureReason })}
            </p>
          )}
        </Card>
      )}
      {actionError && (
        <p className="rounded-md bg-danger-bg p-3 text-sm text-danger" role="alert">
          {t(actionError)}
        </p>
      )}
      {order.timeline && (
        <Card title={t('order.timelineTitle')}>
          <OrderTimeline events={order.timeline} />
        </Card>
      )}
    </div>
  );
}
