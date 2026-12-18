import { useState } from 'react';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Modal from '../../components/ui/Modal.jsx';
import StatusChip from '../../components/ui/StatusChip.jsx';
import { PAYOUT_STATUS } from '../../lib/constants.js';
import { formatBDT, formatNumber, formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';
import {
  useAdminPayouts,
  useApprovePayout,
  useBuildPayoutDrafts,
  useMarkPayoutPaid,
} from '../../hooks/usePayouts.js';

export default function AdminPayoutsPage() {
  const payoutsQuery = useAdminPayouts();
  const buildDrafts = useBuildPayoutDrafts();
  const approvePayout = useApprovePayout();
  const markPaid = useMarkPayoutPaid();
  const [confirmPayout, setConfirmPayout] = useState(null);
  const [actionError, setActionError] = useState(false);
  const [skippedCount, setSkippedCount] = useState(0);

  if (payoutsQuery.isPending) return <LoadingSkeleton className="min-h-72" />;
  if (payoutsQuery.isError) return <StorefrontError onRetry={payoutsQuery.refetch} />;

  async function handleBuildDrafts() {
    setActionError(false);
    setSkippedCount(0);
    try {
      const result = await buildDrafts.mutateAsync();
      setSkippedCount(result.skipped.length);
    } catch {
      setActionError(true);
    }
  }

  async function handleApprove(payoutId) {
    setActionError(false);
    try {
      await approvePayout.mutateAsync({ payoutId });
    } catch {
      setActionError(true);
    }
  }

  async function handleMarkPaid() {
    if (!confirmPayout) return;
    setActionError(false);
    try {
      await markPaid.mutateAsync({ payoutId: confirmPayout.id });
      setConfirmPayout(null);
    } catch {
      setActionError(true);
    }
  }

  const { payouts, accruedByMaker } = payoutsQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold text-ink">
          {t('adminPayouts.title')}
        </h1>
        <Button disabled={buildDrafts.isPending} onClick={handleBuildDrafts}>
          {t(buildDrafts.isPending ? 'adminPayouts.building' : 'adminPayouts.buildDrafts')}
        </Button>
      </div>

      {actionError && (
        <p className="rounded-md bg-danger-bg p-3 text-sm text-danger" role="alert">
          {t('adminPayouts.actionError')}
        </p>
      )}
      {skippedCount > 0 && (
        <p className="rounded-md bg-warning-bg p-3 text-sm text-warning" role="status">
          {t('adminPayouts.skippedBalances', { count: formatNumber(skippedCount, 0) })}
        </p>
      )}

      <Card title={t('adminPayouts.accruedTitle')}>
        {accruedByMaker.length === 0 ? (
          <EmptyState message={t('adminPayouts.noAccrued')} />
        ) : (
          <ul className="divide-y divide-line">
            {accruedByMaker.map((balance) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
                key={balance.makerId}
              >
                <div>
                  <p className="font-medium text-ink">{balance.makerName}</p>
                  <p className="text-sm text-ink-muted">
                    {t('adminPayouts.earningCount', {
                      count: formatNumber(balance.earningCount, 0),
                    })}
                  </p>
                </div>
                <p className="font-semibold text-ink">{formatBDT(balance.amount)}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={t('adminPayouts.batchesTitle')}>
        {payouts.length === 0 ? (
          <EmptyState message={t('adminPayouts.noPayouts')} />
        ) : (
          <ul className="divide-y divide-line">
            {payouts.map((payout) => (
              <li className="space-y-3 py-4 first:pt-0 last:pb-0" key={payout.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-medium text-ink">{payout.makerName}</p>
                    <p className="text-sm text-ink-muted">
                      {t('adminPayouts.earningCount', {
                        count: formatNumber(payout.earningCount, 0),
                      })}
                      {' · '}
                      {payout.method
                        ? t(`checkout.method.${payout.method}`)
                        : t('adminPayouts.methodUnavailable')}
                    </p>
                    <p className="text-sm text-ink-muted">
                      {payout.reference
                        ? t('adminPayouts.reference', { reference: payout.reference })
                        : formatFullDate(payout.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-semibold text-ink">{formatBDT(payout.amount)}</p>
                    <StatusChip
                      label={t(`payout.status.${payout.status}`)}
                      status={payout.status}
                    />
                  </div>
                </div>
                {payout.status === PAYOUT_STATUS.DRAFT && (
                  <Button
                    disabled={approvePayout.isPending}
                    onClick={() => handleApprove(payout.id)}
                  >
                    {t('adminPayouts.approve')}
                  </Button>
                )}
                {payout.status === PAYOUT_STATUS.APPROVED && (
                  <Button onClick={() => setConfirmPayout(payout)}>
                    {t('adminPayouts.markPaid')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        footer={(
          <>
            <Button onClick={() => setConfirmPayout(null)} variant="secondary">
              {t('ui.cancel')}
            </Button>
            <Button
              disabled={markPaid.isPending}
              onClick={handleMarkPaid}
            >
              {t(markPaid.isPending ? 'adminPayouts.markingPaid' : 'adminPayouts.confirmPaid')}
            </Button>
          </>
        )}
        onClose={() => setConfirmPayout(null)}
        open={Boolean(confirmPayout)}
        title={t('adminPayouts.confirmTitle')}
      >
        {confirmPayout && (
          <p className="text-ink-muted">
            {t('adminPayouts.confirmMessage', {
              maker: confirmPayout.makerName,
              amount: formatBDT(confirmPayout.amount),
            })}
          </p>
        )}
      </Modal>
    </div>
  );
}
