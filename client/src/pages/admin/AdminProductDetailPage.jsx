import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PriceSplitPreview from '../../components/shared/PriceSplitPreview.jsx';
import SafeImage from '../../components/shared/SafeImage.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import FormField from '../../components/ui/FormField.jsx';
import {
  INTEGER_BDT_STEP,
  MIN_PIECE_PRICE_BDT,
  MIN_PRODUCT_STOCK,
} from '../../lib/constants.js';
import { formatBDT } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { usePieceForPublishing, usePublishPiece } from '../../hooks/useAdminProducts.js';

export default function AdminProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const pieceQuery = usePieceForPublishing(id);
  const publishPiece = usePublishPiece();
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [isPreorder, setIsPreorder] = useState(false);
  const [expectedDate, setExpectedDate] = useState('');
  const [actionError, setActionError] = useState(false);

  useEffect(() => {
    if (!pieceQuery.data) return;
    setPrice(String(pieceQuery.data.piece.proposedPrice));
    setCategoryId(pieceQuery.data.categories[0]?.id ?? '');
  }, [pieceQuery.data]);

  async function handleSubmit(event) {
    event.preventDefault();
    setActionError(false);
    try {
      await publishPiece.mutateAsync({
        pieceId: id,
        details: { price, stock, categoryId, isPreorder, expectedDate },
      });
      navigate('/admin/products');
    } catch {
      setActionError(true);
    }
  }

  if (pieceQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (pieceQuery.isError) return <StorefrontError onRetry={pieceQuery.refetch} />;
  if (!pieceQuery.data) return <EmptyState message={t('adminProducts.notFound')} />;

  const { piece, categories, settings } = pieceQuery.data;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="break-words font-display text-3xl font-semibold text-ink">
          {t('adminProducts.title')}
        </h1>
        <Link className="inline-flex min-h-11 items-center text-primary-700 underline" to="/admin/products">
          {t('adminProducts.back')}
        </Link>
      </div>
      <Card className="space-y-4">
        <SafeImage
          alt={piece.title}
          className="aspect-[4/3] max-h-96 w-full rounded-lg object-contain"
          src={piece.photos?.[0]}
        />
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">{piece.title}</h2>
          <p className="mt-1 text-sm text-ink-muted">{piece.makerName}</p>
          <p className="mt-3 whitespace-pre-wrap text-ink">{piece.story}</p>
          <p className="mt-2 text-sm text-ink-muted">
            {t('piece.proposedPrice')}: {formatBDT(piece.proposedPrice)}
          </p>
        </div>
      </Card>

      <form className="space-y-5" onSubmit={handleSubmit}>
        <Card className="space-y-4" title={t('adminProducts.publish')}>
          <FormField
            id="product-price"
            label={t('adminProducts.price')}
            min={MIN_PIECE_PRICE_BDT}
            onChange={(event) => setPrice(event.target.value)}
            required
            step={INTEGER_BDT_STEP}
            type="number"
            value={price}
          />
          <label className="block space-y-1">
            <span className="text-sm font-medium text-ink">{t('adminProducts.category')}</span>
            <select
              className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
              onChange={(event) => setCategoryId(event.target.value)}
              required
              value={categoryId}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>
          <FormField
            id="product-stock"
            label={t('adminProducts.stock')}
            min={MIN_PRODUCT_STOCK}
            onChange={(event) => setStock(event.target.value)}
            required
            step={INTEGER_BDT_STEP}
            type="number"
            value={stock}
          />
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium text-ink">
            <input
              checked={isPreorder}
              className="h-4 w-4 accent-primary-600"
              onChange={(event) => setIsPreorder(event.target.checked)}
              type="checkbox"
            />
            {t('adminProducts.preorder')}
          </label>
          {isPreorder && (
            <FormField
              id="product-expected-date"
              label={t('adminProducts.expectedDate')}
              onChange={(event) => setExpectedDate(event.target.value)}
              required
              type="date"
              value={expectedDate}
            />
          )}
        </Card>
        <PriceSplitPreview
          price={price}
          settings={settings}
          warningTextKey="adminProducts.negativeContribution"
        />
        {actionError && (
          <p className="rounded-md bg-danger-bg p-3 text-sm text-danger" role="alert">
            {t('adminProducts.publishError')}
          </p>
        )}
        <Button className="w-full sm:w-auto" disabled={publishPiece.isPending} type="submit">
          {t(publishPiece.isPending ? 'adminProducts.publishing' : 'adminProducts.publishNow')}
        </Button>
      </form>
    </div>
  );
}
