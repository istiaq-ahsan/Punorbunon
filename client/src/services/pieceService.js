import {
  BUNDLE_STATUS,
  DESIGN_BRIEF_STATUS,
  MAX_PIECE_PHOTO_BYTES,
  MIN_PIECE_PRICE_BDT,
  MATERIAL_WEIGHT_STEP_KG,
  PIECE_REVIEW_CHECKS,
  PIECE_STATUS,
  ROLES,
  USER_STATUS,
} from '../lib/constants.js';
import { getTrainerCohortIds, getTrainerMakerIds } from '../lib/cohortAccess.js';
import { appendWorkflowNotification, createWorkflowId } from '../lib/workflowRecords.js';
import { getWorkflowProvider } from '../providers/storefrontProvider.js';
import { appendAudit } from '../state/audit.js';
import { assertTransition } from '../state/stateMachine.js';
import * as authService from './authService.js';
import * as earningService from './earningService.js';

async function requireMaker(action) {
  const user = await authService.getSession();
  if (!user || user.role !== ROLES.SELLER) {
    throw new Error(`A maker account is required to ${action}.`);
  }
  return user;
}

async function requireReviewer() {
  const user = await authService.getSession();
  if (!user || ![ROLES.TRAINER, ROLES.ADMIN].includes(user.role)) {
    throw new Error('A trainer or admin account is required to review pieces.');
  }
  return user;
}

function getPieceWithRelations(db, piece) {
  const maker = db.users.find((user) => user.id === piece.makerId);
  const makerProfile = db.makerProfiles.find((profile) => profile.userId === piece.makerId);
  const brief = db.designBriefs.find((entry) => entry.id === piece.briefId);
  const bundle = db.bundles.find((entry) => entry.id === piece.bundleId);
  return {
    ...piece,
    photos: [...(piece.photos ?? [])],
    reviewHistory: [...(piece.reviewHistory ?? [])],
    makerName: maker?.name ?? null,
    makerDisplayName: makerProfile?.displayName ?? maker?.name ?? null,
    makerCohortId: makerProfile?.cohortId ?? null,
    briefTitle: brief?.title ?? null,
    briefCategory: brief?.category ?? null,
    briefSpec: brief?.spec ?? null,
    bundleCode: bundle?.code ?? null,
    bundleTotalKg: bundle?.totalKg ?? null,
    bundleUsedKg: bundle?.usedKg ?? null,
  };
}

function requirePiece(db, pieceId) {
  const piece = db.pieces.find((entry) => entry.id === pieceId);
  if (!piece) throw new Error('The requested piece could not be found.');
  return piece;
}

function requireAssignedBundle(db, makerId, bundleId) {
  const bundle = db.bundles.find((entry) => entry.id === bundleId);
  if (
    !bundle
    || bundle.makerId !== makerId
    || bundle.status !== BUNDLE_STATUS.WITH_MAKER
    || bundle.totalKg <= bundle.usedKg
  ) {
    throw new Error('Choose a fabric bundle assigned to you with material remaining.');
  }
  return bundle;
}

function requireApprovedBrief(db, briefId) {
  const brief = db.designBriefs.find((entry) => entry.id === briefId);
  if (!brief || brief.status !== DESIGN_BRIEF_STATUS.APPROVED) {
    throw new Error('Choose an approved design brief.');
  }
  return brief;
}

function validatePhotos(photos, previouslySavedPhotos = []) {
  if (!Array.isArray(photos) || photos.length === 0) {
    throw new TypeError('At least one piece photo is required.');
  }
  const totalBytes = photos.reduce((total, photo) => {
    if (
      previouslySavedPhotos.includes(photo)
      && typeof photo === 'string'
      && (photo.startsWith('/') || photo.startsWith('./'))
      && photo.includes('/demo/')
    ) {
      return total;
    }
    const match = typeof photo === 'string'
      ? photo.match(/^data:image\/(?:jpeg|png|gif|webp);base64,([A-Za-z0-9+/]+={0,2})$/)
      : null;
    if (!match || match[1].length % 4 !== 0) {
      throw new TypeError('Piece photos must be valid image data URLs.');
    }
    const encoded = match[1];
    const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0;
    return total + Math.floor((encoded.length * 3) / 4) - padding;
  }, 0);

  if (totalBytes > MAX_PIECE_PHOTO_BYTES) {
    throw new RangeError('Piece photos must total 5 MB or less.');
  }
  return [...photos];
}

