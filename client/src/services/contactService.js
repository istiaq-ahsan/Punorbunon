import { appendAudit } from '../state/audit.js';
import { getContactProvider } from '../providers/storefrontProvider.js';
import * as authService from './authService.js';
import { ROLES } from '../lib/constants.js';
import { createContactSchema } from '../lib/contactValidation.js';
import { createWorkflowId } from '../lib/workflowRecords.js';

const contactMessageSchema = createContactSchema({
  name: 'Enter a name.',
  nameMax: 'Name is too long.',
  contact: 'Enter a valid email address or phone number.',
  subject: 'Enter a subject.',
  subjectMax: 'Subject is too long.',
  messageMin: 'Message is too short.',
  messageMax: 'Message is too long.',
});

async function requireAdmin() {
  const user = await authService.getSession();
  if (!user || user.role !== ROLES.ADMIN) {
    throw new Error('An admin account is required to manage contact messages.');
  }
  return user;
}

/**
 * Save a visitor's message to the local demo database. This does not send it.
 * @param {{name: string, contact: string, subject: string, message: string}} details Submitted details.
 * @returns {Promise<object>} Persisted contact message.
 */
export async function submitMessage(details) {
  const validated = contactMessageSchema.parse(details);
  const now = new Date().toISOString();
  return getContactProvider().createMessage({
    id: createWorkflowId(),
    ...validated,
    isRead: false,
    createdAt: now,
    updatedAt: now,
  });
}

/**
 * Load all contact messages for an authorized admin.
 * @returns {Promise<object[]>} Messages ordered newest first.
 */
export async function getAdminMessages() {
  await requireAdmin();
  const messages = await getContactProvider().getMessages();
  return messages.sort((first, second) => second.createdAt.localeCompare(first.createdAt));
}

/**
 * Mark an unread contact message as read and audit the action.
 * @param {string} id Contact message identifier.
 * @returns {Promise<object>} Updated contact message.
 */
export async function markMessageRead(id) {
  const admin = await requireAdmin();
  if (typeof id !== 'string' || !id.trim()) {
    throw new TypeError('A contact message identifier is required.');
  }
  const provider = getContactProvider();
  const db = await provider.getDatabase();
  const message = db.contactMessages.find((entry) => entry.id === id);
  if (!message) throw new Error('Contact message was not found.');
  if (message.isRead) return message;

  const now = new Date();
  const oldValue = { isRead: message.isRead };
  message.isRead = true;
  message.updatedAt = now.toISOString();
  appendAudit(db, {
    userId: admin.id,
    objectType: 'contact_message',
    objectId: id,
    action: 'contact_message.mark_read',
    oldValue,
    newValue: { isRead: true },
  }, now);
  await provider.saveDatabase(db);
  return { ...message };
}
