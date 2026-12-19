import {
  DONATION_STATUS,
  EARNING_STATUS,
  MAKER_PROFILE_STATUS,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  PIECE_STATUS,
  PAYOUT_STATUS,
  ROLES,
} from '../lib/constants.js';
import { format, isValid, startOfMonth, subMonths } from 'date-fns';
import { bn, enUS } from 'date-fns/locale';
import { getActiveLanguage } from '../lib/i18n.js';
import { getStorefrontProvider } from '../providers/storefrontProvider.js';
import * as authService from './authService.js';

const reusedPieceStatuses = [
  PIECE_STATUS.APPROVED,
  PIECE_STATUS.LISTED,
  PIECE_STATUS.SOLD,
];
const trainedMakerStatuses = [
  MAKER_PROFILE_STATUS.SAMPLE_PASSED,
  MAKER_PROFILE_STATUS.ACTIVE,
  MAKER_PROFILE_STATUS.INACTIVE,
];
const KPI_MONTH_COUNT = 12;

function getMonthLocale() {
  return getActiveLanguage() === 'bn' ? bn : enUS;
}

function getMonthKey(value) {
  const date = new Date(value);
  if (!isValid(date)) throw new Error('KPI source records must have valid ISO dates.');
  return format(date, 'yyyy-MM');
}

async function requireAdmin() {
  const user = await authService.getSession();
  if (!user || user.role !== ROLES.ADMIN) {
    throw new Error('An admin account is required to view dashboard metrics.');
  }
}

/**
 * Calculate public impact counters from the current demo records.
 * @returns {Promise<{kgReused: number, makersTrained: number, piecesSold: number}>} Impact totals.
 */
export async function getImpactCounters() {
  const provider = getStorefrontProvider();
  const { pieces, makerProfiles, deliveredOrders, orderItems } = await provider.getImpactData();
  const deliveredOrderIds = new Set(
    deliveredOrders
      .filter((order) => order.status === 'delivered')
      .map((order) => order.id),
  );

  return {
    kgReused: pieces
      .filter((piece) => reusedPieceStatuses.includes(piece.status))
      .reduce((total, piece) => total + piece.kgUsed, 0),
    makersTrained: makerProfiles.filter((profile) => (
      trainedMakerStatuses.includes(profile.status)
    )).length,
    piecesSold: orderItems
      .filter((item) => deliveredOrderIds.has(item.orderId))
      .reduce((total, item) => total + item.qty, 0),
  };
}

/**
 * Calculate public impact totals and monthly delivered-piece counts.
 * @returns {Promise<object>} Aggregated public impact metrics and monthly sales series.
 */
export async function getPublicImpactReport() {
  const provider = getStorefrontProvider();
  const {
    pieces,
    makerProfiles,
    deliveredOrders,
    orderItems,
    materialLines,
    earnings,
    deliveryAuditLogs,
  } = await provider.getImpactData();
  const deliveredOrderIds = new Set(
    deliveredOrders
      .filter((order) => order.status === ORDER_STATUS.DELIVERED)
      .map((order) => order.id),
  );
  const deliveredAtByOrderId = new Map(
    deliveryAuditLogs.map((entry) => [entry.objectId, entry.createdAt]),
  );
  const orderById = new Map(deliveredOrders.map((order) => [order.id, order]));
  const now = new Date();
  const monthRows = Array.from({ length: KPI_MONTH_COUNT }, (_, index) => {
    const date = startOfMonth(subMonths(now, KPI_MONTH_COUNT - index - 1));
    return {
      key: format(date, 'yyyy-MM'),
      month: format(date, 'MMM yy', { locale: getMonthLocale() }),
      piecesSold: 0,
    };
  });
  const monthByKey = new Map(monthRows.map((row) => [row.key, row]));

  orderItems.forEach((item) => {
    if (!deliveredOrderIds.has(item.orderId)) return;
    const order = orderById.get(item.orderId);
    const month = monthByKey.get(getMonthKey(
      deliveredAtByOrderId.get(item.orderId) ?? order.createdAt,
    ));
    if (month) month.piecesSold += item.qty;
  });

  return {
    kgReceived: materialLines.reduce((total, line) => total + line.kg, 0),
    kgReused: pieces
      .filter((piece) => reusedPieceStatuses.includes(piece.status))
      .reduce((total, piece) => total + piece.kgUsed, 0),
    makersTrained: makerProfiles.filter((profile) => (
      trainedMakerStatuses.includes(profile.status)
    )).length,
    makersActive: makerProfiles.filter(
      (profile) => profile.status === MAKER_PROFILE_STATUS.ACTIVE,
    ).length,
    piecesSold: orderItems
      .filter((item) => deliveredOrderIds.has(item.orderId))
      .reduce((total, item) => total + item.qty, 0),
    totalMakerEarnings: earnings.reduce((total, earning) => total + earning.amount, 0),
    salesByMonth: monthRows.map(({ month, piecesSold }) => ({ month, piecesSold })),
  };
}

/**
 * Compute all admin dashboard totals, chart series, and queue counts from provider records.
 * @returns {Promise<object>} Admin metrics, chart series, targets, and queue counts.
 */
