import { Link, useNavigate } from 'react-router-dom';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import ProductCard from '../../components/shared/ProductCard.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import { formatNumber } from '../../lib/format.js';
import { getCategoryIcon } from '../../lib/categoryIcons.js';
import { t } from '../../lib/i18n.js';
import { useHomeContent, useImpactCounters } from '../../hooks/useStorefront.js';

const heroImageUrl = `${import.meta.env.BASE_URL}demo/cover/Warm%20Sewing%20Studio%20Crafting%20Scene.png`;

export default function HomePage() {
  const navigate = useNavigate();
  const contentQuery = useHomeContent();
  const impactQuery = useImpactCounters();

  return (
    <div className="space-y-16">
      <section className="relative isolate left-1/2 -mt-8 grid min-h-[30rem] w-screen -translate-x-1/2 items-center overflow-hidden bg-primary-50 sm:min-h-[28rem] md:min-h-[24rem] lg:min-h-[22rem]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-[position:66%_center] md:bg-center"
          style={{ backgroundImage: `url("${heroImageUrl}")` }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#fff8ed]/95 via-[#fff8ed]/90 to-[#fff8ed]/25 md:from-[#fff8ed]/95 md:via-[#fff8ed]/70 md:to-transparent"
        />
        <div className="relative mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 sm:py-12 md:py-8 lg:px-8">
          <div className="max-w-xl space-y-5">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">
              {t('home.heroEyebrow')}
            </p>
            <h1 className="font-display text-4xl font-bold leading-tight text-primary-900 sm:text-5xl">
              {t('home.heroTitle')}
            </h1>
            <p className="max-w-prose text-lg text-ink-muted">{t('home.heroDescription')}</p>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => navigate('/shop')}>{t('home.shopCta')}</Button>
              <Button onClick={() => navigate('/donate')} variant="secondary">
                {t('home.donateCta')}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="home-categories">
        <h2 className="mb-5 font-display text-2xl font-semibold text-ink" id="home-categories">
          {t('home.categoriesTitle')}
        </h2>
        {contentQuery.isPending && <LoadingSkeleton className="min-h-40" />}
        {contentQuery.isError && <StorefrontError onRetry={contentQuery.refetch} />}
        {contentQuery.isSuccess && contentQuery.data.categories.length === 0 && (
          <EmptyState message={t('home.categoriesEmpty')} />
        )}
        {contentQuery.isSuccess && contentQuery.data.categories.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {contentQuery.data.categories.map((category) => (
              <Link
                className="flex min-h-32 flex-col items-center justify-center gap-3 rounded-xl border border-line bg-surface p-4 text-center shadow-sm transition hover:border-primary-300 hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600"
                key={category.id}
                to={`/shop?category=${category.slug}`}
              >
                <span aria-hidden="true" className="text-3xl text-primary-700">
                  {getCategoryIcon(category.icon)}
                </span>
                <span className="font-medium text-ink">{t(`category.${category.slug}`)}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="home-featured">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-ink" id="home-featured">
            {t('home.featuredTitle')}
          </h2>
          <Link className="font-medium text-primary-700 underline" to="/shop">
            {t('home.shopCta')}
          </Link>
        </div>
        {contentQuery.isPending && <LoadingSkeleton />}
        {contentQuery.isError && <StorefrontError onRetry={contentQuery.refetch} />}
        {contentQuery.isSuccess && contentQuery.data.featuredProducts.length === 0 && (
          <EmptyState message={t('home.featuredEmpty')} />
        )}
        {contentQuery.isSuccess && contentQuery.data.featuredProducts.length > 0 && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {contentQuery.data.featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="home-impact" className="rounded-2xl bg-surface-muted p-6 sm:p-8">
        <h2 className="mb-5 font-display text-2xl font-semibold text-ink" id="home-impact">
          {t('home.impactTitle')}
        </h2>
        {impactQuery.isPending && <LoadingSkeleton className="min-h-40" />}
        {impactQuery.isError && <StorefrontError onRetry={impactQuery.refetch} />}
        {impactQuery.isSuccess && (
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label={t('home.kgReused')}
              value={t('home.kgValue', { value: formatNumber(impactQuery.data.kgReused) })}
            />
            <StatCard
              label={t('home.makersTrained')}
              value={formatNumber(impactQuery.data.makersTrained, 0)}
            />
            <StatCard
              label={t('home.piecesSold')}
              value={formatNumber(impactQuery.data.piecesSold, 0)}
            />
          </div>
        )}
      </section>

      <section aria-labelledby="home-how">
        <div className="mb-6 max-w-2xl space-y-2">
          <h2 className="font-display text-2xl font-semibold text-ink" id="home-how">
            {t('home.howTitle')}
          </h2>
          <p className="text-ink-muted">{t('home.howDescription')}</p>
        </div>
        {contentQuery.isPending && <LoadingSkeleton />}
        {contentQuery.isError && <StorefrontError onRetry={contentQuery.refetch} />}
        {contentQuery.isSuccess && contentQuery.data.steps.length === 0 && (
          <EmptyState message={t('home.stepsEmpty')} />
        )}
        {contentQuery.isSuccess && contentQuery.data.steps.length > 0 && (
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {contentQuery.data.steps.map((step) => (
              <li className="rounded-xl border border-line bg-surface p-5" key={step.id}>
                <span
                  aria-hidden="true"
                  className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-2xl text-primary-700"
                >
                  {step.icon}
                </span>
                <h3 className="font-display text-lg font-semibold text-ink">
                  {t(`home.steps.${step.id}.title`)}
                </h3>
                <p className="mt-2 text-sm text-ink-muted">
                  {t(`home.steps.${step.id}.description`)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
