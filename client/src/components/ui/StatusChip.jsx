const statusClasses = {
  submitted: 'bg-surface-muted text-ink-muted',
  placed: 'bg-surface-muted text-ink-muted',
  briefed: 'bg-surface-muted text-ink-muted',
  created: 'bg-surface-muted text-ink-muted',
  applicant: 'bg-surface-muted text-ink-muted',
  scheduled: 'bg-info-bg text-info',
  in_progress: 'bg-info-bg text-info',
  confirmed: 'bg-info-bg text-info',
  packed: 'bg-info-bg text-info',
  with_maker: 'bg-info-bg text-info',
  accrued: 'bg-info-bg text-info',
  out_for_delivery: 'bg-warning-bg text-warning',
  remake: 'bg-warning-bg text-warning',
  held: 'bg-warning-bg text-warning',
  approved_earning: 'bg-warning-bg text-warning',
  picked_up: 'bg-success-bg text-success',
  sorted: 'bg-success-bg text-success',
  assigned: 'bg-success-bg text-success',
  approved: 'bg-success-bg text-success',
  listed: 'bg-success-bg text-success',
  delivered: 'bg-success-bg text-success',
  paid: 'bg-success-bg text-success',
  active: 'bg-success-bg text-success',
  rejected: 'bg-danger-bg text-danger',
  failed: 'bg-danger-bg text-danger',
  cancelled: 'bg-danger-bg text-danger',
  returned: 'bg-danger-bg text-danger',
};

export default function StatusChip({ status, label }) {
  const classes = statusClasses[status] || 'bg-surface-muted text-ink-muted';

  return (
    <span className={`inline-flex min-h-6 items-center rounded-sm px-2 py-1 text-xs font-medium ${classes}`}>
      {label || status}
    </span>
  );
}
