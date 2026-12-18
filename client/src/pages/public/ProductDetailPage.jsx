import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import SafeImage from '../../components/shared/SafeImage.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatBDT, formatFullDate, formatNumber } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useProduct } from '../../hooks/useStorefront.js';
import useCart from '../../hooks/useCart.js';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const productQuery = useProduct(slug);
  const { addItem, isUpdating } = useCart();
  const [cartStatus, setCartStatus] = useState(null);

  async function handleAddToCart(productId) {
    setCartStatus(null);
    try {
      await addItem(productId);
      setCartStatus('success');
    } catch {
      setCartStatus('error');
    }
  }

  if (productQuery.isPending) return <LoadingSkeleton className="min-h-96" />;
  if (productQuery.isError) return <StorefrontError onRetry={productQuery.refetch} />;
  if (!productQuery.data) {
    return <EmptyState message={t('product.notFound')} />;
  }

  const product = productQuery.data;
  const canOrder = product.isPreorder || product.stock > 0;

  return (
    <div className="space-y-12">
      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <section
          aria-label={t('product.gallery')}
          className={`grid gap-3 ${product.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}
        >
          {product.images.length > 0 ? product.images.map((image, index) => (
            <SafeImage
              alt={t('product.imageAlt', { name: product.name })}
              className="aspect-square w-full rounded-xl bg-surface-muted object-cover"
              decoding={index === 0 ? 'auto' : 'async'}
              key={`${image}-${index}`}
              loading={index === 0 ? 'eager' : 'lazy'}
              src={image}
            />
          )) : (
            <div className="col-span-full flex aspect-square items-center justify-center rounded-xl bg-surface-muted text-ink-muted">
              {t('product.imageUnavailable')}
            </div>
          )}
        </section>

        <section className="space-y-5">
          <header className="space-y-2">
            <p className="text-sm font-medium uppercase tracking-wide text-primary-700">
              {t(`category.${product.category.slug}`)}
            </p>
            <h1 className="font-display text-3xl font-semibold text-ink">{product.name}</h1>
            <p className="text-2xl font-semibold text-primary-800">{formatBDT(product.price)}</p>
          </header>
          <p className="text-ink-muted">{product.description}</p>

          <Card className="space-y-3">
            <div className="flex items-center gap-3">
              <SafeImage
                alt={t('maker.photoAlt', { name: product.maker.name })}
                className="h-14 w-14 rounded-full object-cover"
                src={product.maker.photoUrl}
              />
              <div>
                <p className="text-sm text-ink-muted">{t('product.madeBy')}</p>
                <Link
                  className="font-semibold text-primary-700 underline"
                  to={`/makers/${product.maker.id}`}
                >
                  {product.maker.name}
                </Link>
              </div>
            </div>
            <h2 className="font-semibold text-ink">{t('product.makerStory')}</h2>
            <p className="text-sm text-ink-muted">{product.maker.story}</p>
          </Card>

          <p className="rounded-lg bg-primary-50 p-4 text-sm text-primary-900">
            {t('product.fabricSource', {
              kg: formatNumber(product.fabricKg, 2),
              material: product.materials,
            })}
          </p>

          <div className="space-y-2">
            {product.isPreorder ? (
              <>
                <p className="font-medium text-accent-700">{t('product.preorder')}</p>
                {product.expectedDate && (
                  <p className="text-sm text-ink-muted">
                    {t('product.expectedDate', { date: formatFullDate(product.expectedDate) })}
                  </p>
                )}
              </>
            ) : product.stock > 0 ? (
              <p className="text-sm font-medium text-primary-700">
                {t('product.stock', { count: formatNumber(product.stock, 0) })}
              </p>
            ) : (
              <p className="text-sm font-medium text-ink-muted">{t('product.outOfStock')}</p>
            )}
          </div>

          <Button
            className="w-full sm:w-auto"
            disabled={!canOrder || isUpdating}
            onClick={() => handleAddToCart(product.id)}
          >
            {t(isUpdating ? 'product.addingToCart' : 'product.addToCart')}
          </Button>
          {cartStatus === 'success' && (
            <p className="text-sm text-primary-700" role="status">{t('product.cartAdded')}</p>
          )}
          {cartStatus === 'error' && (
            <p className="text-sm text-danger" role="alert">{t('product.cartError')}</p>
          )}
          {!canOrder && (
            <p className="text-sm text-ink-muted">{t('product.unavailable')}</p>
          )}
        </section>
      </div>

      <section aria-labelledby="product-reviews">
        <h2 className="mb-4 font-display text-2xl font-semibold text-ink" id="product-reviews">
          {t('product.reviews')}
        </h2>
        {product.reviews.length === 0 ? (
          <EmptyState message={t('product.noReviews')} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {product.reviews.map((review) => (
              <Card className="space-y-2" key={`${review.createdAt}-${review.text}`}>
                <p className="text-sm font-medium text-primary-700">
                  {t('product.reviewRating', { rating: formatNumber(review.rating, 0) })}
                </p>
                <p className="text-ink-muted">{review.text}</p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
