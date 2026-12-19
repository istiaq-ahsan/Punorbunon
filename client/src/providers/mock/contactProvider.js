import { readDb, writeDb } from './db.js';
import { seed } from './seed.js';

/**
 * Load the current database for a contact service action.
 * @returns {Promise<object>} Versioned mock database.
 */
export async function getDatabase() {
  return readDb() ?? seed();
}

/**
 * Persist contact-message changes to the mock database.
 * @param {object} db Updated versioned mock database.
 * @returns {Promise<object>} Persisted database.
 */
export async function saveDatabase(db) {
  return writeDb(db);
}

/**
 * Load all contact messages from the mock database.
 * @returns {Promise<object[]>} Stored contact messages.
 */
export async function getMessages() {
  const db = await getDatabase();
  return db.contactMessages.map((message) => ({ ...message }));
}

/**
 * Persist a submitted contact message in the mock database.
 * @param {object} message Validated contact message record.
 * @returns {Promise<object>} Persisted contact message.
 */
export async function createMessage(message) {
  const db = await getDatabase();
  if (db.contactMessages.some((entry) => entry.id === message.id)) {
    throw new Error('Contact message identifier already exists.');
  }
  db.contactMessages.push(message);
  await saveDatabase(db);
  return { ...message };
}

