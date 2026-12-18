import { Link } from 'react-router-dom';
import SafeImage from '../shared/SafeImage.jsx';
import { t } from '../../lib/i18n.js';

const logoUrl = `${import.meta.env.BASE_URL}demo/cover/logo.png`;

export default function BrandLink() {
  return (
    <Link
      className="inline-flex min-h-11 items-center gap-2 font-display text-xl font-bold text-primary-800"
      to="/"
    >
      <SafeImage
        alt=""
        className="h-9 w-9 shrink-0 rounded-full object-contain"
        loading="eager"
        src={logoUrl}
      />
      <span>{t('app.name')}</span>
    </Link>
  );
}
