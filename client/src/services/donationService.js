import { addDays, format } from 'date-fns';
import {
  BUNDLE_STATUS,
  DONATION_STATUS,
  FABRIC_GRADES,
  MAKER_PROFILE_STATUS,
  ROLES,
  TASK_STATUS,
  USER_STATUS,
} from '../lib/constants.js';
import { appendAudit } from '../state/audit.js';
import { assertTransition } from '../state/stateMachine.js';
import {
  appendWorkflowNotification,
  createWorkflowId,
  notifyWorkflowAdmins,
} from '../lib/workflowRecords.js';
import { getWorkflowProvider } from '../providers/storefrontProvider.js';
import * as authService from './authService.js';
import * as taskService from './taskService.js';

async function requireRole(role, action) {
  const user = await authService.getSession();
  if (!user || user.role !== role) {
    throw new Error(`A ${role} account is required to ${action}.`);
  }
  return user;
}

function appendDonationStatusNotifications(db, donation, template, at) {
  const payload = {
    donationId: donation.id,
    status: donation.status,
    area: donation.area,
  };
  appendWorkflowNotification(db, donation.donorUserId, template, payload, at);
  notifyWorkflowAdmins(db, `admin_${template}`, payload, at);
}

function getTimeline(db, donation) {
  const timeline = db.auditLogs
    .filter((entry) => (
      entry.objectType === 'donation'
      && entry.objectId === donation.id
      && entry.newValue?.status
      && entry.oldValue?.status !== entry.newValue.status
    ))
    .map((entry) => ({
      status: entry.newValue.status,
      createdAt: entry.createdAt,
      actorName: db.users.find((user) => user.id === entry.userId)?.name ?? null,
    }))
    .sort((first, second) => first.createdAt.localeCompare(second.createdAt));

  return timeline.length
    ? timeline
    : [{ status: donation.status, createdAt: donation.createdAt, actorName: null }];
}

function toDonationRecord(db, donation, includeContact = false) {
  const record = {
    id: donation.id,
    area: donation.area,
    itemTypes: [...donation.itemTypes],
    estBags: donation.estBags,
    pickupDate: donation.pickupDate,
    pickupDay: donation.pickupDay ?? null,
    source: donation.source,
    status: donation.status,
    weightKg: donation.weightKg,
    rejectReason: donation.rejectReason,
    createdAt: donation.createdAt,
    timeline: getTimeline(db, donation),
  };

  if (includeContact) {
    record.name = donation.name;
    record.phone = donation.phone;
    record.address = donation.address;
    record.agentId = donation.agentId;
    record.pickupNotes = donation.pickupNotes ?? null;
  }
  return record;
}

function getNextPickupDate(pickupDay, pickupDays, now) {
  if (!pickupDays.includes(pickupDay)) {
    throw new TypeError('Choose a pickup day from the configured schedule.');
  }

  for (let offset = 0; offset < 7; offset += 1) {
    const candidate = addDays(now, offset);
    if (format(candidate, 'EEE') === pickupDay) {
      return format(candidate, 'yyyy-MM-dd');
    }
  }
  throw new Error(`Configured pickup day "${pickupDay}" is not a valid weekday.`);
}

function validateDonationDetails(details, options, now) {
  const itemTypes = Array.isArray(details?.itemTypes) ? details.itemTypes : [];
  const normalizedItems = [...new Set(itemTypes)];
  const validPhone = typeof details?.phone === 'string'
    && /^\+?[0-9][0-9 -]{6,19}$/.test(details.phone.trim());

  if (
    typeof details?.name !== 'string'
    || !details.name.trim()
    || !validPhone
    || typeof details?.address !== 'string'
    || !details.address.trim()
    || typeof details?.area !== 'string'
    || !options.areas.includes(details.area)
    || typeof details?.pickupDay !== 'string'
    || !options.pickupDays.includes(details.pickupDay)
    || !Number.isInteger(Number(details?.estBags))
    || Number(details.estBags) < 1
    || normalizedItems.length === 0
    || normalizedItems.length !== itemTypes.length
    || normalizedItems.some((item) => !options.itemTypes.includes(item))
  ) {
    throw new TypeError('Enter valid donor details, a configured area and pickup day, item types, and estimated bags.');
  }

  return {
    name: details.name.trim(),
    phone: details.phone.trim(),
    address: details.address.trim(),
    area: details.area,
    pickupDay: details.pickupDay,
    pickupDate: getNextPickupDate(details.pickupDay, options.pickupDays, now),
    itemTypes: normalizedItems,
    estBags: Number(details.estBags),
  };
}

