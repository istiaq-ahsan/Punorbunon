export const DB_KEY = 'punorbunon_db_v2';
export const DB_VERSION = 2;
const LEGACY_DB_KEY = 'punorbunon_db_v1';

const collectionNames = [
  'users',
  'addresses',
  'makerProfiles',
  'cohorts',
  'cohortMembers',
  'trainingSessions',
  'attendance',
  'donations',
  'materialLines',
  'bundles',
  'designBriefs',
  'pieces',
  'categories',
  'products',
  'productImages',
  'orders',
  'orderItems',
  'tasks',
  'earnings',
  'payouts',
  'reviews',
  'notifications',
  'auditLogs',
];

/**
 * Create an empty mock database with the documented collection shape.
 * @returns {object} Empty versioned mock database.
 */
export function createEmptyDb() {
  return {
    version: DB_VERSION,
    users: [],
    addresses: [],
    makerProfiles: [],
    cohorts: [],
    cohortMembers: [],
    trainingSessions: [],
    attendance: [],
    donations: [],
    materialLines: [],
    bundles: [],
    designBriefs: [],
    pieces: [],
    categories: [],
    products: [],
    productImages: [],
    orders: [],
    orderItems: [],
    tasks: [],
    earnings: [],
    payouts: [],
    reviews: [],
    notifications: [],
    settings: {},
    auditLogs: [],
  };
}

function requireStorage(storage) {
  if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') {
    throw new Error('A localStorage-compatible storage provider is required.');
  }

  return storage;
}

function removeLegacyDb(storage) {
  if (storage.getItem(LEGACY_DB_KEY) === null) return;
  if (typeof storage.removeItem !== 'function') {
    throw new Error('Storage provider must support removeItem to clear an outdated demo database.');
  }
  storage.removeItem(LEGACY_DB_KEY);
}

/**
 * Read the current mock database without creating or replacing it.
 * @param {Storage} [storage] localStorage-compatible provider.
 * @returns {object|null} Parsed database or null when it has not been seeded.
 */
export function readDb(storage = globalThis.localStorage) {
  const store = requireStorage(storage);
  removeLegacyDb(store);
  const serialized = store.getItem(DB_KEY);
  if (serialized === null) {
    return null;
  }

  const db = JSON.parse(serialized);
  if (!db || db.version !== DB_VERSION) {
    throw new Error(`Unsupported mock database version: ${db?.version}.`);
  }
  for (const name of collectionNames) {
    if (!Array.isArray(db[name])) {
      throw new Error(`Mock database collection "${name}" must be an array.`);
    }
  }
  if (!db.settings || typeof db.settings !== 'object' || Array.isArray(db.settings)) {
    throw new Error('Mock database settings must be an object.');
  }

  return db;
}

/**
 * Persist a versioned mock database.
 * @param {object} db Database matching the documented mock store shape.
 * @param {Storage} [storage] localStorage-compatible provider.
 * @returns {object} Persisted database.
 */
export function writeDb(db, storage = globalThis.localStorage) {
  if (!db || db.version !== DB_VERSION) {
    throw new Error(`Mock database must have version ${DB_VERSION}.`);
  }
  for (const name of collectionNames) {
    if (!Array.isArray(db[name])) {
      throw new Error(`Mock database collection "${name}" must be an array.`);
    }
  }
  if (!db.settings || typeof db.settings !== 'object' || Array.isArray(db.settings)) {
    throw new Error('Mock database settings must be an object.');
  }

  const store = requireStorage(storage);
  removeLegacyDb(store);
  store.setItem(DB_KEY, JSON.stringify(db));
  return db;
}

/**
 * Remove the current mock database from storage.
 * @param {Storage} [storage] localStorage-compatible provider.
 */
export function clearDb(storage = globalThis.localStorage) {
  const store = requireStorage(storage);
  if (typeof store.removeItem !== 'function') {
    throw new Error('Storage provider must support removeItem.');
  }
  store.removeItem(DB_KEY);
  store.removeItem(LEGACY_DB_KEY);
}