function validateChecklist(checklist) {
  if (!checklist || PIECE_REVIEW_CHECKS.some((key) => typeof checklist[key] !== 'boolean')) {
    throw new TypeError('Complete the stitching, finish, material use, and brief-match checklist.');
  }
  return Object.fromEntries(PIECE_REVIEW_CHECKS.map((key) => [key, checklist[key]]));
}

function getReservedKg(db, bundleId, exceptPieceId) {
  return db.pieces
    .filter((piece) => (
      piece.id !== exceptPieceId
      && piece.bundleId === bundleId
      && [
        PIECE_STATUS.IN_PROGRESS,
        PIECE_STATUS.SUBMITTED,
        PIECE_STATUS.REMAKE,
      ].includes(piece.status)
    ))
    .reduce((total, piece) => total + (Number(piece.proposedKgUsed) || 0), 0);
}

function getTrainerReviewContext(db, trainer, piece) {
  if (trainer.role === ROLES.ADMIN) {
    return { actorRole: trainer.role };
  }
  const cohortIds = getTrainerCohortIds(db, trainer.id);
  const profile = db.makerProfiles.find((entry) => entry.userId === piece.makerId);
  if (
    !profile
    || !getTrainerMakerIds(db, trainer.id).has(piece.makerId)
    || !cohortIds.includes(profile.cohortId)
  ) {
    throw new Error('You can only review pieces made by sellers in your cohorts.');
  }
  return {
    actorRole: trainer.role,
    trainerCohortIds: cohortIds,
    pieceCohortId: profile.cohortId,
  };
}

function getTrainerIdsForMaker(db, makerId) {
  const cohortIds = new Set(
    db.cohortMembers
      .filter((member) => member.makerId === makerId)
      .map((member) => member.cohortId),
  );
  return db.cohorts
    .filter((cohort) => cohortIds.has(cohort.id))
    .map((cohort) => cohort.trainerId)
    .filter((trainerId) => db.users.some((user) => (
      user.id === trainerId && user.role === ROLES.TRAINER && user.status === USER_STATUS.ACTIVE
    )));
}

function appendReviewHistory(piece, decision, actor, checklist, note, now) {
  piece.reviewHistory = [
    ...(piece.reviewHistory ?? []),
    {
      decision,
      note,
      checklist,
      reviewedBy: actor.id,
      reviewedAt: now.toISOString(),
    },
  ];
}

/**
 * Load approved briefs and assigned bundles available for the signed-in maker.
 * @returns {Promise<object>} Submission options with current price-split settings.
 */
export async function getSubmissionOptions() {
  const maker = await requireMaker('view piece submission options');
  return getWorkflowProvider().getPieceSubmissionOptions(maker.id);
}

/**
 * Load approved design briefs for the signed-in maker.
 * @returns {Promise<object[]>} Approved briefs only.
 */
export async function getMakerBriefs() {
  await requireMaker('view design briefs');
  const db = await getWorkflowProvider().getDatabase();
  return db.designBriefs
    .filter((brief) => brief.status === DESIGN_BRIEF_STATUS.APPROVED)
    .sort((first, second) => first.title.localeCompare(second.title));
}

/**
 * Load all pieces belonging to the signed-in maker.
 * @returns {Promise<object[]>} Maker-owned pieces with bundle and brief summaries.
 */
export async function getSellerPieces() {
  const maker = await requireMaker('view pieces');
  const db = await getWorkflowProvider().getDatabase();
  return db.pieces
    .filter((piece) => piece.makerId === maker.id)
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .map((piece) => getPieceWithRelations(db, piece));
}

/**
 * Load one piece belonging to the signed-in maker.
 * @param {string} pieceId Piece UUID.
 * @returns {Promise<object|null>} Owned piece or null when unavailable.
 */
export async function getSellerPiece(pieceId) {
  const maker = await requireMaker('view piece details');
  const db = await getWorkflowProvider().getDatabase();
  const piece = db.pieces.find((entry) => entry.id === pieceId && entry.makerId === maker.id);
  return piece ? getPieceWithRelations(db, piece) : null;
}

/**
 * Start work on an approved brief using the maker's assigned bundle.
 * @param {{pieceId?: string, bundleId?: string, briefId?: string}} selection Existing briefed piece or a new selection.
 * @returns {Promise<object>} Started piece record.
 */