/**
 * Load donation form options, including the current customer's contact defaults.
 * @returns {Promise<object>} Areas, pickup days, item types, and donor defaults.
 */
export async function getFormOptions() {
  const actor = await authService.getSession();
  if (actor && ![ROLES.CUSTOMER, ROLES.ADMIN].includes(actor.role)) {
    throw new Error('Only guests and customers can submit household donations.');
  }

  const provider = getWorkflowProvider();
  const options = await provider.getDonationFormOptions(actor?.id ?? null);
  if (
    !Array.isArray(options.areas)
    || options.areas.length === 0
    || !Array.isArray(options.pickupDays)
    || options.pickupDays.length === 0
    || !Array.isArray(options.itemTypes)
    || options.itemTypes.length === 0
  ) {
    throw new Error('Donation form settings are invalid.');
  }
  return options;
}

/**
 * Submit a household donation as a guest, customer, or admin on behalf.
 * @param {object} details Donor contact, pickup, item types, and estimated bags.
 * @returns {Promise<object>} Created donation and initial timeline.
 */
export async function submit(details) {
  const actor = await authService.getSession();
  if (actor && ![ROLES.CUSTOMER, ROLES.ADMIN].includes(actor.role)) {
    throw new Error('Only guests, customers, and admins can submit donations.');
  }

  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const options = await provider.getDonationFormOptions(actor?.id ?? null);
  const createdAt = new Date();
  const normalized = validateDonationDetails(details, options, createdAt);
  const donation = {
    id: createWorkflowId(),
    donorUserId: actor?.role === ROLES.CUSTOMER ? actor.id : null,
    name: normalized.name,
    phone: normalized.phone,
    area: normalized.area,
    address: normalized.address,
    itemTypes: normalized.itemTypes,
    estBags: normalized.estBags,
    pickupDate: normalized.pickupDate,
    pickupDay: normalized.pickupDay,
    slot: null,
    source: 'household',
    batchId: null,
    status: assertTransition('donation', 'new', DONATION_STATUS.SUBMITTED),
    rejectReason: null,
    agentId: null,
    weightKg: null,
    photoUrl: null,
    pickupNotes: null,
    createdAt: createdAt.toISOString(),
  };

  db.donations.push(donation);
  appendAudit(db, {
    userId: actor?.id ?? null,
    objectType: 'donation',
    objectId: donation.id,
    action: 'donation.submit',
    oldValue: null,
    newValue: { status: donation.status },
  }, createdAt);
  appendDonationStatusNotifications(db, donation, 'donation_submitted', createdAt);
  await provider.saveDatabase(db);
  return toDonationRecord(db, donation);
}

/**
 * Load the authenticated customer's donation history.
 * @returns {Promise<object[]>} Donations belonging to the current customer.
 */
export async function getMyDonations() {
  const customer = await requireRole(ROLES.CUSTOMER, 'view donation history');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  return db.donations
    .filter((donation) => donation.donorUserId === customer.id)
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .map((donation) => toDonationRecord(db, donation, true));
}

/**
 * Load public tracking details without exposing donor contact information.
 * @param {string} id Donation UUID.
 * @returns {Promise<object|null>} Safe tracking record, or null when unavailable.
 */
export async function getDonation(id) {
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const donation = db.donations.find((entry) => entry.id === id);
  if (!donation) return null;

  const actor = await authService.getSession();
  if (actor?.role === ROLES.CUSTOMER && donation.donorUserId !== actor.id) {
    return null;
  }
  return toDonationRecord(
    db,
    donation,
    actor?.role === ROLES.CUSTOMER && donation.donorUserId === actor.id,
  );
}

/**
 * Load all donation records for the admin queue.
 * @returns {Promise<object[]>} Admin donation records with donor contact data.
 */
export async function getAdminDonations() {
  await requireRole(ROLES.ADMIN, 'view the donation queue');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  return db.donations
    .slice()
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .map((donation) => toDonationRecord(db, donation, true));
}

/**
 * Load one donation for admin review.
 * @param {string} id Donation UUID.
 * @returns {Promise<object|null>} Admin donation record or null.
 */
export async function getAdminDonation(id) {
  await requireRole(ROLES.ADMIN, 'view donation details');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const donation = db.donations.find((entry) => entry.id === id);
  return donation ? toDonationRecord(db, donation, true) : null;
}

/**
 * Load active delivery agents for assigning a pickup task.
 * @returns {Promise<object[]>} Delivery agent identifiers and display names.
 */
