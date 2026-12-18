import { Link } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import SafeImage from '../../components/shared/SafeImage.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatBDT } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useAdminProducts } from '../../hooks/useAdminProducts.js';

export default function AdminProductsPage() {
  const productsQuery = useAdminProducts();
  if (productsQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (productsQuery.isError) return <StorefrontError onRetry={productsQuery.refetch} />;

  const { approvedPieces, products } = productsQuery.data;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-ink">
        {t('adminProducts.title')}
      </h1>
      <Card title={t('adminProducts.publishQueueTitle')}>
        {approvedPieces.length === 0 ? (
          <EmptyState message={t('adminProducts.emptyQueue')} />
        ) : (
          <ul className="divide-y divide-line">
            {approvedPieces.map((piece) => (
              <li
                className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                key={piece.id}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <SafeImage
                    alt={piece.title}
                    className="h-16 w-16 rounded-md object-cover"
                    src={piece.photoUrl}
                  />
                  <div className="min-w-0">
                    <p className="break-words font-medium text-ink">{piece.title}</p>
                    <p className="text-sm text-ink-muted">{piece.makerName}</p>
                    <p className="text-sm text-ink-muted">
                      {formatBDT(piece.proposedPrice)}
                    </p>
                  </div>
                </div>
                <Link
                  className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary-600 px-4 font-medium text-white hover:bg-primary-700"
                  to={`/admin/products/${piece.id}`}
                >
                  {t('adminProducts.publish')}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={t('adminProducts.publishedTitle')}>
        {products.length === 0 ? (
          <EmptyState message={t('adminProducts.emptyPublished')} />
        ) : (
          <ul className="divide-y divide-line">
            {products.map((product) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
                key={product.id}
              >
                <div className="min-w-0">
                  <p className="break-words font-medium text-ink">{product.name}</p>
                  <p className="text-sm text-ink-muted">
                    {t('adminProducts.productSummary', {
                      category: product.categoryName ?? '',
                      maker: product.makerName ?? '',
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-ink">{formatBDT(product.price)}</p>
                  <p className="text-sm text-ink-muted">
                    {product.isPreorder
                      ? t('adminProducts.preorderValue')
                      : t('adminProducts.stockValue', { count: product.stock })}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
