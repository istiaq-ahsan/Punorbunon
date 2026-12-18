import { format } from 'date-fns';
import {
  BUNDLE_STATUS,
  DONATION_STATUS,
  FABRIC_GRADES,
  MAKER_PROFILE_STATUS,
  ROLES,
  USER_STATUS,
} from '../lib/constants.js';
import { appendAudit } from '../state/audit.js';
import { assertTransition } from '../state/stateMachine.js';
import { appendWorkflowNotification, createWorkflowId } from '../lib/workflowRecords.js';
import { getWorkflowProvider } from '../providers/storefrontProvider.js';
import * as authService from './authService.js';
import * as donationService from './donationService.js';

async function requireRole(role, action) {
  const user = await authService.getSession();
  if (!user || user.role !== role) {
    throw new Error(`A ${role} account is required to ${action}.`);
  }
  return user;
}

function getBundleRecord(db, bundle) {
  const materialLines = db.materialLines
    .filter((line) => line.bundleId === bundle.id)
    .map((line) => ({
      ...line,
      donationArea: db.donations.find((donation) => donation.id === line.donationId)?.area ?? null,
    }));
  const maker = db.users.find((user) => user.id === bundle.makerId);
  return {
    ...bundle,
    makerName: maker?.name ?? null,
    materialLines,
  };
}

/**
 * Load picked-up donations ready for sorting and sorted donations with unassigned bundles.
 * @returns {Promise<object>} Sorting queue, active makers, fabric types, and grade choices.
 */
export async function getSortingQueue() {
  await requireRole(ROLES.ADMIN, 'view the sorting queue');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const donations = db.donations
    .filter((donation) => (
      [DONATION_STATUS.PICKED_UP, DONATION_STATUS.SORTED].includes(donation.status)
    ))
    .map((donation) => {
      const materialLines = db.materialLines.filter((line) => line.donationId === donation.id);
      const bundleIds = [...new Set(materialLines.map((line) => line.bundleId).filter(Boolean))];
      const candidateBundle = bundleIds.length === 1
        ? db.bundles.find((entry) => entry.id === bundleIds[0]) ?? null
        : null;
      const bundleLines = candidateBundle
        ? db.materialLines.filter((line) => line.bundleId === candidateBundle.id)
        : [];
      const bundle = (
        candidateBundle
        && bundleLines.length > 0
        && bundleLines.every((line) => line.donationId === donation.id)
      ) ? candidateBundle : null;
      const canSort = donation.status === DONATION_STATUS.PICKED_UP && materialLines.length === 0;
      const canCreateBundle = (
        donation.status === DONATION_STATUS.SORTED
        && materialLines.length > 0
        && materialLines.every((line) => line.bundleId === null)
      );
      return {
        ...donation,
        materialLines,
        bundle: bundle ? getBundleRecord(db, bundle) : null,
        canSort,
        canCreateBundle,
      };
    })
    .filter((donation) => donation.canSort || donation.canCreateBundle || donation.bundle)
    .sort((first, second) => first.pickupDate.localeCompare(second.pickupDate));
  const makers = db.users
    .filter((user) => (
      user.role === ROLES.SELLER
      && user.status === USER_STATUS.ACTIVE
      && db.makerProfiles.some((profile) => (
        profile.userId === user.id && profile.status === MAKER_PROFILE_STATUS.ACTIVE
      ))
    ))
    .map(({ id, name }) => ({ id, name }));

  return {
    donations,
    makers,
    fabricTypes: await provider.getFabricTypes(),
    grades: [...FABRIC_GRADES],
  };
}

/**
 * Create a coded bundle from all unbundled material lines for a sorted donation.
 * @param {string} donationId Sorted donation UUID.
 * @returns {Promise<object>} Created bundle with linked material lines.
 */
export async function create(donationId) {
  const admin = await requireRole(ROLES.ADMIN, 'create a bundle');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const donation = db.donations.find((entry) => entry.id === donationId);
  if (!donation) throw new Error('The requested donation could not be found.');
  if (donation.status !== DONATION_STATUS.SORTED) {
    throw new Error('A donation must be sorted before creating its bundle.');
  }

  const materialLines = db.materialLines.filter((line) => line.donationId === donation.id);
  if (materialLines.length === 0 || materialLines.some((line) => line.bundleId !== null)) {
    throw new Error('The donation must have unbundled material lines.');
  }
  const createdAt = new Date();
  const dateCode = format(createdAt, 'yyyyMMdd');
  let sequence = db.bundles.length + 1;
  let code = `BND-${dateCode}-${String(sequence).padStart(4, '0')}`;
  while (db.bundles.some((bundle) => bundle.code === code)) {
    sequence += 1;
    code = `BND-${dateCode}-${String(sequence).padStart(4, '0')}`;
  }

  const bundle = {
    id: createWorkflowId(),
    code,
    makerId: null,
    totalKg: Number(materialLines.reduce((total, line) => total + line.kg, 0).toFixed(2)),
    usedKg: 0,
    status: assertTransition('bundle', 'new', BUNDLE_STATUS.CREATED),
    createdAt: createdAt.toISOString(),
  };
  db.bundles.push(bundle);
  materialLines.forEach((line) => {
    line.bundleId = bundle.id;
  });
  appendAudit(db, {
    userId: admin.id,
    objectType: 'bundle',
    objectId: bundle.id,
    action: 'bundle.create',
    oldValue: null,
    newValue: {
      status: bundle.status,
      code: bundle.code,
      totalKg: bundle.totalKg,
      donationId: donation.id,
    },
  }, createdAt);
  appendWorkflowNotification(db, admin.id, 'bundle_created', {
    bundleId: bundle.id,
    code: bundle.code,
    donationId: donation.id,
  }, createdAt);
  await provider.saveDatabase(db);
  return getBundleRecord(db, bundle);
}

/**
 * Assign a created bundle and its donation to an active maker.
 * @param {string} bundleId Bundle UUID.
 * @param {string} makerId Active maker user UUID.
 * @returns {Promise<object>} Updated bundle with assigned maker and donation.
 */
export async function assign(bundleId, makerId) {
  await requireRole(ROLES.ADMIN, 'assign a bundle');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const bundle = db.bundles.find((entry) => entry.id === bundleId);
  if (!bundle) throw new Error('The requested bundle could not be found.');
  const donationIds = [...new Set(
    db.materialLines
      .filter((line) => line.bundleId === bundle.id)
      .map((line) => line.donationId),
  )];
  if (donationIds.length !== 1) {
    throw new Error('A bundle must contain material lines from one donation.');
  }

  await donationService.assign(donationIds[0], bundle.id, makerId);
  const updatedDb = await provider.getDatabase();
  const updatedBundle = updatedDb.bundles.find((entry) => entry.id === bundle.id);
  return getBundleRecord(updatedDb, updatedBundle);
}

/**
 * Load bundles assigned to the signed-in maker.
 * @returns {Promise<object[]>} Maker's assigned bundles and material lines.
 */
export async function getMakerBundles() {
  const maker = await requireRole(ROLES.SELLER, 'view maker bundles');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  return db.bundles
    .filter((bundle) => (
      bundle.makerId === maker.id && bundle.status === BUNDLE_STATUS.WITH_MAKER
    ))
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .map((bundle) => getBundleRecord(db, bundle));
}
