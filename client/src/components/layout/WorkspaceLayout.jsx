import BottomTabs from './BottomTabs.jsx';
import NavigationList from './NavigationList.jsx';
import SignOutButton from './SignOutButton.jsx';
import BrandLink from './BrandLink.jsx';
import LanguageToggle from './LanguageToggle.jsx';
import useAuth from '../../hooks/useAuth.js';
import { workspaceNavigation } from '../../lib/navigation.js';
import { t } from '../../lib/i18n.js';

export default function WorkspaceLayout({ children }) {
  const { user } = useAuth();
  const items = workspaceNavigation[user.role];

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex min-h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <BrandLink />
            <p className="truncate text-xs text-ink-muted">
              {t('layout.signedInAs')} {user.name} · {t(`role.${user.role}`)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <LanguageToggle />
            <SignOutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-[1440px]">
        <aside className="fixed bottom-0 top-16 hidden w-60 border-r border-line bg-surface p-4 md:block">
          <NavigationList className="space-y-1" items={items} />
        </aside>
        <main className="mx-auto min-h-[calc(100vh-4rem)] w-full min-w-0 max-w-[1200px] px-4 py-8 pb-28 sm:px-6 md:ml-60 md:pb-8 lg:px-8">
          {children}
        </main>
      </div>
      <BottomTabs items={items} />
    </div>
  );
}
