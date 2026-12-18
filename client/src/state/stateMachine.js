import {
  BUNDLE_STATUS,
  DONATION_STATUS,
  EARNING_STATUS,
  MAKER_PROFILE_STATUS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  PIECE_STATUS,
  PAYOUT_STATUS,
  ROLES,
  TASK_STATUS,
} from '../lib/constants.js';

const freezeTransitions = (transitions) => Object.freeze(
  Object.fromEntries(
    Object.entries(transitions).map(([status, nextStatuses]) => [
      status,
      Object.freeze(nextStatuses),
    ]),
  ),
);

export const TRANSITIONS = Object.freeze({
  donation: freezeTransitions({
    new: [DONATION_STATUS.SUBMITTED],
    [DONATION_STATUS.SUBMITTED]: [DONATION_STATUS.SCHEDULED, DONATION_STATUS.REJECTED],
    [DONATION_STATUS.SCHEDULED]: [DONATION_STATUS.PICKED_UP, DONATION_STATUS.REJECTED],
    [DONATION_STATUS.PICKED_UP]: [DONATION_STATUS.SORTED],
    [DONATION_STATUS.SORTED]: [DONATION_STATUS.ASSIGNED],
  }),
  bundle: freezeTransitions({
    new: [BUNDLE_STATUS.CREATED],
    [BUNDLE_STATUS.CREATED]: [BUNDLE_STATUS.WITH_MAKER],
    [BUNDLE_STATUS.WITH_MAKER]: [BUNDLE_STATUS.CONSUMED],
  }),
  piece: freezeTransitions({
    [PIECE_STATUS.BRIEFED]: [PIECE_STATUS.IN_PROGRESS],
    [PIECE_STATUS.IN_PROGRESS]: [PIECE_STATUS.SUBMITTED],
    [PIECE_STATUS.SUBMITTED]: [PIECE_STATUS.APPROVED, PIECE_STATUS.REMAKE],
    [PIECE_STATUS.REMAKE]: [PIECE_STATUS.IN_PROGRESS],
    [PIECE_STATUS.APPROVED]: [PIECE_STATUS.LISTED],
    [PIECE_STATUS.LISTED]: [PIECE_STATUS.SOLD],
  }),
  order: freezeTransitions({
    new: [ORDER_STATUS.PLACED],
    [ORDER_STATUS.PLACED]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PACKED, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.PACKED]: [ORDER_STATUS.OUT_FOR_DELIVERY],
    [ORDER_STATUS.OUT_FOR_DELIVERY]: [ORDER_STATUS.DELIVERED, ORDER_STATUS.FAILED],
    [ORDER_STATUS.FAILED]: [ORDER_STATUS.CONFIRMED],
    [ORDER_STATUS.DELIVERED]: [ORDER_STATUS.RETURNED],
  }),
  payment: freezeTransitions({
    [PAYMENT_STATUS.PENDING]: [PAYMENT_STATUS.PAID, PAYMENT_STATUS.FAILED],
    [PAYMENT_STATUS.PAID]: [PAYMENT_STATUS.REFUNDED],
  }),
  earning: freezeTransitions({
    new: [EARNING_STATUS.ACCRUED],
    [EARNING_STATUS.ACCRUED]: [EARNING_STATUS.APPROVED, EARNING_STATUS.HELD],
    [EARNING_STATUS.APPROVED]: [EARNING_STATUS.PAID, EARNING_STATUS.HELD],
    [EARNING_STATUS.HELD]: [EARNING_STATUS.ACCRUED],
  }),
  payout: freezeTransitions({
    [PAYOUT_STATUS.DRAFT]: [PAYOUT_STATUS.APPROVED],
    [PAYOUT_STATUS.APPROVED]: [PAYOUT_STATUS.PAID],
  }),
  task: freezeTransitions({
    [TASK_STATUS.ASSIGNED]: [TASK_STATUS.IN_PROGRESS],
    [TASK_STATUS.IN_PROGRESS]: [TASK_STATUS.DONE, TASK_STATUS.FAILED],
    [TASK_STATUS.FAILED]: [TASK_STATUS.ASSIGNED],
  }),
  makerProfile: freezeTransitions({
    [MAKER_PROFILE_STATUS.APPLICANT]: [MAKER_PROFILE_STATUS.SAMPLE_PASSED],
    [MAKER_PROFILE_STATUS.SAMPLE_PASSED]: [MAKER_PROFILE_STATUS.ACTIVE],
    [MAKER_PROFILE_STATUS.ACTIVE]: [MAKER_PROFILE_STATUS.INACTIVE],
    [MAKER_PROFILE_STATUS.INACTIVE]: [MAKER_PROFILE_STATUS.ACTIVE],
  }),
});

function hasApprovalPermission(context) {
  if (context.actorRole === ROLES.SELLER) {
    return false;
  }

  if (context.actorRole === ROLES.TRAINER) {
    return Array.isArray(context.trainerCohortIds)
      && context.trainerCohortIds.includes(context.pieceCohortId);
  }

  return true;
}

/**
 * Check whether a record can move between two statuses.
 * When approving a piece, optional actor context also enforces the PRD cohort rules.
 * @param {string} entity State machine name.
 * @param {string} from Current status.
 * @param {string} to Requested status.
 * @param {object} [context] Approval actorRole, trainerCohortIds, and pieceCohortId.
 * @returns {boolean} Whether the transition is permitted.
 */
export function canTransition(entity, from, to, context = {}) {
  const allowed = TRANSITIONS[entity]?.[from]?.includes(to) ?? false;
  if (!allowed) {
    return false;
  }

  if (entity === 'piece' && to === PIECE_STATUS.APPROVED) {
    return hasApprovalPermission(context);
  }

  return true;
}

/**
 * Assert a status transition, throwing when it is forbidden.
 * @param {string} entity State machine name.
 * @param {string} from Current status.
 * @param {string} to Requested status.
 * @param {object} [context] Approval actorRole, trainerCohortIds, and pieceCohortId.
 * @returns {string} The accepted destination status.
 */
export function assertTransition(entity, from, to, context = {}) {
  if (!canTransition(entity, from, to, context)) {
    throw new Error(`Forbidden ${entity} transition: ${from} -> ${to}.`);
  }

  return to;
}

/**
 * Prevent edits and deletion of earnings that have already been paid.
 * @param {object} earning Earning record with a status field.
 * @param {'edit'|'delete'} action Requested mutation.
 * @returns {true} Whether the mutation may proceed.
 */
export function assertEarningMutable(earning, action) {
  if (!earning || !Object.values(EARNING_STATUS).includes(earning.status)) {
    throw new TypeError('A valid earning record is required.');
  }
  if (action !== 'edit' && action !== 'delete') {
    throw new TypeError('Earning mutation must be edit or delete.');
  }
  if (earning.status === EARNING_STATUS.PAID) {
    const actionLabel = action === 'edit' ? 'edited' : 'deleted';
    throw new Error(`Paid earnings cannot be ${actionLabel}.`);
  }

  return true;
}
