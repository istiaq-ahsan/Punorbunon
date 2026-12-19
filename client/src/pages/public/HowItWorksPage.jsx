import { Link } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { t } from '../../lib/i18n.js';
import { usePublicInfo } from '../../hooks/usePublicInfo.js';

export default function HowItWorksPage() {
  const infoQuery = usePublicInfo();

  if (infoQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (infoQuery.isError) return <StorefrontError onRetry={infoQuery.refetch} />;

  const { howItWorksSteps, roles } = infoQuery.data;

  return (
    <div className="space-y-12">
      <header className="max-w-3xl space-y-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">
          {t('home.heroEyebrow')}
        </p>
        <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
          {t('howItWorks.title')}
        </h1>
        <p className="text-lg text-ink-muted">{t('howItWorks.description')}</p>
      </header>

      <section aria-labelledby="process-steps-title">
        <h2 className="mb-5 font-display text-2xl font-semibold text-ink" id="process-steps-title">
          {t('howItWorks.stepsTitle')}
        </h2>
        {howItWorksSteps.length === 0 ? (
          <EmptyState message={t('howItWorks.stepsEmpty')} />
        ) : (
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {howItWorksSteps.map((step) => (
              <li key={step.id}>
                <Card className="h-full space-y-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-2xl text-primary-700"
                  >
                    {step.icon}
                  </span>
                  <h3 className="font-display text-lg font-semibold text-ink">
                    {t(`home.steps.${step.id}.title`)}
                  </h3>
                  <p className="text-sm leading-6 text-ink-muted">
                    {t(`home.steps.${step.id}.description`)}
                  </p>
                  <p className="border-t border-line pt-3 text-sm text-primary-800">
                    <span className="font-semibold">{t('howItWorks.roleLabel')} </span>
                    {t(step.roleKey)}
                  </p>
                </Card>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="roles-title">
        <h2 className="mb-5 font-display text-2xl font-semibold text-ink" id="roles-title">
          {t('howItWorks.rolesTitle')}
        </h2>
        {roles.length === 0 ? (
          <EmptyState message={t('howItWorks.rolesEmpty')} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {roles.map((role) => (
              <Card className="space-y-3" key={role.id}>
                <span aria-hidden="true" className="text-2xl text-primary-700">{role.icon}</span>
                <h3 className="font-display font-semibold text-ink">{t(`role.${role.id}`)}</h3>
                <p className="text-sm leading-6 text-ink-muted">
                  {t(`howItWorks.role.${role.id}`)}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-wrap gap-3 rounded-xl bg-primary-50 p-5 sm:p-6">
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary-600 px-4 font-medium text-white hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          to="/donate"
        >
          {t('howItWorks.donateCta')}
        </Link>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-surface px-4 font-medium text-ink hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          to="/shop"
        >
          {t('home.shopCta')}
        </Link>
      </section>
    </div>
  );
}
