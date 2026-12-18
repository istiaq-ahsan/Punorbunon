import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MockPaymentModal from '../../components/orders/MockPaymentModal.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import { PAYMENT_METHOD } from '../../lib/constants.js';
import { formatBDT } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import useCart from '../../hooks/useCart.js';
import {
  useCheckoutOptions,
  useCheckoutTotals,
  useCompleteMockPayment,
  usePlaceOrder,
} from '../../hooks/useOrders.js';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, isLoading: isCartLoading } = useCart();
  const optionsQuery = useCheckoutOptions();
  const placeOrder = usePlaceOrder();
  const completePayment = useCompleteMockPayment();
  const [address, setAddress] = useState({ line: '', area: '', city: '' });
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHOD.BKASH);
  const [pendingOrder, setPendingOrder] = useState(null);
  const [placeError, setPlaceError] = useState(false);
  const [paymentError, setPaymentError] = useState(false);
  const totalsQuery = useCheckoutTotals(cart.subtotal, optionsQuery.data?.deliveryFee);

  useEffect(() => {
    if (optionsQuery.data) {
      const { defaultAddress, areas, paymentMethods } = optionsQuery.data;
      setAddress((current) => ({
        line: current.line || defaultAddress?.line || '',
        area: current.area
          || (areas.includes(defaultAddress?.area) ? defaultAddress.area : areas[0]),
        city: current.city || defaultAddress?.city || '',
      }));
      setPaymentMethod((current) => (
        paymentMethods.some((method) => method.value === current)
          ? current
          : paymentMethods[0]?.value
      ));
    }
  }, [optionsQuery.data]);

  async function handleSubmit(event) {
    event.preventDefault();
    setPlaceError(false);
    try {
      const order = await placeOrder.mutateAsync({
        addressSnapshot: address,
        paymentMethod,
      });
      if (paymentMethod === PAYMENT_METHOD.COD) {
        navigate(`/account/orders/${order.id}`);
        return;
      }
      setPendingOrder(order);
    } catch {
      setPlaceError(true);
    }
  }

  async function handleMockPayment(outcome) {
    if (!pendingOrder) return;
    setPaymentError(false);
    try {
      const order = await completePayment.mutateAsync({ orderId: pendingOrder.id, outcome });
      navigate(`/account/orders/${order.id}`);
    } catch {
      setPaymentError(true);
    }
  }

  function closePaymentModal() {
    if (pendingOrder) navigate(`/account/orders/${pendingOrder.id}`);
  }

  if (isCartLoading || optionsQuery.isPending) {
    return <LoadingSkeleton className="min-h-72" />;
  }
  if (optionsQuery.isError) {
    return <p className="text-sm text-danger" role="alert">{t('checkout.loadError')}</p>;
  }
  if (cart.items.length === 0 && !pendingOrder) {
    return (
      <Card className="space-y-4">
        <p className="text-ink-muted">{t('checkout.cartEmpty')}</p>
        <Link className="font-medium text-primary-700 underline" to="/shop">
          {t('cart.continueShopping')}
        </Link>
      </Card>
    );
  }

  return (
    <>
      {!pendingOrder && <div className="space-y-5">
        <h2 className="font-display text-2xl font-semibold text-ink">{t('checkout.title')}</h2>
        <form className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]" onSubmit={handleSubmit}>
          <div className="space-y-5">
            <Card title={t('checkout.addressTitle')}>
              <div className="space-y-4">
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-ink">{t('checkout.addressLine')}</span>
                  <textarea
                    autoComplete="street-address"
                    className="min-h-24 w-full rounded-md border border-line bg-surface px-3 py-2 text-ink"
                    onChange={(event) => setAddress({ ...address, line: event.target.value })}
                    required
                    value={address.line}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-ink">{t('checkout.area')}</span>
                  <select
                    className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
                    onChange={(event) => setAddress({ ...address, area: event.target.value })}
                    required
                    value={address.area}
                  >
                    {optionsQuery.data.areas.map((area) => (
                      <option key={area} value={area}>{area}</option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-ink">{t('checkout.city')}</span>
                  <input
                    autoComplete="address-level2"
                    className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
                    onChange={(event) => setAddress({ ...address, city: event.target.value })}
                    required
                    value={address.city}
                  />
                </label>
              </div>
            </Card>
            <Card title={t('checkout.paymentMethod')}>
              <div className="space-y-3">
                {optionsQuery.data.paymentMethods.map((method) => (
                  <label className="flex min-h-11 items-center gap-3" key={method.value}>
                    <input
                      checked={paymentMethod === method.value}
                      name="payment-method"
                      onChange={() => setPaymentMethod(method.value)}
                      type="radio"
                      value={method.value}
                    />
                    <span className="text-ink">{t(method.labelKey)}</span>
                  </label>
                ))}
              </div>
            </Card>
          </div>
          <Card className="h-fit space-y-4">
            <h3 className="font-semibold text-ink">{t('checkout.summary')}</h3>
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-ink-muted">{t('checkout.subtotal')}</span>
              <span className="text-ink">{formatBDT(cart.subtotal)}</span>
            </div>
            {totalsQuery.isError && (
              <p className="text-sm text-danger" role="alert">{t('checkout.totalsError')}</p>
            )}
            {totalsQuery.data && (
              <>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-ink-muted">{t('checkout.deliveryFee')}</span>
                  <span className="text-ink">{formatBDT(totalsQuery.data.deliveryFee)}</span>
                </div>
                <div className="flex justify-between gap-3 border-t border-line pt-3 font-semibold">
                  <span className="text-ink">{t('checkout.total')}</span>
                  <span className="text-ink">{formatBDT(totalsQuery.data.total)}</span>
                </div>
              </>
            )}
            {placeError && (
              <p className="text-sm text-danger" role="alert">{t('checkout.placeError')}</p>
            )}
            <Button
              className="w-full"
              disabled={placeOrder.isPending || !totalsQuery.data || cart.items.length === 0}
              type="submit"
            >
              {t(placeOrder.isPending ? 'checkout.placingOrder' : 'checkout.placeOrder')}
            </Button>
          </Card>
        </form>
      </div>}
      <MockPaymentModal
        error={paymentError}
        isPending={completePayment.isPending}
        onClose={closePaymentModal}
        onSimulate={handleMockPayment}
        open={Boolean(pendingOrder)}
        order={pendingOrder}
        paymentMethod={paymentMethod}
      />
    </>
  );
}
