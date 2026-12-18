import { formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';

export default function DonationTimeline({ events }) {
  return (
    <ol aria-label={t('donation.timeline')} className="space-y-4 border-l-2 border-primary-200 pl-4">
      {events.map((event) => (
        <li className="relative" key={`${event.status}-${event.createdAt}`}>
          <span
            aria-hidden="true"
            className="absolute -left-[1.42rem] top-1 h-3 w-3 rounded-full bg-primary-600"
          />
          <p className="font-medium text-ink">{t(`donation.status.${event.status}`)}</p>
          <time className="text-sm text-ink-muted" dateTime={event.createdAt}>
            {formatFullDate(event.createdAt)}
          </time>
          <p className="text-sm text-ink-muted">
            {event.actorName || t('donation.timelineSystem')}
          </p>
        </li>
      ))}
    </ol>
  );
}
