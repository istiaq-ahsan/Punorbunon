import {
  EARNING_STATUS,
  PAYOUT_STATUS,
  ROLES,
} from '../lib/constants.js';
import * as authService from './authService.js';
import { getWorkflowProvider } from '../providers/storefrontProvider.js';
import { appendAudit } from '../state/audit.js';
import { assertEarningMutable, assertTransition } from '../state/stateMachine.js';
import {
  appendWorkflowNotification,
  createWorkflowId,
} from '../lib/workflowRecords.js';

/**
 * Require an administrator for payout management actions.
 * @returns {Promise<object>} Signed-in administrator profile.
 */
async function requireAdmin() {
  const admin = await authService.getSession();
  if (!admin || admin.role !== ROLES.ADMIN) {
    throw new Error('An admin account is required to manage payouts.');
  }
  return admin;
}

function getPayoutLines(db, payoutId) {
  return db.earnings.filter((earning) => earning.payoutId === payoutId);
}

function getPayoutSummary(db, payout) {
  const user = db.users.find((entry) => entry.id === payout.makerId);
  const profile = db.makerProfiles.find((entry) => entry.userId === payout.makerId);
  return {
    ...payout,
    makerName: profile?.displayName ?? user?.name ?? '',
    earningCount: getPayoutLines(db, payout.id).length,
  };
}

/**
 * Load payout batches and unbatched accrued balances for the admin workspace.
 * @returns {Promise<object>} Payouts and accrued balances grouped by maker.
 */
export async function getAdminPayouts() {
  await requireAdmin();
  const db = await getWorkflowProvider().getDatabase();
  const accruedByMaker = new Map();
  db.earnings
    .filter((earning) => earning.status === EARNING_STATUS.ACCRUED)
    .forEach((earning) => {
      const current = accruedByMaker.get(earning.makerId) ?? {
        makerId: earning.makerId,
        amount: 0,
        earningCount: 0,
      };
      current.amount += earning.amount;
      current.earningCount += 1;
      accruedByMaker.set(earning.makerId, current);
    });

  return {
    payouts: [...db.payouts]
      .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
      .map((payout) => getPayoutSummary(db, payout)),
    accruedByMaker: [...accruedByMaker.values()].map((balance) => {
      const user = db.users.find((entry) => entry.id === balance.makerId);
      const profile = db.makerProfiles.find((entry) => entry.userId === balance.makerId);
      return { ...balance, makerName: profile?.displayName ?? user?.name ?? '' };
    }),
  };
}

/**
 * Build one draft batch per maker with a positive net accrued balance.
 * Reversal lines are included so they offset future payouts; non-positive balances are skipped.
 * @returns {Promise<object>} Created draft batches and skipped non-positive maker balances.
 */
export async function buildDraftBatch() {
  const admin = await requireAdmin();
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const grouped = new Map();

  db.earnings
    .filter((earning) => earning.status === EARNING_STATUS.ACCRUED)
    .forEach((earning) => {
      if (!Number.isInteger(earning.amount)) {
        throw new TypeError('Earning amounts must be integer BDT values.');
      }
      const lines = grouped.get(earning.makerId) ?? [];
      lines.push(earning);
      grouped.set(earning.makerId, lines);
    });

  const createdAt = new Date();
  const batches = [];
  const skipped = [];
  grouped.forEach((lines, makerId) => {
    const amount = lines.reduce((total, earning) => total + earning.amount, 0);
    const profile = db.makerProfiles.find((entry) => entry.userId === makerId);
    const user = db.users.find((entry) => entry.id === makerId);
    const makerName = profile?.displayName ?? user?.name ?? '';
    if (amount <= 0) {
      skipped.push({ makerId, makerName, amount });
      return;
    }

    const payout = {
      id: createWorkflowId(),
      makerId,
      amount,
      method: profile?.payoutMethod ?? null,
      reference: null,
      status: PAYOUT_STATUS.DRAFT,
      paidAt: null,
      createdAt: createdAt.toISOString(),
    };
    lines.forEach((earning) => {
      const oldValue = { status: earning.status, payoutId: earning.payoutId };
      earning.status = assertTransition(
        'earning',
        earning.status,
        EARNING_STATUS.APPROVED,
      );
      earning.payoutId = payout.id;
      appendAudit(db, {
        userId: admin.id,
        objectType: 'earning',
        objectId: earning.id,
        action: 'earning.approve',
        oldValue,
        newValue: { status: earning.status, payoutId: earning.payoutId },
      }, createdAt);
    });
    db.payouts.push(payout);
    appendAudit(db, {
      userId: admin.id,
      objectType: 'payout',
      objectId: payout.id,
      action: 'payout.buildDraft',
      oldValue: null,
      newValue: { makerId, amount, status: payout.status },
    }, createdAt);
    batches.push(getPayoutSummary(db, payout));
  });

  await provider.saveDatabase(db);
  return { batches, skipped };
}

