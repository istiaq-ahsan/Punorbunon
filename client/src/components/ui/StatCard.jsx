import Card from './Card.jsx';

export default function StatCard({ label, value, note }) {
  return (
    <Card className="space-y-2">
      <p className="text-sm font-medium text-ink-muted">{label}</p>
      <p className="font-display text-3xl font-semibold text-ink">{value}</p>
      {note && <p className="text-sm text-ink-muted">{note}</p>}
    </Card>
  );
}
