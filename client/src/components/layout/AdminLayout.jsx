import { useRef, useState } from 'react';
import NavigationList from './NavigationList.jsx';
import SignOutButton from './SignOutButton.jsx';
import BrandLink from './BrandLink.jsx';
import LanguageToggle from './LanguageToggle.jsx';
import { adminNavigation } from '../../lib/navigation.js';
import { t } from '../../lib/i18n.js';
import useDialogFocus from '../../hooks/useDialogFocus.js';

function AdminNavigation({ onNavigate }) {
  return (
    <NavigationList
      className="space-y-1"
      items={adminNavigation}
      onNavigate={onNavigate}
    />
  );
}

export default function AdminLayout({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef(null);
  useDialogFocus({
    open: drawerOpen,
    containerRef: drawerRef,
    onClose: () => setDrawerOpen(false),
  });

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-[30] flex min-h-16 items-center justify-between border-b border-line bg-surface px-4 sm:px-6 md:pl-72">
        <div className="flex items-center gap-3">
          <button
            aria-controls="admin-mobile-drawer"
            aria-expanded={drawerOpen}
            aria-label={t(drawerOpen ? 'layout.closeAdminMenu' : 'layout.openAdminMenu')}
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-line px-3 text-ink md:hidden"
            onClick={() => setDrawerOpen(true)}
            type="button"
          >
            <span aria-hidden="true">☰</span>
          </button>
          <BrandLink />
          <span className="hidden text-sm text-ink-muted sm:inline">{t('layout.workspace')}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageToggle />
          <SignOutButton />
        </div>
      </header>
      <aside className="fixed bottom-0 left-0 top-16 hidden w-64 border-r border-line bg-surface p-4 md:block">
        <AdminNavigation />
      </aside>
      {drawerOpen && (
        <div className="fixed inset-0 z-[50] md:hidden">
          <button
            aria-label={t('layout.closeAdminMenu')}
            className="absolute inset-0 h-full w-full bg-ink/50"
            onClick={() => setDrawerOpen(false)}
            type="button"
          />
          <aside
            aria-labelledby="admin-menu-title"
            aria-modal="true"
            className="relative z-10 h-full w-72 max-w-[85vw] overflow-y-auto bg-surface p-4 shadow-lg"
            id="admin-mobile-drawer"
            ref={drawerRef}
            role="dialog"
            tabIndex="-1"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink" id="admin-menu-title">
                {t('layout.adminMenu')}
              </h2>
              <button
                aria-label={t('layout.closeAdminMenu')}
                className="min-h-11 rounded-md px-3 text-ink"
                onClick={() => setDrawerOpen(false)}
                type="button"
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <AdminNavigation onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      )}
      <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-[1200px] px-4 py-8 pb-28 sm:px-6 md:ml-64 md:pb-8 lg:px-8">
        {children}
      </main>
    </div>
  );
}
