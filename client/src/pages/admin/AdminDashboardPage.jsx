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
import StatCard from '../../components/ui/StatCard.jsx';
import { formatBDT, formatNumber } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import useAdminDashboard from '../../hooks/useAdminDashboard.js';

function QueueCard({ count, label }) {
  return (
    <Card>
      <div>
        <p className="text-sm font-medium text-ink-muted">{label}</p>
        <p className="mt-1 font-display text-3xl font-semibold text-ink">
          {formatNumber(count, 0)}
        </p>
      </div>
    </Card>
  );
}

export default function AdminDashboardPage() {
  const dashboardQuery = useAdminDashboard();
  if (dashboardQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (dashboardQuery.isError) return <StorefrontError onRetry={dashboardQuery.refetch} />;

  const dashboard = dashboardQuery.data;
  const gateTone = dashboard.gate.reached
    ? 'bg-success-bg text-success'
    : 'bg-warning-bg text-warning';

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-ink">
        {t('adminDashboard.title')}
      </h1>

      <section
        aria-label={t('adminDashboard.overview')}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label={t('adminDashboard.piecesSold')}
          value={formatNumber(dashboard.piecesSold, 0)}
        />
        <StatCard
          label={t('adminDashboard.kgReused')}
          value={t('adminDashboard.kgValue', { value: formatNumber(dashboard.kgReused, 1) })}
        />
        <StatCard
          label={t('adminDashboard.activeMakers')}
          value={formatNumber(dashboard.activeMakers, 0)}
        />
        <StatCard
          label={t('adminDashboard.revenue')}
          value={formatBDT(dashboard.revenue)}
        />
      </section>

      <Card title={t('adminDashboard.gateTitle')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            {t('adminDashboard.gateProgress', {
              sold: formatNumber(dashboard.piecesSold, 0),
              target: formatNumber(dashboard.gate.piecesTarget, 0),
              month: formatNumber(dashboard.gate.monthNumber, 0),
            })}
          </p>
          <span className={`rounded-full px-3 py-1 text-sm font-medium ${gateTone}`}>
            {t(dashboard.gate.reached ? 'adminDashboard.gateReached' : 'adminDashboard.gateInProgress')}
          </span>
        </div>
        <div
          aria-label={t('adminDashboard.gateProgressLabel')}
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={Math.round(dashboard.gate.progressPct)}
          className="mt-4 h-3 overflow-hidden rounded-full bg-surface-muted"
          role="progressbar"
        >
          <div
            className={`h-full rounded-full ${dashboard.gate.reached ? 'bg-success' : 'bg-warning'}`}
            style={{ width: `${dashboard.gate.progressPct}%` }}
          />
        </div>
      </Card>

      <section aria-label={t('adminDashboard.charts')} className="grid gap-4 xl:grid-cols-2">
        <Card title={t('adminDashboard.salesByMonth')}>
          <div className="h-64 min-w-0">
            <ResponsiveContainer height="100%" width="100%">
              <BarChart data={dashboard.salesByMonth}>
                <CartesianGrid stroke="#E5E0D5" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#5B6760', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#5B6760', fontSize: 12 }} />
                <Tooltip formatter={(value) => formatNumber(Number(value), 0)} />
                <Bar dataKey="piecesSold" fill="#237A3C" name={t('adminDashboard.piecesSold')} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title={t('adminDashboard.kgComparison')}>
          <div className="h-64 min-w-0">
            <ResponsiveContainer height="100%" width="100%">
              <BarChart data={dashboard.kgComparison}>
                <CartesianGrid stroke="#E5E0D5" vertical={false} />
                <XAxis
                  dataKey="labelKey"
                  tick={{ fill: '#5B6760', fontSize: 12 }}
                  tickFormatter={(key) => t(key)}
                />
                <YAxis tick={{ fill: '#5B6760', fontSize: 12 }} />
                <Tooltip
                  formatter={(value) => t('adminDashboard.kgValue', {
                    value: formatNumber(Number(value), 1),
                  })}
                  labelFormatter={(key) => t(key)}
                />
                <Bar dataKey="kg" fill="#237A3C" name={t('adminDashboard.kgComparison')} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      <section aria-label={t('adminDashboard.queues')} className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-ink">
          {t('adminDashboard.queues')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <QueueCard
            count={dashboard.queues.donationsWaiting}
            label={t('adminDashboard.donationsWaiting')}
          />
          <QueueCard
            count={dashboard.queues.piecesToReview}
            label={t('adminDashboard.piecesToReview')}
          />
          <QueueCard
            count={dashboard.queues.ordersToAssign}
            label={t('adminDashboard.ordersToAssign')}
          />
          <QueueCard
            count={dashboard.queues.payoutsDue}
            label={t('adminDashboard.payoutsDue')}
          />
        </div>
      </section>

      <section
        aria-label={t('adminDashboard.targets')}
        className="grid gap-4 sm:grid-cols-2"
      >
        <StatCard
          label={t('adminDashboard.paidPreorders')}
          note={t('adminDashboard.target', {
            target: formatNumber(dashboard.paidPreorderTarget, 0),
          })}
          value={formatNumber(dashboard.paidPreorders, 0)}
        />
        <StatCard
          label={t('adminDashboard.makersPassed')}
          note={t('adminDashboard.target', {
            target: formatNumber(dashboard.makersPassedTarget, 0),
          })}
          value={formatNumber(dashboard.makersPassed, 0)}
        />
      </section>
    </div>
  );
}
