export const publicNavigation = [
  { href: '/shop', labelKey: 'nav.shop' },
  { href: '/makers', labelKey: 'nav.makers' },
  { href: '/donate', labelKey: 'nav.donate' },
  { href: '/impact', labelKey: 'nav.impact' },
];

export const footerNavigation = [
  { href: '/how-it-works', labelKey: 'footer.howItWorks' },
  { href: '/impact', labelKey: 'footer.impact' },
  { href: '/about', labelKey: 'footer.about' },
  { href: '/contact', labelKey: 'footer.contact' },
];

export const accountNavigation = [
  { href: '/account/orders', labelKey: 'nav.orders' },
  { href: '/account/donations', labelKey: 'nav.donations' },
  { href: '/account/wishlist', labelKey: 'nav.wishlist' },
  { href: '/account/profile', labelKey: 'nav.profile' },
];

export const workspaceNavigation = {
  seller: [
    { href: '/seller', labelKey: 'route.sellerDashboard', end: true },
    { href: '/seller/bundles', labelKey: 'route.bundles' },
    { href: '/seller/briefs', labelKey: 'route.briefs' },
    { href: '/seller/pieces', labelKey: 'route.pieces' },
    { href: '/seller/earnings', labelKey: 'route.earnings' },
  ],
  trainer: [
    { href: '/trainer', labelKey: 'route.trainerDashboard', end: true },
    { href: '/trainer/review', labelKey: 'route.reviewQueue' },
    { href: '/trainer/cohorts', labelKey: 'route.cohorts' },
    { href: '/trainer/sessions', labelKey: 'route.sessions' },
    { href: '/trainer/briefs', labelKey: 'route.trainerBriefs' },
  ],
  delivery: [
    { href: '/delivery', labelKey: 'delivery.tasksTitle', end: true },
    { href: '/delivery/history', labelKey: 'route.deliveryHistory' },
  ],
};

export const adminNavigation = [
  { href: '/admin', labelKey: 'route.adminDashboard', end: true },
  { href: '/admin/donations', labelKey: 'route.adminDonations' },
  { href: '/admin/sorting', labelKey: 'route.sorting' },
  { href: '/admin/users', labelKey: 'route.users' },
  { href: '/admin/products', labelKey: 'route.products' },
  { href: '/admin/orders', labelKey: 'route.adminOrders' },
  { href: '/admin/payouts', labelKey: 'route.payouts' },
  { href: '/admin/messages', labelKey: 'route.messages' },
  { href: '/admin/settings', labelKey: 'route.settings' },
  { href: '/admin/reports', labelKey: 'route.reports' },
  { href: '/admin/audit', labelKey: 'route.audit' },
];
