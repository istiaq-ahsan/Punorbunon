import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import ProductCard from '../../components/shared/ProductCard.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatNumber } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { useProductFilterOptions, useProducts } from '../../hooks/useStorefront.js';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [category, setCategory] = useState(searchParams.get('category') ?? '');
  const [maker, setMaker] = useState('');
  const [query, setQuery] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('newest');
  const filters = useMemo(
    () => ({ category, maker, query, minPrice, maxPrice, sort }),
    [category, maker, query, minPrice, maxPrice, sort],
  );
  const optionsQuery = useProductFilterOptions();
  const productsQuery = useProducts(filters);

  function clearFilters() {
    setCategory('');
    setMaker('');
    setQuery('');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
    setSearchParams({});
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold text-ink">{t('shop.title')}</h1>
        <p className="text-ink-muted">{t('shop.description')}</p>
      </header>

      <section aria-label={t('shop.filters')} className="grid gap-4 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1 text-sm font-medium text-ink" htmlFor="shop-search">
          <span>{t('shop.search')}</span>
          <input
            autoComplete="off"
            className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-base font-normal"
            id="shop-search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('shop.searchPlaceholder')}
            type="search"
            value={query}
          />
        </label>

        <label className="space-y-1 text-sm font-medium text-ink" htmlFor="shop-category">
          <span>{t('shop.category')}</span>
          <select
            className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-base font-normal"
            id="shop-category"
            onChange={(event) => setCategory(event.target.value)}
            value={category}
          >
            <option value="">{t('shop.allCategories')}</option>
            {optionsQuery.data?.categories.map((entry) => (
              <option key={entry.id} value={entry.slug}>{t(`category.${entry.slug}`)}</option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm font-medium text-ink" htmlFor="shop-maker">
          <span>{t('shop.maker')}</span>
          <select
            className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-base font-normal"
            id="shop-maker"
            onChange={(event) => setMaker(event.target.value)}
            value={maker}
          >
            <option value="">{t('shop.allMakers')}</option>
            {optionsQuery.data?.makers.map((entry) => (
              <option key={entry.id} value={entry.id}>{entry.name}</option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm font-medium text-ink" htmlFor="shop-min-price">
          <span>{t('shop.minimumPrice')}</span>
          <input
            className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-base font-normal"
            id="shop-min-price"
            onChange={(event) => setMinPrice(event.target.value)}
            type="number"
            value={minPrice}
          />
        </label>

        <label className="space-y-1 text-sm font-medium text-ink" htmlFor="shop-max-price">
          <span>{t('shop.maximumPrice')}</span>
          <input
            className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-base font-normal"
            id="shop-max-price"
            onChange={(event) => setMaxPrice(event.target.value)}
            type="number"
            value={maxPrice}
          />
        </label>

        <label className="space-y-1 text-sm font-medium text-ink" htmlFor="shop-sort">
          <span>{t('shop.sort')}</span>
          <select
            className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-base font-normal"
            id="shop-sort"
            onChange={(event) => setSort(event.target.value)}
            value={sort}
          >
            {optionsQuery.data?.sortOptions.map((option) => (
              <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
            ))}
          </select>
        </label>
      </section>

      {optionsQuery.isError && <StorefrontError onRetry={optionsQuery.refetch} />}

      <section aria-live="polite" aria-label={t('shop.results')}>
        {productsQuery.isSuccess && (
          <p className="mb-4 text-sm text-ink-muted">
            {t('shop.resultCount', { count: formatNumber(productsQuery.data.length, 0) })}
          </p>
        )}
        {productsQuery.isPending && <LoadingSkeleton />}
        {productsQuery.isError && <StorefrontError onRetry={productsQuery.refetch} />}
        {productsQuery.isSuccess && productsQuery.data.length === 0 && (
          <EmptyState
            actionLabel={t('shop.clearFilters')}
            message={t('shop.empty')}
            onAction={clearFilters}
          />
        )}
        {productsQuery.isSuccess && productsQuery.data.length > 0 && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {productsQuery.data.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
