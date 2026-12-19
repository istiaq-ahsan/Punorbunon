import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import { formatBDT, formatNumber } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import { usePublicInfo, usePublicImpactReport } from '../../hooks/usePublicInfo.js';

const isDemoMode = (import.meta.env.VITE_DATA_MODE || 'demo') === 'demo';

function demoNote() {
  return isDemoMode ? t('impact.demoData') : null;
}

export default function ImpactPage() {
  const infoQuery = usePublicInfo();
  const impactQuery = usePublicImpactReport();

  return (
    <div className="space-y-12">
      <header className="max-w-3xl space-y-3">
        <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
          {t('impact.title')}
        </h1>
        <p className="text-lg text-ink-muted">{t('impact.description')}</p>
      </header>

      {impactQuery.isPending && <LoadingSkeleton className="min-h-56" />}
      {impactQuery.isError && <StorefrontError onRetry={impactQuery.refetch} />}
      {impactQuery.isSuccess && (
        <section aria-label={t('impact.metricsTitle')} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            label={t('impact.kgReceived')}
            note={demoNote()}
            value={t('impact.kgValue', { value: formatNumber(impactQuery.data.kgReceived) })}
          />
          <StatCard
            label={t('impact.kgReused')}
            note={demoNote()}
            value={t('impact.kgValue', { value: formatNumber(impactQuery.data.kgReused) })}
          />
          <StatCard
            label={t('impact.makersTrained')}
            note={demoNote()}
            value={formatNumber(impactQuery.data.makersTrained, 0)}
          />
          <StatCard
            label={t('impact.makersActive')}
            note={demoNote()}
            value={formatNumber(impactQuery.data.makersActive, 0)}
          />
          <StatCard
            label={t('impact.piecesSold')}
            note={demoNote()}
            value={formatNumber(impactQuery.data.piecesSold, 0)}
          />
          <StatCard
            label={t('impact.makerEarnings')}
            note={demoNote()}
            value={formatBDT(impactQuery.data.totalMakerEarnings)}
          />
        </section>
      )}

      <section aria-labelledby="impact-sales-title">
        <Card title={t('impact.salesTitle')}>
          {impactQuery.isPending && <LoadingSkeleton className="min-h-72" />}
          {impactQuery.isError && <StorefrontError onRetry={impactQuery.refetch} />}
          {impactQuery.isSuccess && impactQuery.data.salesByMonth.length === 0 && (
            <EmptyState message={t('impact.salesEmpty')} />
          )}
          {impactQuery.isSuccess && impactQuery.data.salesByMonth.length > 0 && (
            <>
              {isDemoMode && (
                <p className="mb-3 text-sm font-medium text-accent-700">{t('impact.demoData')}</p>
              )}
              <div aria-label={t('impact.salesChartLabel')} className="h-72 w-full">
                <ResponsiveContainer height="100%" width="100%">
                  <BarChart data={impactQuery.data.salesByMonth}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D5" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip
                      formatter={(value) => [
                        `${formatNumber(Number(value))}${isDemoMode ? ` · ${t('impact.demoData')}` : ''}`,
                        t('impact.piecesSold'),
                      ]}
                    />
                    <Bar dataKey="piecesSold" fill="#237A3C" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card title={t('impact.measureTitle')}>
          <p className="leading-7 text-ink-muted">{t('impact.measureDescription')}</p>
        </Card>
        <Card title={t('impact.notClaimTitle')}>
          <ul className="list-disc space-y-2 pl-5 leading-6 text-ink-muted">
            <li>{t('impact.notClaimAdditionalIncome')}</li>
            <li>{t('impact.notClaimSupplementary')}</li>
          </ul>
        </Card>
      </section>

      <section aria-labelledby="impact-sdgs-title">
        <h2 className="mb-5 font-display text-2xl font-semibold text-ink" id="impact-sdgs-title">
          {t('impact.sdgsTitle')}
        </h2>
        {infoQuery.isPending && <LoadingSkeleton className="min-h-40" />}
        {infoQuery.isError && <StorefrontError onRetry={infoQuery.refetch} />}
        {infoQuery.isSuccess && infoQuery.data.sdgs.length === 0 && (
          <EmptyState message={t('impact.sdgsEmpty')} />
        )}
        {infoQuery.isSuccess && infoQuery.data.sdgs.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {infoQuery.data.sdgs.map((sdg) => (
              <Card className="space-y-3" key={sdg.id}>
                <p className="text-sm font-semibold text-primary-700">
                  {t(`impact.sdg${sdg.id}.title`)}
                </p>
                <h3 className="font-display text-lg font-semibold text-ink">
                  {t(sdg.levelKey)}
                </h3>
                <p className="text-sm leading-6 text-ink-muted">
                  {t(`impact.sdg${sdg.id}.description`)}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
