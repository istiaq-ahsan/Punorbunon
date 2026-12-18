import { Link } from 'react-router-dom';
import { t } from '../../lib/i18n.js';
import Card from '../ui/Card.jsx';
import SafeImage from './SafeImage.jsx';

export default function MakerCard({ maker, showProfileLink = true }) {
  return (
    <Card className="flex h-full flex-col gap-4 sm:flex-row">
      <SafeImage
        alt={t('maker.photoAlt', { name: maker.name })}
        className="h-20 w-20 shrink-0 rounded-full object-cover"
        src={maker.photoUrl}
      />
      <div className="min-w-0 space-y-2">
        <h2 className="font-display text-xl font-semibold text-ink">{maker.name}</h2>
        <p className="text-sm text-ink-muted">{maker.story}</p>
        <p className="text-xs text-ink-muted">
          {t('maker.pieceCount', { count: maker.pieces.length })}
        </p>
        {showProfileLink && (
          <Link
            className="inline-flex min-h-11 items-center font-medium text-primary-700 underline"
            to={`/makers/${maker.id}`}
          >
            {t('maker.viewProfile')}
          </Link>
        )}
      </div>
    </Card>
  );
}
