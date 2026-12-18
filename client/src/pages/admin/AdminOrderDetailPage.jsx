import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import OrderTimeline from '../../components/orders/OrderTimeline.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Modal from '../../components/ui/Modal.jsx';
import StatusChip from '../../components/ui/StatusChip.jsx';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from '../../lib/constants.js';
import { formatBDT, formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import {
  useActiveDeliveryAgents,
  useAdminOrder,
  useCancelOrder,
  useConfirmOrder,
  usePackOrder,
  useRefundOrder,
  useReturnOrder,
} from '../../hooks/useOrders.js';

const confirmationCopy = {
  cancel: {
    titleKey: 'adminOrders.confirmCancelTitle',
    messageKey: 'adminOrders.confirmCancelMessage',
  },
  refund: {
    titleKey: 'adminOrders.confirmRefundTitle',
    messageKey: 'adminOrders.confirmRefundMessage',
  },
  return: {
    titleKey: 'adminOrders.confirmReturnTitle',
    messageKey: 'adminOrders.confirmReturnMessage',
  },
};

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const orderQuery = useAdminOrder(id);
  const agentsQuery = useActiveDeliveryAgents();
  const confirmOrder = useConfirmOrder();
  const packOrder = usePackOrder();
  const cancelOrder = useCancelOrder();
  const refundOrder = useRefundOrder();
  const returnOrder = useReturnOrder();
  const [agentId, setAgentId] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionError, setActionError] = useState(false);

  useEffect(() => {
    if (!agentsQuery.data) return;
    const currentAgentId = orderQuery.data?.agent?.id;
    const selectedAgent = agentsQuery.data.find((agent) => agent.id === agentId);
    if (selectedAgent) return;
    setAgentId(
      agentsQuery.data.find((agent) => agent.id === currentAgentId)?.id
      ?? agentsQuery.data[0]?.id
      ?? '',
    );
  }, [agentId, agentsQuery.data, orderQuery.data]);

  async function handleConfirmOrder(event) {
    event.preventDefault();
    setActionError(false);
    try {
      await confirmOrder.mutateAsync({ orderId: id, agentId });
    } catch {
      setActionError(true);
    }
  }

  async function handlePack() {
    setActionError(false);
    try {
      await packOrder.mutateAsync(id);
    } catch {
      setActionError(true);
    }
  }

  async function handleConfirmedAction() {
    setActionError(false);
    try {
      if (confirmAction === 'cancel') await cancelOrder.mutateAsync(id);
      if (confirmAction === 'refund') await refundOrder.mutateAsync(id);
      if (confirmAction === 'return') await returnOrder.mutateAsync(id);
      setConfirmAction(null);
    } catch {
      setActionError(true);
    }
  }

  if (orderQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (orderQuery.isError) return <StorefrontError onRetry={orderQuery.refetch} />;
  if (!orderQuery.data) return <EmptyState message={t('orders.notFound')} />;

  const order = orderQuery.data;
  const canConfirm = order.status === ORDER_STATUS.PLACED || order.status === ORDER_STATUS.FAILED;
  const paymentAllowsConfirm = order.paymentMethod === PAYMENT_METHOD.COD
    || order.paymentStatus === PAYMENT_STATUS.PAID;
  const isPendingOrConfirmed = order.status === ORDER_STATUS.PLACED
    || order.status === ORDER_STATUS.CONFIRMED;
  const canCancel = isPendingOrConfirmed && order.paymentStatus !== PAYMENT_STATUS.PAID;
  const canRefund = isPendingOrConfirmed && order.paymentStatus === PAYMENT_STATUS.PAID;
  const canReturn = order.status === ORDER_STATUS.DELIVERED
    && order.paymentStatus === PAYMENT_STATUS.PAID;
  const copy = confirmAction ? confirmationCopy[confirmAction] : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="break-words font-display text-3xl font-semibold text-ink">
          {t('orders.orderNumber', { id: order.id })}
        </h1>
        <Link className="inline-flex min-h-11 items-center text-primary-700 underline" to="/admin/orders">
          {t('adminOrders.back')}
        </Link>
      </div>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-ink">
            <span className="font-medium">{t('orders.orderStatus')} </span>
            <StatusChip label={t(`order.status.${order.status}`)} status={order.status} />
          </p>
          <p className="text-ink">
            <span className="font-medium">{t('orders.paymentStatus')} </span>
            {t(`payment.status.${order.paymentStatus}`)}
          </p>
        </div>
        <p className="text-ink">
          <span className="font-medium">{t('orders.placedOn')} </span>
          {formatFullDate(order.createdAt)}
        </p>
        <p className="text-ink">
          <span className="font-medium">{t('orders.paymentMethod')} </span>
          {t(`checkout.method.${order.paymentMethod}`)}
        </p>
        <div>
          <p className="font-medium text-ink">{t('adminOrders.customer')}</p>
          <p className="text-ink">{order.customer?.name ?? ''}</p>
          {order.customer?.phone && (
            <a className="inline-flex min-h-11 items-center text-primary-700 underline" href={`tel:${order.customer.phone}`}>
              {order.customer.phone}
            </a>
          )}
        </div>
        <div>
          <p className="font-medium text-ink">{t('orders.deliveryAddress')}</p>
          <p className="break-words text-sm text-ink-muted">
            {t('orders.address', order.addressSnapshot)}
          </p>
        </div>
        {order.agent && (
          <p className="text-ink">
            <span className="font-medium">{t('adminOrders.deliveryAgent')}: </span>
            {order.agent.name}
          </p>
        )}
        {order.deliveryTask?.failureReason && (
          <p className="rounded-md bg-danger-bg p-3 text-sm text-danger">
            {t('adminOrders.failureReason')}: {order.deliveryTask.failureReason}
          </p>
        )}
      </Card>

      <Card title={t('orders.itemsTitle')}>
        <ul className="divide-y divide-line">
          {order.items.map((item) => (
            <li className="flex flex-wrap justify-between gap-3 py-3 first:pt-0 last:pb-0" key={item.id}>
              <div>
                <p className="font-medium text-ink">{item.productName}</p>
                <p className="text-sm text-ink-muted">
                  {t('orders.itemQuantity', { count: item.qty })}
                </p>
              </div>
              <p className="font-medium text-ink">{formatBDT(item.lineTotal)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-line pt-4 text-right font-semibold text-ink">
          {formatBDT(order.total)}
        </div>
      </Card>

      {canConfirm && paymentAllowsConfirm && (
        <Card title={t('adminOrders.deliveryAgent')}>
          {agentsQuery.isPending ? (
            <p className="text-sm text-ink-muted">{t('storefront.loading')}</p>
          ) : agentsQuery.isError ? (
            <StorefrontError onRetry={agentsQuery.refetch} />
          ) : agentsQuery.data.length === 0 ? (
            <p className="text-sm text-ink-muted">{t('adminOrders.noAgents')}</p>
          ) : (
            <form className="space-y-4" onSubmit={handleConfirmOrder}>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-ink">{t('adminOrders.deliveryAgent')}</span>
                <select
                  className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
                  onChange={(event) => setAgentId(event.target.value)}
                  required
                  value={agentId}
                >
                  {agentsQuery.data.map((agent) => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
              </label>
              <Button disabled={confirmOrder.isPending || !agentId} type="submit">
                {t(confirmOrder.isPending ? 'adminOrders.confirming' : 'adminOrders.confirm')}
              </Button>
            </form>
          )}
        </Card>
      )}
      {canConfirm && !paymentAllowsConfirm && (
        <p className="rounded-md bg-warning-bg p-3 text-sm text-warning" role="status">
          {t('adminOrders.paymentNeeded')}
        </p>
      )}
      {order.status === ORDER_STATUS.CONFIRMED && (
        <Card>
          <Button disabled={packOrder.isPending} onClick={handlePack}>
            {t(packOrder.isPending ? 'adminOrders.packing' : 'adminOrders.pack')}
          </Button>
        </Card>
      )}
      {canCancel && (
        <Card>
          <Button onClick={() => setConfirmAction('cancel')} variant="danger">
            {t('adminOrders.cancel')}
          </Button>
        </Card>
      )}
      {canRefund && (
        <Card>
          <Button onClick={() => setConfirmAction('refund')} variant="danger">
            {t('adminOrders.refund')}
          </Button>
        </Card>
      )}
      {canReturn && (
        <Card>
          <Button onClick={() => setConfirmAction('return')} variant="danger">
            {t('adminOrders.return')}
          </Button>
        </Card>
      )}
      {actionError && (
        <p className="rounded-md bg-danger-bg p-3 text-sm text-danger" role="alert">
          {t('adminOrders.actionError')}
        </p>
      )}
      {order.timeline && (
        <Card title={t('order.timelineTitle')}>
          <OrderTimeline events={order.timeline} />
        </Card>
      )}

      <Modal
        footer={(
          <>
            <Button onClick={() => setConfirmAction(null)} variant="secondary">
              {t('ui.cancel')}
            </Button>
            <Button
              disabled={cancelOrder.isPending || refundOrder.isPending || returnOrder.isPending}
              onClick={handleConfirmedAction}
              variant="danger"
            >
              {t('adminOrders.confirmAction')}
            </Button>
          </>
        )}
        onClose={() => setConfirmAction(null)}
        open={Boolean(copy)}
        title={copy ? t(copy.titleKey) : ''}
      >
        {copy && <p className="text-ink-muted">{t(copy.messageKey)}</p>}
        {actionError && (
          <p className="mt-3 text-sm text-danger" role="alert">{t('adminOrders.actionError')}</p>
        )}
      </Modal>
    </div>
  );
}
