import { NOTIFICATION_CHANNEL, NOTIFICATION_STATUS, ROLES } from './constants.js';

/**
 * Create a unique identifier for a persisted demo workflow record.
 * @returns {string} UUID.
 */
export function createWorkflowId() {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('crypto.randomUUID is required to create a workflow record.');
  }
  return globalThis.crypto.randomUUID();
}

/**
 * Append a queued in-app notification to the mock database.
 * @param {object} db Versioned mock database.
 * @param {string|null} userId Recipient identifier, or null for a guest donor.
 * @param {string} template Notification template key.
 * @param {object} payload Notification data.
 * @param {Date} at Timestamp for the notification.
 * @returns {object} Appended notification.
 */
export function appendWorkflowNotification(db, userId, template, payload, at) {
  if (!Array.isArray(db?.notifications)) {
    throw new TypeError('Mock database must contain a notifications array.');
  }
  if (!(at instanceof Date) || Number.isNaN(at.getTime())) {
    throw new TypeError('Notification timestamp must be a valid Date.');
  }

  const notification = {
    id: createWorkflowId(),
    userId,
    channel: NOTIFICATION_CHANNEL.IN_APP,
    template,
    payload,
    status: NOTIFICATION_STATUS.QUEUED,
    createdAt: at.toISOString(),
  };
  db.notifications.push(notification);
  return notification;
}

/**
 * Notify all active admin accounts about a workflow event.
 * @param {object} db Versioned mock database.
 * @param {string} template Notification template key.
 * @param {object} payload Notification data.
 * @param {Date} at Timestamp for the notification.
 * @returns {object[]} Appended admin notifications.
 */
export function notifyWorkflowAdmins(db, template, payload, at) {
  const admins = db.users.filter((user) => user.role === ROLES.ADMIN);
  return admins.map((admin) => appendWorkflowNotification(db, admin.id, template, payload, at));
}
