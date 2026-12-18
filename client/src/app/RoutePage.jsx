import { t } from '../lib/i18n.js';

export default function RoutePage({ titleKey }) {
  return (
    <section className="space-y-3" aria-labelledby="page-title">
      <p className="text-sm font-medium text-primary-700">{t('app.name')}</p>
      <h1 id="page-title" className="font-display text-3xl font-semibold text-ink">
        {t(titleKey)}
      </h1>
      <p className="max-w-prose text-ink-muted">{t('route.placeholder')}</p>
    </section>
  );
}