export async function getAdminDashboardMetrics() {
  await requireAdmin();
  const provider = getStorefrontProvider();
  const data = await provider.getAdminDashboardData();
  const deliveredOrderIds = new Set(
    data.orders
      .filter((order) => order.status === ORDER_STATUS.DELIVERED)
      .map((order) => order.id),
  );
  const orderById = new Map(data.orders.map((order) => [order.id, order]));
  const deliveredAtByOrderId = new Map(
    data.deliveryAuditLogs.map((entry) => [entry.objectId, entry.createdAt]),
  );
  const productById = new Map(data.products.map((product) => [product.id, product]));
  const piecesSold = data.orderItems
    .filter((item) => deliveredOrderIds.has(item.orderId))
    .reduce((total, item) => total + item.qty, 0);
  const kgReceived = data.materialLines.reduce((total, line) => total + line.kg, 0);
  const kgReused = data.pieces
    .filter((piece) => reusedPieceStatuses.includes(piece.status))
    .reduce((total, piece) => total + piece.kgUsed, 0);
  const activeMakers = data.makerProfiles.filter(
    (profile) => profile.status === MAKER_PROFILE_STATUS.ACTIVE,
  ).length;
  const makersPassed = data.makerProfiles.filter(
    (profile) => trainedMakerStatuses.includes(profile.status),
  ).length;
  const revenue = data.orders
    .filter((order) => order.paymentStatus === PAYMENT_STATUS.PAID)
    .reduce((total, order) => total + order.total, 0);
  const paidPreorderIds = new Set(
    data.orderItems
      .filter((item) => productById.get(item.productId)?.isPreorder)
      .filter((item) => orderById.get(item.orderId)?.paymentStatus === PAYMENT_STATUS.PAID)
      .map((item) => item.orderId),
  );

  const now = new Date();
  const monthRows = Array.from({ length: KPI_MONTH_COUNT }, (_, index) => {
    const date = startOfMonth(subMonths(now, KPI_MONTH_COUNT - index - 1));
    return {
      key: format(date, 'yyyy-MM'),
      month: format(date, 'MMM yy', { locale: getMonthLocale() }),
      piecesSold: 0,
    };
  });
  const monthByKey = new Map(monthRows.map((row) => [row.key, row]));

  data.orderItems.forEach((item) => {
    const order = orderById.get(item.orderId);
    if (order?.status !== ORDER_STATUS.DELIVERED) return;
    const month = monthByKey.get(getMonthKey(
      deliveredAtByOrderId.get(order.id) ?? order.createdAt,
    ));
    if (month) month.piecesSold += item.qty;
  });
  const accruedByMaker = new Map();
  data.earnings
    .filter((earning) => earning.status === EARNING_STATUS.ACCRUED)
    .forEach((earning) => {
      accruedByMaker.set(
        earning.makerId,
        (accruedByMaker.get(earning.makerId) ?? 0) + earning.amount,
      );
    });
  const eligibleAccruedMakers = [...accruedByMaker.values()].filter((amount) => amount > 0).length;
  const gate = data.settings.gate;
  const targets = data.settings.targets;
  if (
    !Number.isInteger(gate?.piecesTarget)
    || gate.piecesTarget <= 0
    || !Number.isInteger(gate.monthNumber)
    || gate.monthNumber <= 0
  ) {
    throw new Error('Admin dashboard gate settings are invalid.');
  }
  if (
    !Number.isInteger(targets?.paidPreorders)
    || targets.paidPreorders < 0
    || !Number.isInteger(targets.makersPassed)
    || targets.makersPassed < 0
  ) {
    throw new Error('Admin dashboard KPI targets are invalid.');
  }

  return {
    piecesSold,
    kgReused,
    kgReceived,
    activeMakers,
    revenue,
    gate: {
      piecesTarget: gate.piecesTarget,
      monthNumber: gate.monthNumber,
      progressPct: Math.min(100, (piecesSold / gate.piecesTarget) * 100),
      reached: piecesSold >= gate.piecesTarget,
    },
    paidPreorders: paidPreorderIds.size,
    paidPreorderTarget: targets.paidPreorders,
    makersPassed,
    makersPassedTarget: targets.makersPassed,
    salesByMonth: monthRows.map(({ month, piecesSold: sold }) => ({
      month,
      piecesSold: sold,
    })),
    kgComparison: [
      { labelKey: 'adminDashboard.kgReceived', kg: kgReceived },
      { labelKey: 'adminDashboard.kgReused', kg: kgReused },
    ],
    queues: {
      donationsWaiting: data.donations.filter(
        (donation) => donation.status === DONATION_STATUS.SUBMITTED,
      ).length,
      piecesToReview: data.pieces.filter(
        (piece) => piece.status === PIECE_STATUS.SUBMITTED,
      ).length,
      ordersToAssign: data.orders.filter((order) => (
        order.status === ORDER_STATUS.FAILED
        || (
          order.status === ORDER_STATUS.PLACED
          && (
            order.paymentMethod === PAYMENT_METHOD.COD
            || order.paymentStatus === PAYMENT_STATUS.PAID
          )
        )
      )).length,
      payoutsDue: eligibleAccruedMakers
        + data.payouts.filter((payout) => payout.status !== PAYOUT_STATUS.PAID).length,
    },
  };
}
