import { ROLES, USER_STATUS } from '../../lib/constants.js';
import { AuthError } from '../../lib/authError.js';
import { readDb, writeDb } from './db.js';
import { seed } from './seed.js';

export const SESSION_KEY = 'punorbunon_session_v1';

function getDatabase() {
  return readDb() ?? seed();
}

function toPrincipal(user) {
  return {
    id: user.id,
    role: user.role,
    email: user.email,
    name: user.name,
  };
}

function setSession(user) {
  if (!globalThis.localStorage) {
    throw new Error('localStorage is required for demo authentication.');
  }
  globalThis.localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
  return toPrincipal(user);
}

/**
 * Authenticate an email/password pair against seeded mock users.
 * @param {{email: string, password: string}} credentials Login credentials.
 * @returns {Promise<object>} Safe authenticated user profile.
 */
export async function authenticate(credentials) {
  const db = getDatabase();
  const email = credentials.email.trim().toLowerCase();
  const user = db.users.find((candidate) => candidate.email.toLowerCase() === email);
  if (!user || user.password !== credentials.password || user.status !== USER_STATUS.ACTIVE) {
    throw new AuthError('INVALID_CREDENTIALS');
  }

  return setSession(user);
}

/**
 * Read the active demo account from local storage.
 * @returns {Promise<object|null>} Safe authenticated user profile, or null.
 */
export async function getSession() {
  if (!globalThis.localStorage) {
    throw new Error('localStorage is required for demo authentication.');
  }
  const serializedSession = globalThis.localStorage.getItem(SESSION_KEY);
  if (serializedSession === null) {
    return null;
  }

  const session = JSON.parse(serializedSession);
  if (!session || typeof session.userId !== 'string') {
    throw new Error('Stored demo session is invalid.');
  }

  const db = readDb();
  const user = db?.users.find((candidate) => candidate.id === session.userId);
  if (!user || user.status !== USER_STATUS.ACTIVE) {
    globalThis.localStorage.removeItem(SESSION_KEY);
    return null;
  }

  return toPrincipal(user);
}

/**
 * Return the five seeded demo credentials for the login helper.
 * @returns {Promise<object[]>} Demo accounts with their fillable credentials.
 */
export async function getDemoAccounts() {
  const db = getDatabase();
  return Object.values(ROLES).map((role) => {
    const user = db.users.find((candidate) => candidate.role === role);
    if (!user) {
      throw new Error(`Missing seeded demo account for role "${role}".`);
    }

    return {
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      password: user.password,
    };
  });
}

/**
 * Switch to the canonical seeded demo user for a role.
 * @param {string} role Target demo role.
 * @returns {Promise<object>} Safe authenticated user profile.
 */
export async function switchDemoRole(role) {
  if (!Object.values(ROLES).includes(role)) {
    throw new AuthError('INVALID_ROLE');
  }

  const user = getDatabase().users.find((candidate) => candidate.role === role);
  if (!user) {
    throw new Error(`Missing seeded demo account for role "${role}".`);
  }
  return setSession(user);
}

/**
 * Create and sign in a customer account in the demo database.
 * @param {{name: string, email: string, password: string, phone: string}} details Customer details.
 * @returns {Promise<object>} Safe authenticated customer profile.
 */
export async function registerCustomer(details) {
  const db = getDatabase();
  const email = details.email.trim().toLowerCase();
  if (db.users.some((user) => user.email.toLowerCase() === email)) {
    throw new AuthError('EMAIL_IN_USE');
  }

  const phone = details.phone.trim();
  if (db.users.some((user) => user.phone === phone)) {
    throw new AuthError('PHONE_IN_USE');
  }
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('crypto.randomUUID is required to register a demo account.');
  }

  const user = {
    id: globalThis.crypto.randomUUID(),
    role: ROLES.CUSTOMER,
    email,
    password: details.password,
    phone,
    name: details.name.trim(),
    language: 'en',
    status: USER_STATUS.ACTIVE,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  writeDb(db);
  return setSession(user);
}

/**
 * End the current demo session.
 */
export async function signOut() {
  if (!globalThis.localStorage) {
    throw new Error('localStorage is required for demo authentication.');
  }
  globalThis.localStorage.removeItem(SESSION_KEY);
}
