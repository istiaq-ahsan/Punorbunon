import { beforeEach, describe, expect, it } from 'vitest';
import {
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  PIECE_STATUS,
  ROLES,
} from '../src/lib/constants.js';
import { resetDemo } from '../src/providers/mock/seed.js';
import { readDb, writeDb } from '../src/providers/mock/db.js';
import { addItem, getCart } from '../src/services/cartService.js';
import * as authService from '../src/services/authService.js';
import * as orderService from '../src/services/orderService.js';
import { priceSplit } from '../src/lib/priceSplit.js';

const addressSnapshot = {
  line: '12 Demo Street',
  area: 'Agrabad',
  city: 'Chattogram',
};

async function signInCustomer() {
  return authService.signIn({
    email: 'customer@punorbunon.demo',
    password: 'demo1234',
  });
}

async function addAvailableProduct() {
  const db = readDb();
  const product = db.products.find((entry) => (
    !entry.isPreorder
    && entry.stock > 0
    && db.pieces.some((piece) => (
      piece.id === entry.pieceId && piece.status === PIECE_STATUS.LISTED
    ))
  ));
  if (!product) throw new Error('Expected seeded in-stock product.');
  await addItem(product.id);
  return product;
}

describe('customer order checkout', () => {
  beforeEach(() => {
    localStorage.clear();
    resetDemo({ now: new Date('2026-12-18T10:00:00.000Z') });
  });

  it('places an order with per-item price snapshots, stock reduction, notification, and audit', async () => {
    await signInCustomer();
    const product = await addAvailableProduct();
    const stockBefore = readDb().products.find((entry) => entry.id === product.id).stock;

    const order = await orderService.place({
      addressSnapshot,
      paymentMethod: PAYMENT_METHOD.COD,
    });
    const db = readDb();
    const item = db.orderItems.find((entry) => entry.orderId === order.id);
    const expectedSplit = priceSplit(product.price, db.settings);

    expect(order).toMatchObject({
      status: ORDER_STATUS.PLACED,
      paymentStatus: PAYMENT_STATUS.PENDING,
      subtotal: product.price,
      deliveryFee: db.settings.deliveryFee,
      total: product.price + db.settings.deliveryFee,
      addressSnapshot,
    });
    expect(item).toMatchObject({
      unitPrice: product.price,
      makerPay: expectedSplit.makerPay,
      packagingFees: expectedSplit.packagingFees,
      marketing: expectedSplit.marketing,
      contribution: expectedSplit.contribution,
    });
    expect(db.products.find((entry) => entry.id === product.id).stock).toBe(stockBefore - 1);
    expect(db.notifications.some((entry) => entry.payload.orderId === order.id)).toBe(true);
    expect(db.auditLogs.some((entry) => (
      entry.objectType === 'order'
      && entry.objectId === order.id
      && entry.action === 'order.place'
    ))).toBe(true);
    expect(order.timeline.map((event) => event.status)).toEqual([ORDER_STATUS.PLACED]);
    expect((await getCart()).items).toEqual([]);
  });

  it('keeps a failed mock payment unpaid and leaves the order placed', async () => {
    await signInCustomer();
    await addAvailableProduct();
    const placed = await orderService.place({
      addressSnapshot,
      paymentMethod: PAYMENT_METHOD.BKASH,
    });

    const failed = await orderService.completeMockPayment(placed.id, 'failure');
    const db = readDb();

    expect(failed.status).toBe(ORDER_STATUS.PLACED);
    expect(failed.paymentStatus).toBe(PAYMENT_STATUS.FAILED);
    expect(failed.timeline.map((event) => event.status)).toEqual([ORDER_STATUS.PLACED]);
    expect(db.tasks.some((task) => task.refId === placed.id)).toBe(false);
    await expect(orderService.completeMockPayment(placed.id, 'success'))
      .rejects.toThrow(/not awaiting/);
  });

  it('marks a listed piece sold when placing the final in-stock unit', async () => {
    await signInCustomer();
    const product = await addAvailableProduct();
    const dbBefore = readDb();
    const targetProduct = dbBefore.products.find((entry) => entry.id === product.id);
    const targetPiece = dbBefore.pieces.find((entry) => entry.id === product.pieceId);
    targetProduct.stock = 1;
    writeDb(dbBefore);

    await orderService.place({
      addressSnapshot,
      paymentMethod: PAYMENT_METHOD.COD,
    });

    const dbAfter = readDb();
    expect(dbAfter.products.find((entry) => entry.id === product.id).stock).toBe(0);
    expect(dbAfter.pieces.find((entry) => entry.id === targetPiece.id).status)
      .toBe(PIECE_STATUS.SOLD);
    expect(dbAfter.auditLogs.some((entry) => (
      entry.objectType === 'piece'
      && entry.objectId === targetPiece.id
      && entry.action === 'piece.markSold'
    ))).toBe(true);
  });

  it('confirms a successful mock payment and assigns a delivery task', async () => {
    await signInCustomer();
    await addAvailableProduct();
    const placed = await orderService.place({
      addressSnapshot,
      paymentMethod: PAYMENT_METHOD.NAGAD,
    });

    const paid = await orderService.completeMockPayment(placed.id, 'success');
    const db = readDb();

    expect(paid.status).toBe(ORDER_STATUS.CONFIRMED);
    expect(paid.paymentStatus).toBe(PAYMENT_STATUS.PAID);
    expect(paid.timeline.map((event) => event.status)).toEqual([
      ORDER_STATUS.PLACED,
      ORDER_STATUS.CONFIRMED,
    ]);
    expect(db.tasks.some((task) => (
      task.refId === paid.id && task.agentId === paid.agentId
    ))).toBe(true);
  });

  it('rejects checkout actions for users without the customer role', async () => {
    await authService.signIn({
      email: 'maker@punorbunon.demo',
      password: 'demo1234',
    });

    expect(await authService.getSession()).toMatchObject({ role: ROLES.SELLER });
    await expect(orderService.getCheckoutOptions()).rejects.toThrow(/customer/);
    await expect(orderService.place({
      addressSnapshot,
      paymentMethod: PAYMENT_METHOD.COD,
    })).rejects.toThrow(/customer/);
  });
});
