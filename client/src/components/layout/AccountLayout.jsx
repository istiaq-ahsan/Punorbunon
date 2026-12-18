import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';
import NavigationList from './NavigationList.jsx';
import { accountNavigation } from '../../lib/navigation.js';
import { t } from '../../lib/i18n.js';

export default function AccountLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <h1 className="mb-4 font-display text-2xl font-semibold text-ink">{t('nav.myAccount')}</h1>
        <div className="mb-5 overflow-x-auto md:hidden">
          <NavigationList className="flex min-w-max gap-2" items={accountNavigation} />
        </div>
        <div className="grid gap-6 md:grid-cols-[13rem_minmax(0,1fr)]">
          <aside className="hidden md:block">
            <NavigationList className="space-y-1" items={accountNavigation} />
          </aside>
          <main className="min-w-0">{children}</main>
        </div>
      </div>
      <Footer />
    </div>
  );
}
