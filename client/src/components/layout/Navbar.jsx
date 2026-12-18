import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import { getRoleHome } from '../../lib/guards.js';
import { publicNavigation } from '../../lib/navigation.js';
import { t } from '../../lib/i18n.js';
import Button from '../ui/Button.jsx';
import BrandLink from './BrandLink.jsx';
import LanguageToggle from './LanguageToggle.jsx';
import NavigationList from './NavigationList.jsx';
import SignOutButton from './SignOutButton.jsx';

export default function Navbar() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const accountHref = user?.role === 'customer' ? '/account/orders' : getRoleHome(user?.role);

  useEffect(() => {
    if (!menuOpen) return undefined;
    mobileMenuRef.current?.querySelector('a, button')?.focus();
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex min-h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandLink />
        <div className="hidden items-center gap-1 md:flex">
          <NavigationList
            ariaLabel={t('nav.public')}
            className="flex items-center gap-1"
            items={publicNavigation}
          />
          <Link className="inline-flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium text-ink-muted hover:bg-surface-muted" to="/cart">
            {t('nav.cart')}
          </Link>
          <LanguageToggle />
          {user ? (
            <>
              <Link className="inline-flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium text-primary-700 hover:bg-primary-50" to={accountHref}>
                {t('nav.myAccount')}
              </Link>
              <SignOutButton />
            </>
          ) : (
            <Link className="inline-flex min-h-11 items-center rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700" to="/login">
              {t('nav.signIn')}
            </Link>
          )}
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <Link className="inline-flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium text-ink-muted" to="/cart">
            {t('nav.cart')}
          </Link>
          <LanguageToggle />
          <Button
            aria-controls="mobile-navigation"
            aria-expanded={menuOpen}
            aria-label={t(menuOpen ? 'nav.closeMenu' : 'nav.menu')}
            onClick={() => setMenuOpen((isOpen) => !isOpen)}
            ref={menuButtonRef}
            size="sm"
            variant="secondary"
          >
            <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span>
          </Button>
        </div>
      </div>
      {menuOpen && (
        <div className="border-t border-line bg-surface px-4 py-3 md:hidden" id="mobile-navigation" ref={mobileMenuRef}>
          <NavigationList
            ariaLabel={t('nav.public')}
            className="space-y-1"
            items={publicNavigation}
            onNavigate={() => setMenuOpen(false)}
          />
          {user ? (
            <>
              <Link
                className="inline-flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium text-primary-700"
                onClick={() => setMenuOpen(false)}
                to={accountHref}
              >
                {t('nav.myAccount')}
              </Link>
              <div className="px-3 py-1"><SignOutButton /></div>
            </>
          ) : (
            <Link
              className="inline-flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium text-primary-700"
              onClick={() => setMenuOpen(false)}
              to="/login"
            >
              {t('nav.signIn')}
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