export async function start(selection = {}) {
  const maker = await requireMaker('start a piece');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const now = new Date();
  let piece;

  if (selection.pieceId) {
    piece = requirePiece(db, selection.pieceId);
    if (piece.makerId !== maker.id) {
      throw new Error('You can only start your own piece.');
    }
    if (piece.status !== PIECE_STATUS.BRIEFED) {
      throw new Error('Only a briefed piece can be started.');
    }
    requireAssignedBundle(db, maker.id, piece.bundleId);
    requireApprovedBrief(db, piece.briefId);
  } else {
    const bundle = requireAssignedBundle(db, maker.id, selection.bundleId);
    requireApprovedBrief(db, selection.briefId);
    piece = {
      id: createWorkflowId(),
      makerId: maker.id,
      bundleId: bundle.id,
      briefId: selection.briefId,
      title: '',
      story: '',
      materials: '',
      kgUsed: 0,
      proposedKgUsed: null,
      photos: [],
      proposedPrice: 0,
      status: PIECE_STATUS.BRIEFED,
      reviewedBy: null,
      reviewNote: null,
      reviewChecklist: null,
      reviewHistory: [],
      reviewedAt: null,
      createdAt: now.toISOString(),
    };
    db.pieces.push(piece);
  }

  const oldStatus = piece.status;
  piece.status = assertTransition('piece', oldStatus, PIECE_STATUS.IN_PROGRESS);
  appendAudit(db, {
    userId: maker.id,
    objectType: 'piece',
    objectId: piece.id,
    action: 'piece.start',
    oldValue: { status: oldStatus },
    newValue: { status: piece.status, bundleId: piece.bundleId, briefId: piece.briefId },
  }, now);
  getTrainerIdsForMaker(db, maker.id).forEach((trainerId) => {
    appendWorkflowNotification(db, trainerId, 'piece_started', {
      pieceId: piece.id,
      makerId: maker.id,
      title: piece.title,
    }, now);
  });
  await provider.saveDatabase(db);
  return getPieceWithRelations(db, piece);
}

/**
 * Submit a maker-owned in-progress piece for trainer review.
 * @param {string} pieceId Piece UUID.
 * @param {object} details Piece photos, story, materials, proposed kg, and price.
 * @returns {Promise<object>} Submitted piece record.
 */
export async function submit(pieceId, details) {
  const maker = await requireMaker('submit a piece');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const piece = requirePiece(db, pieceId);
  if (piece.makerId !== maker.id) throw new Error('You can only submit your own piece.');
  if (piece.status !== PIECE_STATUS.IN_PROGRESS) {
    throw new Error('Only an in-progress piece can be submitted.');
  }

  const title = typeof details?.title === 'string' ? details.title.trim() : '';
  const story = typeof details?.story === 'string' ? details.story.trim() : '';
  const materials = typeof details?.materials === 'string' ? details.materials.trim() : '';
  const proposedKgUsed = Number(details?.kgUsed);
  const proposedPrice = Number(details?.proposedPrice);
  const photos = validatePhotos(details?.photos, piece.photos);
  const bundle = requireAssignedBundle(db, maker.id, piece.bundleId);
  requireApprovedBrief(db, piece.briefId);

  if (!title || !story || !materials) {
    throw new TypeError('A piece title, story, and material description are required.');
  }
  if (
    !Number.isFinite(proposedKgUsed)
    || proposedKgUsed <= 0
    || Math.abs(proposedKgUsed / MATERIAL_WEIGHT_STEP_KG - Math.round(proposedKgUsed / MATERIAL_WEIGHT_STEP_KG)) > 1e-8
  ) {
    throw new TypeError(`Material use must be a positive multiple of ${MATERIAL_WEIGHT_STEP_KG} kg.`);
  }
  if (!Number.isInteger(proposedPrice) || proposedPrice < MIN_PIECE_PRICE_BDT) {
    throw new TypeError('The proposed price must be a positive whole-BDT amount.');
  }
  const remainingKg = bundle.totalKg - bundle.usedKg - getReservedKg(db, bundle.id, piece.id);
  if (proposedKgUsed > remainingKg) {
    throw new RangeError('The piece uses more fabric than remains available in this bundle.');
  }

  const now = new Date();
  const oldStatus = piece.status;
  piece.title = title;
  piece.story = story;
  piece.materials = materials;
  piece.proposedKgUsed = Number(proposedKgUsed.toFixed(2));
  piece.kgUsed = 0;
  piece.photos = photos;
  piece.proposedPrice = proposedPrice;
  piece.status = assertTransition('piece', oldStatus, PIECE_STATUS.SUBMITTED);
  piece.updatedAt = now.toISOString();

  appendAudit(db, {
    userId: maker.id,
    objectType: 'piece',
    objectId: piece.id,
    action: 'piece.submit',
    oldValue: { status: oldStatus },
    newValue: {
      status: piece.status,
      proposedKgUsed: piece.proposedKgUsed,
      proposedPrice: piece.proposedPrice,
    },
  }, now);

  const trainerIds = getTrainerIdsForMaker(db, maker.id);
  if (trainerIds.length === 0) {
    throw new Error('Your cohort does not have an active trainer to review this piece.');
  }
  trainerIds.forEach((trainerId) => {
    appendWorkflowNotification(db, trainerId, 'piece_submitted', {
      pieceId: piece.id,
      makerId: maker.id,
      title: piece.title,
    }, now);
  });
  await provider.saveDatabase(db);
  return getPieceWithRelations(db, piece);
}

