import { addDays, addMonths, isSameMonth, startOfDay } from 'date-fns';
import {
  EARNING_STATUS,
  PIECE_STATUS,
  ROLES,
} from '../lib/constants.js';
import { getTrainerMakerIds } from '../lib/cohortAccess.js';
import { priceSplit } from '../lib/priceSplit.js';
import { getWorkflowProvider } from '../providers/storefrontProvider.js';
import { appendAudit } from '../state/audit.js';
import { assertTransition } from '../state/stateMachine.js';
import { appendWorkflowNotification, createWorkflowId } from '../lib/workflowRecords.js';
import * as authService from './authService.js';

async function requireSeller() {
  const user = await authService.getSession();
  if (!user || user.role !== ROLES.SELLER) {
    throw new Error('A maker account is required to view maker earnings.');
  }
  return user;
}

async function requireReviewer(db, piece) {
  const actor = await authService.getSession();
  if (!actor || ![ROLES.TRAINER, ROLES.ADMIN].includes(actor.role)) {
    throw new Error('A trainer or admin account is required to accrue piece earnings.');
  }
  if (actor.role === ROLES.TRAINER && !getTrainerMakerIds(db, actor.id).has(piece.makerId)) {
    throw new Error('A trainer can only accrue earnings for a maker in her cohorts.');
  }
  return actor;
}

function getMakerLines(db, makerId) {
  return db.earnings
    .filter((earning) => earning.makerId === makerId)
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .map((earning) => {
      const piece = db.pieces.find((entry) => entry.id === earning.pieceId);
      return {
        ...earning,
        pieceTitle: piece?.title ?? null,
      };
    });
}

function getNextPayDay(cadence, now) {
  const start = startOfDay(now);
  if (cadence === 'weekly') return addDays(start, 7).toISOString();
  if (cadence === 'monthly') return addMonths(start, 1).toISOString();
  throw new Error(`Unsupported payout cadence: ${cadence}.`);
}

/**
 * Create the accrued earning for a piece already approved by an authorized reviewer.
 * When a database is supplied, changes remain in memory for the caller's atomic save.
 * @param {string} pieceId Approved piece identifier.
 * @param {{db?: object, now?: Date}} [options] Internal database and timestamp options.
 * @returns {Promise<object>} Newly accrued earning line.
 */
export async function accrue(pieceId, { db: providedDb, now = new Date() } = {}) {
  const provider = getWorkflowProvider();
  const db = providedDb ?? await provider.getDatabase();
  const piece = db.pieces.find((entry) => entry.id === pieceId);
  if (!piece || piece.status !== PIECE_STATUS.APPROVED) {
    throw new Error('Only an approved piece can accrue an earning.');
  }
  const actor = await requireReviewer(db, piece);
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError('Earning timestamp must be a valid Date.');
  }
  if (db.earnings.some((earning) => (
    earning.pieceId === piece.id && earning.kind === 'earning'
  ))) {
    throw new Error('An earning already exists for this piece.');
  }

  const status = assertTransition('earning', 'new', EARNING_STATUS.ACCRUED);
  const amount = priceSplit(piece.proposedPrice, db.settings).makerPay;
  const earning = {
    id: createWorkflowId(),
    makerId: piece.makerId,
    pieceId: piece.id,
    amount,
    status,
    payoutId: null,
    kind: 'earning',
    createdAt: now.toISOString(),
  };
  db.earnings.push(earning);
  appendAudit(db, {
    userId: actor.id,
    objectType: 'earning',
    objectId: earning.id,
    action: 'earning.accrue',
    oldValue: null,
    newValue: { makerId: earning.makerId, pieceId: earning.pieceId, amount, status },
  }, now);
  appendWorkflowNotification(db, earning.makerId, 'earning_accrued', {
    earningId: earning.id,
    pieceId: piece.id,
    amount,
  }, now);

  if (!providedDb) await provider.saveDatabase(db);
  return earning;
}

/**
 * Load the signed-in maker's earning ledger and payout history.
 * @returns {Promise<object>} Earning lines and payouts belonging to the maker.
 */
export async function getMakerLedger() {
  const maker = await requireSeller();
  const db = await getWorkflowProvider().getDatabase();
  return {
    lines: getMakerLines(db, maker.id),
    payouts: db.payouts
      .filter((payout) => payout.makerId === maker.id)
      .sort((first, second) => second.createdAt.localeCompare(first.createdAt)),
  };
}

/**
 * Compute maker dashboard earnings and rating from persisted earning and review lines.
 * @returns {Promise<object>} Computed totals, rating, and next pay date.
 */
export async function getMakerDashboard() {
  const maker = await requireSeller();
  const db = await getWorkflowProvider().getDatabase();
  const lines = db.earnings.filter((earning) => earning.makerId === maker.id);
  const now = new Date();
  const productIds = new Set(
    db.products
      .filter((product) => db.pieces.some((piece) => (
        piece.id === product.pieceId && piece.makerId === maker.id
      )))
      .map((product) => product.id),
  );
  const orderItemIds = new Set(
    db.orderItems
      .filter((item) => productIds.has(item.productId))
      .map((item) => item.id),
  );
  const ratings = db.reviews
    .filter((review) => orderItemIds.has(review.orderItemId))
    .map((review) => review.rating);
  const earnedThisMonth = lines
    .filter((earning) => isSameMonth(new Date(earning.createdAt), now))
    .reduce((total, earning) => total + earning.amount, 0);

  return {
    totalEarnings: lines.reduce((total, earning) => total + earning.amount, 0),
    thisMonth: earnedThisMonth,
    accruedEarnings: lines
      .filter((earning) => earning.status === EARNING_STATUS.ACCRUED)
      .reduce((total, earning) => total + earning.amount, 0),
    paidEarnings: lines
      .filter((earning) => earning.status === EARNING_STATUS.PAID)
      .reduce((total, earning) => total + earning.amount, 0),
    averageRating: ratings.length
      ? Number((ratings.reduce((total, rating) => total + rating, 0) / ratings.length).toFixed(1))
      : null,
    ratingCount: ratings.length,
    nextPayDay: getNextPayDay(db.settings.payoutCadence, now),
  };
}