/**
 * Approve a draft payout after validating its linked earning lines and total.
 * @param {string} payoutId Draft payout identifier.
 * @returns {Promise<object>} Approved payout batch.
 */
export async function approve(payoutId) {
  const admin = await requireAdmin();
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const payout = db.payouts.find((entry) => entry.id === payoutId);
  if (!payout) throw new Error('The requested payout could not be found.');

  const lines = getPayoutLines(db, payout.id);
  const amount = lines.reduce((total, earning) => total + earning.amount, 0);
  if (
    lines.length === 0
    || lines.some((earning) => earning.status !== EARNING_STATUS.APPROVED)
    || amount !== payout.amount
  ) {
    throw new Error('The payout batch does not match its approved earning lines.');
  }

  const oldStatus = payout.status;
  payout.status = assertTransition('payout', payout.status, PAYOUT_STATUS.APPROVED);
  appendAudit(db, {
    userId: admin.id,
    objectType: 'payout',
    objectId: payout.id,
    action: 'payout.approve',
    oldValue: { status: oldStatus },
    newValue: { status: payout.status },
  });
  await provider.saveDatabase(db);
  return getPayoutSummary(db, payout);
}

/**
 * Mark an approved payout paid and transition every linked earning to immutable paid status.
 * @param {string} payoutId Approved payout identifier.
 * @param {string} [reference] Optional mock payment reference.
 * @returns {Promise<object>} Paid payout with its persisted mock reference.
 */
export async function markPaid(payoutId, reference) {
  const admin = await requireAdmin();
  if (reference !== undefined && (typeof reference !== 'string' || !reference.trim())) {
    throw new TypeError('A payout payment reference must be a non-empty string.');
  }

  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const payout = db.payouts.find((entry) => entry.id === payoutId);
  if (!payout) throw new Error('The requested payout could not be found.');
  const lines = getPayoutLines(db, payout.id);
  const amount = lines.reduce((total, earning) => total + earning.amount, 0);
  if (
    lines.length === 0
    || lines.some((earning) => earning.status !== EARNING_STATUS.APPROVED)
    || amount !== payout.amount
  ) {
    throw new Error('The payout batch does not match its approved earning lines.');
  }

  const paidAt = new Date();
  const oldStatus = payout.status;
  payout.status = assertTransition('payout', payout.status, PAYOUT_STATUS.PAID);
  payout.reference = reference?.trim()
    ?? `DEMO-${createWorkflowId().slice(0, 8).toUpperCase()}`;
  payout.paidAt = paidAt.toISOString();
  lines.forEach((earning) => {
    const oldValue = { status: earning.status };
    earning.status = assertTransition('earning', earning.status, EARNING_STATUS.PAID);
    appendAudit(db, {
      userId: admin.id,
      objectType: 'earning',
      objectId: earning.id,
      action: 'earning.pay',
      oldValue,
      newValue: { status: earning.status, payoutId: payout.id },
    }, paidAt);
  });
  appendAudit(db, {
    userId: admin.id,
    objectType: 'payout',
    objectId: payout.id,
    action: 'payout.pay',
    oldValue: { status: oldStatus },
    newValue: {
      status: payout.status,
      amount: payout.amount,
      reference: payout.reference,
    },
  }, paidAt);
  appendWorkflowNotification(db, payout.makerId, 'payout_paid', {
    payoutId: payout.id,
    amount: payout.amount,
    reference: payout.reference,
  }, paidAt);
  await provider.saveDatabase(db);
  return getPayoutSummary(db, payout);
}