/**
 * Load submitted pieces made by sellers in the signed-in trainer's cohorts.
 * @returns {Promise<object[]>} Authorized review queue.
 */
export async function getTrainerReviewQueue() {
  const trainer = await requireReviewer();
  const db = await getWorkflowProvider().getDatabase();
  if (trainer.role !== ROLES.TRAINER) {
    throw new Error('A trainer account is required to view the review queue.');
  }
  const makerIds = getTrainerMakerIds(db, trainer.id);
  return db.pieces
    .filter((piece) => (
      piece.status === PIECE_STATUS.SUBMITTED && makerIds.has(piece.makerId)
    ))
    .sort((first, second) => first.createdAt.localeCompare(second.createdAt))
    .map((piece) => getPieceWithRelations(db, piece));
}

/**
 * Load a submitted piece for an authorized trainer or admin reviewer.
 * @param {string} pieceId Piece UUID.
 * @returns {Promise<object|null>} Authorized submitted piece or null.
 */
export async function getTrainerReview(pieceId) {
  const actor = await requireReviewer();
  const db = await getWorkflowProvider().getDatabase();
  const piece = db.pieces.find((entry) => (
    entry.id === pieceId && entry.status === PIECE_STATUS.SUBMITTED
  ));
  if (!piece) return null;
  getTrainerReviewContext(db, actor, piece);
  return getPieceWithRelations(db, piece);
}

/**
 * Approve a submitted piece, accrue maker earnings, and record material use.
 * @param {string} pieceId Piece UUID.
 * @param {object} checklist Review checklist; every item must pass.
 * @returns {Promise<object>} Approved piece and its accrued earning.
 */
export async function approve(pieceId, checklist) {
  const actor = await requireReviewer();
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const piece = requirePiece(db, pieceId);
  const context = getTrainerReviewContext(db, actor, piece);
  const status = assertTransition('piece', piece.status, PIECE_STATUS.APPROVED, context);
  const completedChecklist = validateChecklist(checklist);
  if (PIECE_REVIEW_CHECKS.some((key) => !completedChecklist[key])) {
    throw new Error('All review checks must pass before approving a piece.');
  }
  const bundle = db.bundles.find((entry) => entry.id === piece.bundleId);
  const materialKg = Number(piece.proposedKgUsed);
  if (
    !bundle
    || bundle.makerId !== piece.makerId
    || bundle.status !== BUNDLE_STATUS.WITH_MAKER
    || !Number.isFinite(materialKg)
    || materialKg <= 0
  ) {
    throw new Error('The piece does not have an assigned bundle with valid material use.');
  }
  const remainingKg = bundle.totalKg - bundle.usedKg - getReservedKg(db, bundle.id, piece.id);
  if (materialKg > remainingKg) {
    throw new RangeError('The piece uses more fabric than remains available in this bundle.');
  }

  const now = new Date();
  const oldPieceStatus = piece.status;
  const oldBundle = { status: bundle.status, usedKg: bundle.usedKg };
  piece.status = status;
  piece.kgUsed = materialKg;
  piece.reviewedBy = actor.id;
  piece.reviewedAt = now.toISOString();
  piece.reviewChecklist = completedChecklist;
  piece.reviewNote = null;
  piece.updatedAt = now.toISOString();
  appendReviewHistory(piece, 'approved', actor, completedChecklist, null, now);
  bundle.usedKg = Number((bundle.usedKg + materialKg).toFixed(2));
  if (bundle.usedKg >= bundle.totalKg) {
    bundle.status = assertTransition(
      'bundle',
      bundle.status,
      BUNDLE_STATUS.CONSUMED,
    );
  }

  appendAudit(db, {
    userId: actor.id,
    objectType: 'piece',
    objectId: piece.id,
    action: 'piece.approve',
    oldValue: { status: oldPieceStatus },
    newValue: { status: piece.status, reviewedBy: actor.id, kgUsed: piece.kgUsed },
  }, now);
  appendAudit(db, {
    userId: actor.id,
    objectType: 'bundle',
    objectId: bundle.id,
    action: bundle.status === BUNDLE_STATUS.CONSUMED ? 'bundle.consume' : 'bundle.use',
    oldValue: oldBundle,
    newValue: { status: bundle.status, usedKg: bundle.usedKg },
  }, now);
  const earning = await earningService.accrue(piece.id, { db, now });
  appendWorkflowNotification(db, piece.makerId, 'piece_approved', {
    pieceId: piece.id,
    title: piece.title,
    earningId: earning.id,
  }, now);
  await provider.saveDatabase(db);
  return { ...getPieceWithRelations(db, piece), earning };
}