export async function getDeliveryAgents() {
  await requireRole(ROLES.ADMIN, 'assign pickup tasks');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  return db.users
    .filter((user) => user.role === ROLES.DELIVERY && user.status === USER_STATUS.ACTIVE)
    .map(({ id, name }) => ({ id, name }));
}

/**
 * Schedule a submitted donation and assign its pickup task to an agent.
 * @param {string} id Donation UUID.
 * @param {string} agentId Delivery agent UUID.
 * @returns {Promise<object>} Updated donation and timeline.
 */
export async function schedule(id, agentId) {
  const admin = await requireRole(ROLES.ADMIN, 'schedule a donation');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const donation = db.donations.find((entry) => entry.id === id);
  const agent = db.users.find((user) => (
    user.id === agentId
    && user.role === ROLES.DELIVERY
    && user.status === USER_STATUS.ACTIVE
  ));
  if (!donation) throw new Error('The requested donation could not be found.');
  if (!agent) throw new Error('Choose an active delivery agent.');

  const createdAt = new Date();
  donation.status = assertTransition('donation', donation.status, DONATION_STATUS.SCHEDULED);
  donation.agentId = agent.id;
  db.tasks.push({
    id: createWorkflowId(),
    type: 'pickup',
    refId: donation.id,
    agentId: agent.id,
    status: TASK_STATUS.ASSIGNED,
    codAmount: null,
    proofPhotoUrl: null,
    failureReason: null,
    createdAt: createdAt.toISOString(),
  });
  appendAudit(db, {
    userId: admin.id,
    objectType: 'donation',
    objectId: donation.id,
    action: 'donation.schedule',
    oldValue: { status: DONATION_STATUS.SUBMITTED, agentId: null },
    newValue: { status: donation.status, agentId: donation.agentId },
  }, createdAt);
  appendDonationStatusNotifications(db, donation, 'donation_scheduled', createdAt);
  await provider.saveDatabase(db);
  return toDonationRecord(db, donation, true);
}

/**
 * Reject a submitted or scheduled donation with a required reason.
 * @param {string} id Donation UUID.
 * @param {string} reason Explanation shown to the donor.
 * @returns {Promise<object>} Updated donation and timeline.
 */
export async function reject(id, reason) {
  const admin = await requireRole(ROLES.ADMIN, 'reject a donation');
  if (typeof reason !== 'string' || !reason.trim()) {
    throw new TypeError('A rejection reason is required.');
  }

  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const donation = db.donations.find((entry) => entry.id === id);
  if (!donation) throw new Error('The requested donation could not be found.');
  const previousStatus = donation.status;
  donation.status = assertTransition('donation', previousStatus, DONATION_STATUS.REJECTED);
  donation.rejectReason = reason.trim();

  const createdAt = new Date();
  appendAudit(db, {
    userId: admin.id,
    objectType: 'donation',
    objectId: donation.id,
    action: 'donation.reject',
    oldValue: { status: previousStatus },
    newValue: { status: donation.status, rejectReason: donation.rejectReason },
  }, createdAt);
  appendDonationStatusNotifications(db, donation, 'donation_rejected', createdAt);
  await provider.saveDatabase(db);
  return toDonationRecord(db, donation, true);
}

/**
 * Record sorted material lines and transition a picked-up donation to sorted.
 * @param {string} id Donation UUID.
 * @param {object[]} materialLines Fabric type, grade, and kg entries.
 * @returns {Promise<object>} Updated donation and created material lines.
 */