/**
 * Edit an unbatched accrued earning amount; paid or batched lines cannot be edited.
 * @param {string} earningId Earning identifier.
 * @param {{amount: number}} changes Updated integer BDT amount.
 * @returns {Promise<object>} Updated earning line.
 */
export async function editEarning(earningId, changes) {
  const admin = await requireAdmin();
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const earning = db.earnings.find((entry) => entry.id === earningId);
  assertEarningMutable(earning, 'edit');
  if (
    earning.kind !== 'earning'
    || earning.status !== EARNING_STATUS.ACCRUED
    || earning.payoutId
  ) {
    throw new Error('Only unbatched accrued earnings can be edited.');
  }
  if (!Number.isInteger(changes?.amount) || changes.amount < 0) {
    throw new TypeError('Earning amount must be non-negative integer BDT.');
  }
  const oldAmount = earning.amount;
  earning.amount = changes.amount;
  appendAudit(db, {
    userId: admin.id,
    objectType: 'earning',
    objectId: earning.id,
    action: 'earning.edit',
    oldValue: { amount: oldAmount },
    newValue: { amount: earning.amount },
  });
  await provider.saveDatabase(db);
  return earning;
}

/**
 * Hold an unbatched earning with a required reason.
 * @param {string} earningId Earning identifier.
 * @param {string} reason Explanation for the hold.
 * @returns {Promise<object>} Updated held earning.
 */
export async function holdEarning(earningId, reason) {
  const admin = await requireAdmin();
  if (typeof reason !== 'string' || !reason.trim()) {
    throw new TypeError('A reason is required to hold an earning.');
  }
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const earning = db.earnings.find((entry) => entry.id === earningId);
  if (!earning) throw new Error('The requested earning could not be found.');
  const oldStatus = earning.status;
  const nextStatus = assertTransition('earning', earning.status, EARNING_STATUS.HELD);
  if (earning.payoutId) {
    throw new Error('An earning already included in a payout batch cannot be held.');
  }
  earning.status = nextStatus;
  earning.holdReason = reason.trim();
  appendAudit(db, {
    userId: admin.id,
    objectType: 'earning',
    objectId: earning.id,
    action: 'earning.hold',
    oldValue: { status: oldStatus },
    newValue: { status: earning.status, reason: earning.holdReason },
  });
  await provider.saveDatabase(db);
  return earning;
}

/**
 * Delete an unbatched accrued earning; paid earnings are immutable.
 * @param {string} earningId Earning identifier.
 * @returns {Promise<object>} Deleted earning record for the API-shaped response.
 */
export async function deleteEarning(earningId) {
  const admin = await requireAdmin();
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const earning = db.earnings.find((entry) => entry.id === earningId);
  assertEarningMutable(earning, 'delete');
  if (
    earning.kind !== 'earning'
    || earning.status !== EARNING_STATUS.ACCRUED
    || earning.payoutId
  ) {
    throw new Error('Only unbatched accrued earnings can be deleted.');
  }
  const index = db.earnings.findIndex((entry) => entry.id === earning.id);
  db.earnings.splice(index, 1);
  appendAudit(db, {
    userId: admin.id,
    objectType: 'earning',
    objectId: earning.id,
    action: 'earning.delete',
    oldValue: earning,
    newValue: null,
  });
  await provider.saveDatabase(db);
  return earning;
}
