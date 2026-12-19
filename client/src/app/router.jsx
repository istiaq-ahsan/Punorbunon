import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import LoadingSkeleton from '../components/shared/LoadingSkeleton.jsx';
import RouteLayout from './RouteLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import UIShowcasePage from '../pages/UIShowcasePage.jsx';
import DemoGuidePage from '../pages/public/DemoGuidePage.jsx';
import AdminSettingsPage from '../pages/admin/AdminSettingsPage.jsx';
import RoutePage from './RoutePage.jsx';
import HomePage from '../pages/public/HomePage.jsx';
import ShopPage from '../pages/public/ShopPage.jsx';
import ProductDetailPage from '../pages/public/ProductDetailPage.jsx';
import MakersPage from '../pages/public/MakersPage.jsx';
import MakerProfilePage from '../pages/public/MakerProfilePage.jsx';
import CartPage from '../pages/account/CartPage.jsx';
import CheckoutPage from '../pages/account/CheckoutPage.jsx';
import OrdersPage from '../pages/account/OrdersPage.jsx';
import OrderDetailPage from '../pages/account/OrderDetailPage.jsx';
import DonatePage from '../pages/public/DonatePage.jsx';
import DonationDetailPage from '../pages/account/DonationDetailPage.jsx';
import DonationsPage from '../pages/account/DonationsPage.jsx';
import AdminDonationsPage from '../pages/admin/AdminDonationsPage.jsx';
import AdminDonationDetailPage from '../pages/admin/AdminDonationDetailPage.jsx';
import AdminSortingPage from '../pages/admin/AdminSortingPage.jsx';
import AdminProductsPage from '../pages/admin/AdminProductsPage.jsx';
import AdminProductDetailPage from '../pages/admin/AdminProductDetailPage.jsx';
import AdminOrdersPage from '../pages/admin/AdminOrdersPage.jsx';
import AdminOrderDetailPage from '../pages/admin/AdminOrderDetailPage.jsx';
import DeliveryTasksPage from '../pages/workspace/DeliveryTasksPage.jsx';
import PickupDetailPage from '../pages/workspace/PickupDetailPage.jsx';
import DeliveryOrderDetailPage from '../pages/workspace/DeliveryOrderDetailPage.jsx';
import MakerBundlesPage from '../pages/workspace/MakerBundlesPage.jsx';
import MakerDashboardPage from '../pages/seller/MakerDashboardPage.jsx';
import MakerBriefsPage from '../pages/seller/MakerBriefsPage.jsx';
import MakerPiecesPage from '../pages/seller/MakerPiecesPage.jsx';
import MakerPieceDetailPage from '../pages/seller/MakerPieceDetailPage.jsx';
import PieceSubmissionPage from '../pages/seller/PieceSubmissionPage.jsx';
import MakerEarningsPage from '../pages/seller/MakerEarningsPage.jsx';
import TrainerReviewQueuePage from '../pages/trainer/TrainerReviewQueuePage.jsx';
import TrainerReviewDetailPage from '../pages/trainer/TrainerReviewDetailPage.jsx';
import { getRoutePolicy } from '../lib/guards.js';
import { appRoutes } from './routes.js';

const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage.jsx'));
const AdminPayoutsPage = lazy(() => import('../pages/admin/AdminPayoutsPage.jsx'));
const AdminMessagesPage = lazy(() => import('../pages/admin/AdminMessagesPage.jsx'));
const HowItWorksPage = lazy(() => import('../pages/public/HowItWorksPage.jsx'));
const ImpactPage = lazy(() => import('../pages/public/ImpactPage.jsx'));
const AboutPage = lazy(() => import('../pages/public/AboutPage.jsx'));
const ContactPage = lazy(() => import('../pages/public/ContactPage.jsx'));

function renderLazyPage(Page) {
  return (
    <Suspense fallback={<LoadingSkeleton className="min-h-72" />}>
      <Page />
    </Suspense>
  );
}

