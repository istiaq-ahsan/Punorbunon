import { ROLES } from '../lib/constants.js';
import { AuthError } from '../lib/authError.js';
import * as authProvider from '../providers/mock/authProvider.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sign in a demo user with email and password.
 * @param {{email: string, password: string}} credentials Login credentials.
 * @returns {Promise<object>} Safe authenticated user profile.
 */
export async function signIn(credentials) {
  if (
    typeof credentials?.email !== 'string'
    || typeof credentials?.password !== 'string'
    || !credentials.email.trim()
    || !credentials.password
  ) {
    throw new AuthError('INVALID_CREDENTIALS');
  }

  return authProvider.authenticate({
    email: credentials.email.trim().toLowerCase(),
    password: credentials.password,
  });
}

/**
 * Create and sign in a customer account.
 * @param {{name: string, email: string, password: string, phone: string}} details Customer details.
 * @returns {Promise<object>} Safe authenticated customer profile.
 */
export async function register(details) {
  if (
    typeof details?.name !== 'string'
    || !details.name.trim()
    || typeof details.email !== 'string'
    || !emailPattern.test(details.email.trim())
    || typeof details.password !== 'string'
    || details.password.length < 8
    || typeof details.phone !== 'string'
    || !details.phone.trim()
  ) {
    throw new AuthError('INVALID_REGISTRATION');
  }

  return authProvider.registerCustomer({
    name: details.name.trim(),
    email: details.email.trim().toLowerCase(),
    password: details.password,
    phone: details.phone.trim(),
  });
}

/**
 * Restore the authenticated demo user for the current browser.
 * @returns {Promise<object|null>} Safe authenticated user profile, or null.
 */
export async function getSession() {
  return authProvider.getSession();
}

/**
 * Load the demo accounts used by the login form and role switcher.
 * @returns {Promise<object[]>} Five demo accounts.
 */
export async function getDemoAccounts() {
  return authProvider.getDemoAccounts();
}

/**
 * Switch to a seeded demo user for the requested role.
 * @param {string} role Target demo role.
 * @returns {Promise<object>} Safe authenticated user profile.
 */
export async function switchDemoRole(role) {
  if (!Object.values(ROLES).includes(role)) {
    throw new AuthError('INVALID_ROLE');
  }
  return authProvider.switchDemoRole(role);
}

/**
 * Sign out the current demo user.
 * @returns {Promise<void>} Resolves after removing the session.
 */
export async function signOut() {
  return authProvider.signOut();
}