export async function markSorted(id, materialLines) {
  const admin = await requireRole(ROLES.ADMIN, 'sort a donation');
  if (!Array.isArray(materialLines) || materialLines.length === 0) {
    throw new TypeError('At least one material line is required to sort a donation.');
  }

  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const donation = db.donations.find((entry) => entry.id === id);
  if (!donation) throw new Error('The requested donation could not be found.');
  const previousStatus = donation.status;
  const nextStatus = assertTransition('donation', previousStatus, DONATION_STATUS.SORTED);
  const createdAt = new Date();
  const fabricTypes = await provider.getFabricTypes();
  const normalizedLines = materialLines.map((line) => {
    const kg = Number(line?.kg);
    if (
      typeof line?.fabricType !== 'string'
      || !line.fabricType.trim()
      || !fabricTypes.includes(line.fabricType.trim())
      || !FABRIC_GRADES.includes(line?.grade)
      || !Number.isFinite(kg)
      || kg <= 0
    ) {
      throw new TypeError('Each material line needs a fabric type, grade A/B/C, and positive kg.');
    }
    return {
      id: createWorkflowId(),
      donationId: donation.id,
      fabricType: line.fabricType.trim(),
      grade: line.grade,
      kg: Number(kg.toFixed(2)),
      bundleId: null,
      createdAt: createdAt.toISOString(),
    };
  });
  const sortedWeight = normalizedLines.reduce((total, line) => total + line.kg, 0);
  if (db.materialLines.some((line) => line.donationId === donation.id)) {
    throw new Error('Material lines have already been recorded for this donation.');
  }
  if (donation.weightKg !== null && sortedWeight > donation.weightKg + 0.01) {
    throw new RangeError('Sorted material weight cannot exceed the pickup weight.');
  }

  donation.status = nextStatus;
  db.materialLines.push(...normalizedLines);
  appendAudit(db, {
    userId: admin.id,
    objectType: 'donation',
    objectId: donation.id,
    action: 'donation.markSorted',
    oldValue: { status: previousStatus },
    newValue: { status: donation.status, materialLineIds: normalizedLines.map((line) => line.id) },
  }, createdAt);
  appendDonationStatusNotifications(db, donation, 'donation_sorted', createdAt);
  await provider.saveDatabase(db);
  return {
    ...toDonationRecord(db, donation, true),
    materialLines: normalizedLines,
  };
}

/**
 * Assign a created bundle and its sorted donation to an active maker.
 * @param {string} donationId Donation UUID.
 * @param {string} bundleId Created bundle UUID.
 * @param {string} makerId Active maker user UUID.
 * @returns {Promise<object>} Assigned donation with its new status.
 */
export async function assign(donationId, bundleId, makerId) {
  const admin = await requireRole(ROLES.ADMIN, 'assign a donation to a maker');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const donation = db.donations.find((entry) => entry.id === donationId);
  const bundle = db.bundles.find((entry) => entry.id === bundleId);
  const maker = db.users.find((user) => (
    user.id === makerId
    && user.role === ROLES.SELLER
    && user.status === USER_STATUS.ACTIVE
  ));
  const makerProfile = maker && db.makerProfiles.find((profile) => (
    profile.userId === maker.id && profile.status === MAKER_PROFILE_STATUS.ACTIVE
  ));
  const lines = db.materialLines.filter((line) => line.bundleId === bundleId);

  if (!donation) throw new Error('The requested donation could not be found.');
  if (!bundle || lines.length === 0 || lines.some((line) => line.donationId !== donation.id)) {
    throw new Error('The bundle must contain material from this donation.');
  }
  if (!maker || !makerProfile) throw new Error('Choose an active maker.');

  const oldDonationStatus = donation.status;
  const oldBundleStatus = bundle.status;
  const nextDonationStatus = assertTransition(
    'donation',
    oldDonationStatus,
    DONATION_STATUS.ASSIGNED,
  );
  const nextBundleStatus = assertTransition(
    'bundle',
    oldBundleStatus,
    BUNDLE_STATUS.WITH_MAKER,
  );
  const createdAt = new Date();
  donation.status = nextDonationStatus;
  bundle.status = nextBundleStatus;
  bundle.makerId = maker.id;

  appendAudit(db, {
    userId: admin.id,
    objectType: 'donation',
    objectId: donation.id,
    action: 'donation.assign',
    oldValue: { status: oldDonationStatus },
    newValue: { status: donation.status, bundleId: bundle.id, makerId: maker.id },
  }, createdAt);
  appendAudit(db, {
    userId: admin.id,
    objectType: 'bundle',
    objectId: bundle.id,
    action: 'bundle.assign',
    oldValue: { status: oldBundleStatus, makerId: null },
    newValue: { status: bundle.status, makerId: bundle.makerId },
  }, createdAt);
  appendDonationStatusNotifications(db, donation, 'donation_assigned', createdAt);
  appendWorkflowNotification(db, maker.id, 'bundle_assigned', {
    bundleId: bundle.id,
    code: bundle.code,
    totalKg: bundle.totalKg,
  }, createdAt);
  await provider.saveDatabase(db);
  return toDonationRecord(db, donation, true);
}

/**
 * Confirm a pickup by task ID through the task workflow service.
 * @param {string} taskId Pickup task UUID.
 * @param {object} details Measured weight, photo data URL, and pickup notes.
 * @returns {Promise<object>} Updated donation pickup record.
 */
export async function confirmPickup(taskId, details) {
  return taskService.confirmPickup(taskId, details);
}
