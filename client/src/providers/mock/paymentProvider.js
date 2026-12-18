import { PAYMENT_STATUS } from '../../lib/constants.js';

/**
 * Simulate the selected outcome from a mock mobile payment gateway.
 * @param {'success'|'failure'} outcome Outcome chosen in the demo modal.
 * @returns {Promise<{status: string}>} Mock payment status.
 */
export async function simulate(outcome) {
  if (outcome === 'success') {
    return { status: PAYMENT_STATUS.PAID };
  }
  if (outcome === 'failure') {
    return { status: PAYMENT_STATUS.FAILED };
  }
  throw new TypeError('Mock payment outcome must be success or failure.');
}