function getPage(path, titleKey) {
  if (path === '/') return <HomePage />;
  if (path === '/how-it-works') return renderLazyPage(HowItWorksPage);
  if (path === '/impact') return renderLazyPage(ImpactPage);
  if (path === '/about') return renderLazyPage(AboutPage);
  if (path === '/contact') return renderLazyPage(ContactPage);
  if (path === '/shop') return <ShopPage />;
  if (path === '/shop/:slug') return <ProductDetailPage />;
  if (path === '/makers') return <MakersPage />;
  if (path === '/makers/:id') return <MakerProfilePage />;
  if (path === '/donate') return <DonatePage />;
  if (path === '/donations/:id') return <DonationDetailPage />;
  if (path === '/cart') return <CartPage />;
  if (path === '/checkout') return <CheckoutPage />;
  if (path === '/account/orders') return <OrdersPage />;
  if (path === '/account/orders/:id') return <OrderDetailPage />;
  if (path === '/account/donations') return <DonationsPage />;
  if (path === '/account/donations/:id') return <DonationDetailPage />;
  if (path === '/admin/donations') return <AdminDonationsPage />;
  if (path === '/admin/donations/:id') return <AdminDonationDetailPage />;
  if (path === '/admin/sorting') return <AdminSortingPage />;
  if (path === '/admin/products') return <AdminProductsPage />;
  if (path === '/admin/products/:id') return <AdminProductDetailPage />;
  if (path === '/admin/orders') return <AdminOrdersPage />;
  if (path === '/admin/orders/:id') return <AdminOrderDetailPage />;
  if (path === '/admin') {
    return (
      <Suspense fallback={<LoadingSkeleton className="min-h-72" />}>
        <AdminDashboardPage />
      </Suspense>
    );
  }
  if (path === '/admin/payouts') {
    return (
      <Suspense fallback={<LoadingSkeleton className="min-h-72" />}>
        <AdminPayoutsPage />
      </Suspense>
    );
  }
  if (path === '/seller') return <MakerDashboardPage />;
  if (path === '/seller/briefs') return <MakerBriefsPage />;
  if (path === '/seller/pieces') return <MakerPiecesPage />;
  if (path === '/seller/pieces/new') return <PieceSubmissionPage />;
  if (path === '/seller/pieces/:id') return <MakerPieceDetailPage />;
  if (path === '/seller/earnings') return <MakerEarningsPage />;
  if (path === '/trainer/review') return <TrainerReviewQueuePage />;
  if (path === '/trainer/review/:pieceId') return <TrainerReviewDetailPage />;
  if (path === '/delivery') return <DeliveryTasksPage />;
  if (path === '/delivery/pickups/:id') return <PickupDetailPage />;
  if (path === '/delivery/orders/:id') return <DeliveryOrderDetailPage />;
  if (path === '/seller/bundles') return <MakerBundlesPage />;
  if (path === '/login') return <LoginPage />;
  if (path === '/register') return <RegisterPage />;
  if (path === '/demo-guide') return <DemoGuidePage />;
  if (path === '/admin/settings') return <AdminSettingsPage />;
  if (path === '/admin/messages') return renderLazyPage(AdminMessagesPage);
  return <RoutePage titleKey={titleKey} />;
}

export default function AppRouter() {
  return (
    <>
      <Routes>
        {appRoutes.map(({ path, titleKey }) => {
          const policy = getRoutePolicy(path);
          const page = getPage(path, titleKey);

          return (
            <Route
              element={(
                <ProtectedRoute requiredRole={policy.requiredRole}>
                  <RouteLayout layout={policy.layout}>{page}</RouteLayout>
                </ProtectedRoute>
              )}
              key={path}
              path={path}
            />
          );
        })}
        <Route
          element={(
            <RouteLayout layout="public">
              <UIShowcasePage />
            </RouteLayout>
          )}
          path="/ui-preview"
        />
        <Route
          element={(
            <RouteLayout layout="public">
              <RoutePage titleKey="route.notFound" />
            </RouteLayout>
          )}
          path="*"
        />
      </Routes>
    </>
  );
}
