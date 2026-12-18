/**
 * Append an immutable audit record to a mock database store.
 * @param {object} db Mock database.
 * @param {object} entry Audit fields: userId, objectType, objectId, action, oldValue, newValue.
 * @param {Date} [at] Timestamp for the audit record.
 * @returns {object} The appended audit record.
 */
export function appendAudit(db, entry, at = new Date()) {
  if (!Array.isArray(db?.auditLogs)) {
    throw new TypeError('Mock database must contain an auditLogs array.');
  }
  if (!entry || typeof entry !== 'object') {
    throw new TypeError('An audit entry is required.');
  }
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('crypto.randomUUID is required to append an audit record.');
  }
  if (!(at instanceof Date) || Number.isNaN(at.getTime())) {
    throw new TypeError('Audit timestamp must be a valid Date.');
  }

  const record = {
    id: globalThis.crypto.randomUUID(),
    userId: entry.userId ?? null,
    objectType: entry.objectType,
    objectId: entry.objectId,
    action: entry.action,
    oldValue: entry.oldValue ?? null,
    newValue: entry.newValue ?? null,
    createdAt: at.toISOString(),
  };

  db.auditLogs.push(record);
  return record;
}
