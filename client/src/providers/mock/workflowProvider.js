import people from '../../../data/demo/people.json';
import {
  BUNDLE_STATUS,
  DESIGN_BRIEF_STATUS,
  MATERIAL_WEIGHT_STEP_KG,
  PIECE_REVIEW_CHECKS,
  PIECE_STATUS,
} from '../../lib/constants.js';
import { readDb, writeDb } from './db.js';
import { seed } from './seed.js';

function migratePieceWorkflowFields(db) {
  let changed = false;
  const pendingStatuses = [
    PIECE_STATUS.IN_PROGRESS,
    PIECE_STATUS.SUBMITTED,
    PIECE_STATUS.REMAKE,
  ];
  const reviewedStatuses = [
    PIECE_STATUS.APPROVED,
    PIECE_STATUS.REMAKE,
    PIECE_STATUS.LISTED,
    PIECE_STATUS.SOLD,
  ];

  db.pieces.forEach((piece) => {
    if (piece.proposedKgUsed === undefined) {
      piece.proposedKgUsed = pendingStatuses.includes(piece.status)
        ? MATERIAL_WEIGHT_STEP_KG
        : null;
      changed = true;
    }
    if (piece.reviewChecklist === undefined) {
      piece.reviewChecklist = reviewedStatuses.includes(piece.status)
        ? Object.fromEntries(PIECE_REVIEW_CHECKS.map((check) => [
          check,
          piece.status !== PIECE_STATUS.REMAKE,
        ]))
        : null;
      changed = true;
    }
    if (!Array.isArray(piece.reviewHistory)) {
      piece.reviewHistory = reviewedStatuses.includes(piece.status) && piece.reviewedAt
        ? [{
          decision: piece.status === PIECE_STATUS.REMAKE ? 'rejected' : 'approved',
          note: piece.reviewNote ?? null,
          checklist: piece.reviewChecklist,
          reviewedBy: piece.reviewedBy ?? null,
          reviewedAt: piece.reviewedAt,
        }]
        : [];
      changed = true;
    }
  });
  return changed;
}

/**
 * Load the current versioned demo database for a workflow service action.
 * @returns {Promise<object>} Versioned mock database.
 */
export async function getDatabase() {
  const db = readDb();
  if (!db) return seed();
  if (migratePieceWorkflowFields(db)) writeDb(db);
  return db;
}

/**
 * Persist workflow changes to the demo database.
 * @param {object} db Updated versioned mock database.
 * @returns {Promise<object>} Persisted database.
 */
export async function saveDatabase(db) {
  return writeDb(db);
}

/**
 * Load donor and item options with settings for the public donation form.
 * @param {string|null} userId Current customer identifier, if signed in.
 * @returns {Promise<object>} Form options sourced from demo data and settings.
 */
export async function getDonationFormOptions(userId) {
  const db = await getDatabase();
  const user = userId ? db.users.find((entry) => entry.id === userId) : null;
  const address = user
    ? db.addresses.find((entry) => entry.userId === userId && entry.isDefault)
    : null;

  return {
    areas: [...db.settings.areas],
    pickupDays: [...db.settings.pickupDays],
    itemTypes: [...people.itemTypes],
    defaultDonor: user ? { name: user.name, phone: user.phone } : null,
    defaultAddress: address
      ? { line: address.line, area: address.area }
      : null,
  };
}

/**
 * Load the fabric type options used by the sorting workflow.
 * @returns {Promise<string[]>} Demo fabric types.
 */
export async function getFabricTypes() {
  return [...people.fabricTypes];
}

/**
 * Load assigned bundles and approved briefs available to a maker.
 * @param {string} makerId Seller user identifier.
 * @returns {Promise<object>} Submission options and current price-split settings.
 */
export async function getPieceSubmissionOptions(makerId) {
  const db = await getDatabase();
  const bundles = db.bundles
    .filter((bundle) => (
      bundle.makerId === makerId
      && bundle.status === BUNDLE_STATUS.WITH_MAKER
      && bundle.totalKg > bundle.usedKg
    ))
    .map((bundle) => ({
      id: bundle.id,
      code: bundle.code,
      totalKg: bundle.totalKg,
      usedKg: bundle.usedKg,
      availableKg: Number((bundle.totalKg - bundle.usedKg).toFixed(2)),
    }));

  return {
    bundles,
    briefs: db.designBriefs
      .filter((brief) => brief.status === DESIGN_BRIEF_STATUS.APPROVED)
      .map((brief) => ({ ...brief })),
    fabricTypes: [...people.fabricTypes],
    settings: { split: { ...db.settings.split } },
  };
}
