import { ROLES } from './constants.js';

const roleHomeRoutes = Object.freeze({
  [ROLES.ADMIN]: '/admin',
  [ROLES.TRAINER]: '/trainer',
  [ROLES.SELLER]: '/seller',
  [ROLES.DELIVERY]: '/delivery',
  [ROLES.CUSTOMER]: '/',
});

/**
 * Return the landing route for a role.
 * @param {string} role Account role.
 * @returns {string} Role home route.
 */
export function getRoleHome(role) {
  return roleHomeRoutes[role] ?? '/';
}

/**
 * Resolve the route shell and required role for a PRD route.
 * @param {string} path Route path pattern.
 * @returns {{layout: string, requiredRole: string|null}} Route access policy.
 */
export function getRoutePolicy(path) {
  const routePrefix = path.split('/')[1];
  if (routePrefix === ROLES.ADMIN) {
    return { layout: 'admin', requiredRole: ROLES.ADMIN };
  }
  if ([ROLES.SELLER, ROLES.TRAINER, ROLES.DELIVERY].includes(routePrefix)) {
    return { layout: 'workspace', requiredRole: routePrefix };
  }
  if (path === '/cart' || path === '/checkout' || routePrefix === 'account') {
    return { layout: 'account', requiredRole: ROLES.CUSTOMER };
  }

  return { layout: 'public', requiredRole: null };
}

/**
 * Check whether an authenticated user may enter a guarded route.
 * @param {object|null} user Authenticated user.
 * @param {string|null} requiredRole Required route role.
 * @returns {boolean} Whether the user may enter.
 */
export function canAccessRoute(user, requiredRole) {
  return requiredRole === null || user?.role === requiredRole;
}