/**
 * Reject a submitted piece and preserve the trainer's required remake note.
 * @param {string} pieceId Piece UUID.
 * @param {string} note Required feedback for the maker.
 * @param {object} checklist Review checklist values.
 * @returns {Promise<object>} Piece moved to remake.
 */
export async function reject(pieceId, note, checklist) {
  const actor = await requireReviewer();
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const piece = requirePiece(db, pieceId);
  const context = getTrainerReviewContext(db, actor, piece);
  const status = assertTransition('piece', piece.status, PIECE_STATUS.REMAKE, context);
  const reason = typeof note === 'string' ? note.trim() : '';
  if (!reason) throw new TypeError('A rejection note is required.');
  const completedChecklist = validateChecklist(checklist);
  const now = new Date();
  const oldStatus = piece.status;
  piece.status = status;
  piece.reviewedBy = actor.id;
  piece.reviewedAt = now.toISOString();
  piece.reviewChecklist = completedChecklist;
  piece.reviewNote = reason;
  piece.updatedAt = now.toISOString();
  appendReviewHistory(piece, 'rejected', actor, completedChecklist, reason, now);
  appendAudit(db, {
    userId: actor.id,
    objectType: 'piece',
    objectId: piece.id,
    action: 'piece.reject',
    oldValue: { status: oldStatus },
    newValue: { status: piece.status, reviewedBy: actor.id, note: reason },
  }, now);
  appendWorkflowNotification(db, piece.makerId, 'piece_rejected', {
    pieceId: piece.id,
    title: piece.title,
    note: reason,
  }, now);
  await provider.saveDatabase(db);
  return getPieceWithRelations(db, piece);
}

/**
 * Restart a remake piece while retaining its previous review notes.
 * @param {string} pieceId Piece UUID.
 * @returns {Promise<object>} Piece moved back to in-progress.
 */
export async function restart(pieceId) {
  const maker = await requireMaker('restart a piece');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const piece = requirePiece(db, pieceId);
  if (piece.makerId !== maker.id) throw new Error('You can only restart your own piece.');
  requireAssignedBundle(db, maker.id, piece.bundleId);
  requireApprovedBrief(db, piece.briefId);
  const oldStatus = piece.status;
  piece.status = assertTransition('piece', oldStatus, PIECE_STATUS.IN_PROGRESS);
  const now = new Date();
  piece.updatedAt = now.toISOString();
  appendAudit(db, {
    userId: maker.id,
    objectType: 'piece',
    objectId: piece.id,
    action: 'piece.restart',
    oldValue: { status: oldStatus },
    newValue: { status: piece.status, previousReviewNote: piece.reviewNote },
  }, now);
  getTrainerIdsForMaker(db, maker.id).forEach((trainerId) => {
    appendWorkflowNotification(db, trainerId, 'piece_restarted', {
      pieceId: piece.id,
      makerId: maker.id,
      title: piece.title,
    }, now);
  });
  await provider.saveDatabase(db);
  return getPieceWithRelations(db, piece);
}
