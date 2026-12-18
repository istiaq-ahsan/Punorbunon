import { Link } from 'react-router-dom';
import { t } from '../../lib/i18n.js';
import { footerNavigation } from '../../lib/navigation.js';
import BrandLink from './BrandLink.jsx';

const footerImageUrl = `${import.meta.env.BASE_URL}demo/cover/footer_img.png`;

export default function Footer() {
  return (
    <footer
      className="relative mt-12 overflow-hidden bg-cover bg-center bg-no-repeat text-primary-900"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(250, 248, 244, 0.12) 0%, rgba(250, 248, 244, 0.35) 58%, rgba(250, 248, 244, 0.72) 82%, rgba(250, 248, 244, 0.72) 100%), url("${footerImageUrl}")`,
        backgroundPosition: 'center 35%',
      }}
    >
      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 md:gap-12 md:py-12 lg:px-8">
        <div className="space-y-4">
          <BrandLink />
          <p className="max-w-md text-sm leading-6 text-primary-900">{t('footer.description')}</p>
        </div>
        <nav aria-label={t('footer.links')}>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary-900">
            {t('footer.explore')}
          </h2>
          <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
            {footerNavigation.map((link) => (
              <li key={link.href}>
                <Link
                  className="inline-flex min-h-11 items-center rounded-md pr-2 text-primary-800 hover:text-primary-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
                  to={link.href}
                >
                  {t(link.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-primary-200/60">
        <p className="mx-auto max-w-[1200px] px-4 py-4 text-sm sm:px-6 lg:px-8">
          © {t('footer.copyright')}
        </p>
      </div>
    </footer>
  );
}
