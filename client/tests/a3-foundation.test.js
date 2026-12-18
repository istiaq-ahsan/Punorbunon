import { describe, expect, it } from 'vitest';
import {
  EARNING_STATUS,
  ORDER_STATUS,
  PIECE_STATUS,
} from '../src/lib/constants.js';
import { formatBDT, formatRelativeDate } from '../src/lib/format.js';
import { priceSplit } from '../src/lib/priceSplit.js';
import { appendAudit } from '../src/state/audit.js';
import { canAccessRoute, getRoutePolicy } from '../src/lib/guards.js';
import {
  assertEarningMutable,
  assertTransition,
  canTransition,
} from '../src/state/stateMachine.js';

describe('price split', () => {
  it.each([
    [150, -75],
    [400, 50],
    [600, 150],
    [900, 300],
    [1500, 600],
  ])('calculates contribution for BDT %i', (price, contribution) => {
    expect(priceSplit(price)).toMatchObject({
      makerPay: Math.round(price / 2),
      packagingFees: 60,
      marketing: 90,
      contribution,
      negative: contribution < 0,
    });
  });

  it('uses the supplied settings for the split and margin', () => {
    expect(priceSplit(1000, {
      split: { makerSharePct: 40, packagingFees: 20, marketing: 30 },
    })).toEqual({
      makerPay: 400,
      packagingFees: 20,
      marketing: 30,
      contribution: 550,
      marginPct: 55,
      negative: false,
    });
  });
});

describe('format helpers', () => {
  it('formats integer BDT and relative ISO dates', () => {
    expect(formatBDT(1200)).toBe('BDT 1,200');
    expect(formatRelativeDate(
      '2026-12-15T00:00:00.000Z',
      new Date('2026-12-18T00:00:00.000Z'),
    )).toBe('3 days ago');
  });
});

describe('state machine', () => {
  it('allows only documented transitions', () => {
    expect(canTransition('donation', 'submitted', 'scheduled')).toBe(true);
    expect(assertTransition('piece', PIECE_STATUS.SUBMITTED, PIECE_STATUS.APPROVED)).toBe('approved');
    expect(canTransition('order', ORDER_STATUS.DELIVERED, ORDER_STATUS.RETURNED)).toBe(true);
  });

  it('rejects the forbidden status transitions from section 8', () => {
    expect(() => assertTransition('donation', 'submitted', 'picked_up')).toThrow(/Forbidden/);
    expect(() => assertTransition('piece', 'in_progress', 'approved')).toThrow(/Forbidden/);
    expect(() => assertTransition('earning', EARNING_STATUS.PAID, EARNING_STATUS.HELD)).toThrow(/Forbidden/);
    expect(() => assertTransition('earning', EARNING_STATUS.PAID, EARNING_STATUS.APPROVED)).toThrow(/Forbidden/);
    expect(() => assertEarningMutable({ status: EARNING_STATUS.PAID }, 'edit')).toThrow(/Paid earnings/);
    expect(() => assertEarningMutable({ status: EARNING_STATUS.PAID }, 'delete')).toThrow(/Paid earnings/);
    expect(() => assertTransition('order', ORDER_STATUS.DELIVERED, ORDER_STATUS.CANCELLED)).toThrow(/Forbidden/);
  });

  it.each(Object.values(PIECE_STATUS).filter((status) => status !== PIECE_STATUS.SUBMITTED))(
    'does not allow approval from the %s piece status',
    (status) => {
      expect(canTransition('piece', status, PIECE_STATUS.APPROVED)).toBe(false);
    },
  );

  it('blocks seller approval and trainer approval outside the trainer cohort', () => {
    expect(canTransition('piece', 'submitted', 'approved', {
      actorRole: 'seller',
      actorId: 'maker-1',
      pieceMakerId: 'maker-1',
    })).toBe(false);
    expect(canTransition('piece', 'submitted', 'approved', {
      actorRole: 'trainer',
      trainerCohortIds: ['cohort-1'],
      pieceCohortId: 'cohort-2',
    })).toBe(false);
    expect(canTransition('piece', 'submitted', 'approved', {
      actorRole: 'trainer',
      trainerCohortIds: ['cohort-1'],
      pieceCohortId: 'cohort-1',
    })).toBe(true);
  });
});

describe('role guards', () => {
  it.each([
    ['/admin', 'admin'],
    ['/trainer', 'trainer'],
    ['/seller/pieces', 'seller'],
    ['/delivery', 'delivery'],
    ['/account/orders', 'customer'],
  ])('restricts %s to the %s role', (path, role) => {
    const policy = getRoutePolicy(path);

    expect(policy.requiredRole).toBe(role);
    expect(canAccessRoute({ role }, policy.requiredRole)).toBe(true);
    expect(canAccessRoute({ role: 'guest' }, policy.requiredRole)).toBe(false);
    expect(canAccessRoute(null, policy.requiredRole)).toBe(false);
  });

  it('leaves public routes accessible without a role', () => {
    const policy = getRoutePolicy('/shop');

    expect(policy.requiredRole).toBeNull();
    expect(canAccessRoute(null, policy.requiredRole)).toBe(true);
  });
});

describe('audit log', () => {
  it('appends an ISO-timestamped audit entry', () => {
    const db = { auditLogs: [] };
    const at = new Date('2026-12-18T10:00:00.000Z');

    const entry = appendAudit(db, {
      userId: 'user-1',
      objectType: 'donation',
      objectId: 'donation-1',
      action: 'schedule',
      oldValue: 'submitted',
      newValue: 'scheduled',
    }, at);

    expect(db.auditLogs).toEqual([entry]);
    expect(entry).toMatchObject({
      userId: 'user-1',
      objectType: 'donation',
      objectId: 'donation-1',
      action: 'schedule',
      oldValue: 'submitted',
      newValue: 'scheduled',
      createdAt: at.toISOString(),
    });
  });
});
