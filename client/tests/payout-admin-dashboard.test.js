import { beforeEach, describe, expect, it } from 'vitest';
import {
  DONATION_STATUS,
  EARNING_STATUS,
  MAKER_PROFILE_STATUS,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  PIECE_STATUS,
  ROLES,
} from '../src/lib/constants.js';
import { readDb, writeDb } from '../src/providers/mock/db.js';
import { resetDemo } from '../src/providers/mock/seed.js';
import * as authService from '../src/services/authService.js';
import * as earningService from '../src/services/earningService.js';
import * as kpiService from '../src/services/kpiService.js';
import * as payoutService from '../src/services/payoutService.js';

async function signIn(email, role = ROLES.ADMIN) {
  const account = readDb().users.find((user) => user.email === email && user.role === role);
  if (!account) throw new Error(`Missing seeded ${role} account.`);
  return authService.signIn({ email, password: 'demo1234' });
}

describe('payout lifecycle and admin dashboard metrics', () => {
  beforeEach(() => {
    localStorage.clear();
    resetDemo({ now: new Date('2026-12-18T10:00:00.000Z') });
  });

  it('builds, approves, and pays maker batches while preserving paid-line immutability', async () => {
    const initialDb = readDb();
    const accruedLine = initialDb.earnings.find(
      (earning) => earning.status === EARNING_STATUS.ACCRUED,
    );
    expect(accruedLine).toBeDefined();
    await signIn('admin@punorbunon.demo');

    const { batches } = await payoutService.buildDraftBatch();
    const batch = batches.find((payout) => payout.makerId === accruedLine.makerId);
    expect(batch).toMatchObject({
      amount: initialDb.earnings
        .filter((earning) => (
          earning.makerId === accruedLine.makerId
          && earning.status === EARNING_STATUS.ACCRUED
        ))
        .reduce((total, earning) => total + earning.amount, 0),
      status: 'draft',
    });

    const pendingPayoutCount = (await kpiService.getAdminDashboardMetrics()).queues.payoutsDue;
    await expect(payoutService.markPaid(batch.id)).rejects.toThrow(/Forbidden payout transition/);
    await payoutService.approve(batch.id);
    const paidBatch = await payoutService.markPaid(batch.id);
    expect((await kpiService.getAdminDashboardMetrics()).queues.payoutsDue)
      .toBe(pendingPayoutCount - 1);
    expect(paidBatch).toMatchObject({
      status: 'paid',
      reference: expect.stringMatching(/^DEMO-[A-F0-9]{8}$/),
    });

    const paidLines = readDb().earnings.filter(
      (earning) => earning.payoutId === batch.id,
    );
    expect(paidLines.length).toBeGreaterThan(0);
    expect(paidLines.every((earning) => earning.status === EARNING_STATUS.PAID)).toBe(true);
    expect(readDb().auditLogs.some((entry) => (
      entry.objectType === 'payout'
      && entry.objectId === batch.id
      && entry.action === 'payout.pay'
    ))).toBe(true);
    expect(readDb().notifications.some((entry) => (
      entry.userId === batch.makerId && entry.template === 'payout_paid'
    ))).toBe(true);

    const maker = readDb().users.find((user) => user.id === batch.makerId);
    await signIn(maker.email, ROLES.SELLER);
    const dashboard = await earningService.getMakerDashboard();
    expect(dashboard.paidEarnings).toBe(paidLines.reduce(
      (total, earning) => total + earning.amount,
      0,
    ) + readDb().earnings
      .filter((earning) => (
        earning.makerId === batch.makerId
        && earning.status === EARNING_STATUS.PAID
        && earning.payoutId !== batch.id
      ))
      .reduce((total, earning) => total + earning.amount, 0));

    await signIn('admin@punorbunon.demo');
    const paidLine = paidLines[0];
    await expect(payoutService.editEarning(paidLine.id, { amount: 1 }))
      .rejects.toThrow(/Paid earnings cannot be edited/);
    await expect(payoutService.holdEarning(paidLine.id, 'Review required'))
      .rejects.toThrow(/Forbidden earning transition/);
    await expect(payoutService.deleteEarning(paidLine.id))
      .rejects.toThrow(/Paid earnings cannot be deleted/);
    expect(readDb().earnings.find((earning) => earning.id === paidLine.id))
      .toMatchObject({ status: EARNING_STATUS.PAID, amount: paidLine.amount });
  });

  it('computes dashboard totals and queues from current provider records', async () => {
    const db = readDb();
    await signIn('admin@punorbunon.demo');
    const metrics = await kpiService.getAdminDashboardMetrics();
    const deliveredIds = new Set(
      db.orders
        .filter((order) => order.status === ORDER_STATUS.DELIVERED)
        .map((order) => order.id),
    );
    const preorderProductIds = new Set(
      db.products.filter((product) => product.isPreorder).map((product) => product.id),
    );
    const expectedPaidPreorders = new Set(
      db.orderItems
        .filter((item) => preorderProductIds.has(item.productId))
        .filter((item) => db.orders.some((order) => (
          order.id === item.orderId && order.paymentStatus === PAYMENT_STATUS.PAID
        )))
        .map((item) => item.orderId),
    );
    const expectedPiecesSold = db.orderItems
      .filter((item) => deliveredIds.has(item.orderId))
      .reduce((total, item) => total + item.qty, 0);

    expect(metrics).toMatchObject({
      piecesSold: expectedPiecesSold,
      kgReceived: db.materialLines.reduce((total, line) => total + line.kg, 0),
      kgReused: db.pieces
        .filter((piece) => [
          PIECE_STATUS.APPROVED,
          PIECE_STATUS.LISTED,
          PIECE_STATUS.SOLD,
        ].includes(piece.status))
        .reduce((total, piece) => total + piece.kgUsed, 0),
      activeMakers: db.makerProfiles.filter(
        (profile) => profile.status === MAKER_PROFILE_STATUS.ACTIVE,
      ).length,
      revenue: db.orders
        .filter((order) => order.paymentStatus === PAYMENT_STATUS.PAID)
        .reduce((total, order) => total + order.total, 0),
      paidPreorders: expectedPaidPreorders.size,
      paidPreorderTarget: db.settings.targets.paidPreorders,
      makersPassed: db.makerProfiles.filter((profile) => [
        MAKER_PROFILE_STATUS.SAMPLE_PASSED,
        MAKER_PROFILE_STATUS.ACTIVE,
        MAKER_PROFILE_STATUS.INACTIVE,
      ].includes(profile.status)).length,
      makersPassedTarget: db.settings.targets.makersPassed,
      gate: {
        piecesTarget: db.settings.gate.piecesTarget,
        monthNumber: db.settings.gate.monthNumber,
        progressPct: Math.min(
          100,
          (expectedPiecesSold / db.settings.gate.piecesTarget) * 100,
        ),
        reached: expectedPiecesSold >= db.settings.gate.piecesTarget,
      },
      queues: {
        donationsWaiting: db.donations.filter(
          (donation) => donation.status === DONATION_STATUS.SUBMITTED,
        ).length,
        piecesToReview: db.pieces.filter(
          (piece) => piece.status === PIECE_STATUS.SUBMITTED,
        ).length,
        ordersToAssign: db.orders.filter((order) => (
          order.status === ORDER_STATUS.FAILED
          || (
            order.status === ORDER_STATUS.PLACED
            && (
              order.paymentMethod === PAYMENT_METHOD.COD
              || order.paymentStatus === PAYMENT_STATUS.PAID
            )
          )
        )).length,
      },
    });
    const accruedByMaker = new Map();
    db.earnings
      .filter((earning) => earning.status === EARNING_STATUS.ACCRUED)
      .forEach((earning) => accruedByMaker.set(
        earning.makerId,
        (accruedByMaker.get(earning.makerId) ?? 0) + earning.amount,
      ));
    expect(metrics.queues.payoutsDue).toBe(
      [...accruedByMaker.values()].filter((amount) => amount > 0).length
      + db.payouts.filter((payout) => payout.status !== 'paid').length,
    );
    expect(metrics.salesByMonth).toHaveLength(12);
    expect(metrics.salesByMonth.reduce((total, month) => total + month.piecesSold, 0))
      .toBe(expectedPiecesSold);

    const deliveredOrder = db.orders.find((order) => order.status === ORDER_STATUS.DELIVERED);
    const deliveredQty = db.orderItems
      .filter((item) => item.orderId === deliveredOrder.id)
      .reduce((total, item) => total + item.qty, 0);
    deliveredOrder.status = ORDER_STATUS.PLACED;
    writeDb(db);
    expect((await kpiService.getAdminDashboardMetrics()).piecesSold)
      .toBe(expectedPiecesSold - deliveredQty);
  });

  it('rejects payout and KPI access for non-admin roles', async () => {
    await signIn('maker@punorbunon.demo', ROLES.SELLER);
    await expect(payoutService.getAdminPayouts()).rejects.toThrow(/admin account is required/);
    await expect(kpiService.getAdminDashboardMetrics()).rejects.toThrow(/admin account is required/);
  });
});
