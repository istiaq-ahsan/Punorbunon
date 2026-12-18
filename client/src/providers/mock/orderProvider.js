import { readDb, writeDb } from './db.js';
import { seed } from './seed.js';

/**
 * Load the current mock database for an order service action.
 * @returns {Promise<object>} Versioned mock database.
 */
export async function getDatabase() {
  return readDb() ?? seed();
}

/**
 * Persist all changes made during a mock order service action.
 * @param {object} db Updated versioned mock database.
 * @returns {Promise<object>} Persisted database.
 */
export async function saveDatabase(db) {
  return writeDb(db);
}

/**
 * Load address defaults and delivery settings for a customer checkout.
 * @param {string} customerId Authenticated customer identifier.
 * @returns {Promise<object>} Checkout options from the mock database.
 */
export async function getCheckoutOptions(customerId) {
  const db = readDb() ?? seed();
  const addresses = db.addresses.filter((address) => address.userId === customerId);
  const defaultAddress = addresses.find((address) => address.isDefault) ?? addresses[0] ?? null;

  return {
    areas: [...db.settings.areas],
    deliveryFee: db.settings.deliveryFee,
    defaultAddress: defaultAddress
      ? {
        line: defaultAddress.line,
        area: defaultAddress.area,
        city: defaultAddress.city,
      }
      : null,
  };
}
