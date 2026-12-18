import { Link } from 'react-router-dom';
import { formatBDT } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import Card from '../ui/Card.jsx';
import SafeImage from './SafeImage.jsx';

export default function ProductCard({ product, showMaker = true }) {
  const image = product.images?.[0];
  const productTitle = product.slug
    ? (
      <Link
        className="font-display text-lg font-semibold text-ink hover:text-primary-700"
        to={`/shop/${product.slug}`}
      >
        {product.name}
      </Link>
    )
    : <h3 className="font-display text-lg font-semibold text-ink">{product.name}</h3>;

  return (
    <Card className="h-full overflow-hidden p-0">
      {product.slug ? (
        <Link aria-label={product.name} className="block" to={`/shop/${product.slug}`}>
          <div className="aspect-square overflow-hidden bg-surface-muted">
            <SafeImage alt={product.name} className="h-full w-full object-cover" src={image} />
          </div>
        </Link>
      ) : (
        <div className="aspect-square overflow-hidden bg-surface-muted">
          <SafeImage alt={product.name} className="h-full w-full object-cover" src={image} />
        </div>
      )}
      <div className="space-y-2 p-4">
        {product.category && (
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            {t(`category.${product.category.slug}`)}
          </p>
        )}
        {productTitle}
        <p className="font-semibold text-primary-800">{formatBDT(product.price)}</p>
        {showMaker && product.maker && (
          <p className="text-sm text-ink-muted">
            {t('product.madeBy')}{' '}
            <Link
              className="font-medium text-primary-700 underline"
              to={`/makers/${product.maker.id}`}
            >
              {product.maker.name}
            </Link>
          </p>
        )}
        {product.isPreorder && (
          <p className="text-xs font-medium text-accent-700">{t('product.preorder')}</p>
        )}
        {!product.isPreorder && product.stock === 0 && (
          <p className="text-xs font-medium text-ink-muted">{t('product.outOfStock')}</p>
        )}
      </div>
    </Card>
  );
}
