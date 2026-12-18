import Button from './Button.jsx';

export default function EmptyState({ message, actionLabel, onAction }) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-surface-muted/60 px-4 py-8 text-center">
      <p className="text-ink-muted">{message}</p>
      {actionLabel && onAction && (
        <Button className="mt-4" onClick={onAction} variant="secondary">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
