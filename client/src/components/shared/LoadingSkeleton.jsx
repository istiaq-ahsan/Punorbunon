import { t } from '../../lib/i18n.js';

export default function LoadingSkeleton({ className = '' }) {
  return (
    <div
      aria-label={t('storefront.loading')}
      aria-busy="true"
      className={`animate-pulse rounded-lg border border-line bg-surface p-4 ${className}`}
      role="status"
    >
      <div className="aspect-square rounded-md bg-surface-muted" />
      <div className="mt-4 h-4 w-3/4 rounded bg-surface-muted" />
      <div className="mt-3 h-3 w-1/2 rounded bg-surface-muted" />
    </div>
  );
}
