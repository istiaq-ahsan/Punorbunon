import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import SafeImage from '../../components/shared/SafeImage.jsx';
import { formatBDT } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import useCart from '../../hooks/useCart.js';

export default function CartPage() {
  const navigate = useNavigate();
  const {
    cart,
    isLoading,
    error,
    isUpdating,
    updateItem,
    removeItem,
  } = useCart();
  const [actionError, setActionError] = useState(false);

  async function runCartAction(action) {
    setActionError(false);
    try {
      await action();
    } catch {
      setActionError(true);
    }
  }

  if (isLoading) return <LoadingSkeleton className="min-h-72" />;

  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl font-semibold text-ink">{t('cart.title')}</h2>
      {error && (
        <p className="text-sm text-danger" role="alert">{t('cart.loadError')}</p>
      )}
      {actionError && (
        <p className="text-sm text-danger" role="alert">{t('cart.updateError')}</p>
      )}
      {cart.items.length === 0 ? (
        <EmptyState
          actionLabel={t('cart.continueShopping')}
          message={t('cart.empty')}
          onAction={() => navigate('/shop')}
        />
      ) : (
        <>
          <ul className="space-y-4">
            {cart.items.map((item) => (
              <li key={item.productId}>
                <Card className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="flex min-w-0 items-center gap-4">
                    <SafeImage
                      alt={item.product.name}
                      className="h-20 w-20 shrink-0 rounded-lg object-cover"
                      src={item.product?.images?.[0]}
                    />
                    <div className="min-w-0">
                      <Link
                        className="break-words font-semibold text-primary-700 underline"
                        to={`/shop/${item.product.slug}`}
                      >
                        {item.product.name}
                      </Link>
                      <p className="mt-1 text-sm text-ink-muted">
                        {formatBDT(item.product.price)}
                      </p>
                      <p className="mt-1 font-medium text-ink">
                        {formatBDT(item.lineTotal)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                    <label className="flex items-center gap-2 text-sm text-ink-muted">
                      {t('cart.quantity')}
                      <input
                        aria-label={t('cart.quantityFor', { name: item.product.name })}
                        className="min-h-11 w-20 rounded-md border border-line bg-surface px-3 text-ink"
                        disabled={isUpdating}
                        min="1"
                        onChange={(event) => {
                          const quantity = Number(event.target.value);
                          if (Number.isInteger(quantity) && quantity > 0) {
                            runCartAction(() => updateItem(item.productId, quantity));
                          }
                        }}
                        type="number"
                        value={item.quantity}
                      />
                    </label>
                    <Button
                      disabled={isUpdating}
                      onClick={() => runCartAction(() => removeItem(item.productId))}
                      variant="ghost"
                    >
                      {t('cart.remove')}
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="font-medium text-ink">{t('cart.subtotal')}</span>
              <span className="font-semibold text-ink">{formatBDT(cart.subtotal)}</span>
            </div>
            <p className="text-sm text-ink-muted">{t('cart.deliveryAtCheckout')}</p>
            <Button
              className="w-full sm:w-auto"
              disabled={isUpdating}
              onClick={() => navigate('/checkout')}
            >
              {t('cart.checkout')}
            </Button>
          </Card>
        </>
      )}
    </div>
  );
}
