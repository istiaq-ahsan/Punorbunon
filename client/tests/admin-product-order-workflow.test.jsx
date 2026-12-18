import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import PriceSplitPreview from '../src/components/shared/PriceSplitPreview.jsx';
import {
  EARNING_STATUS,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  PIECE_STATUS,
  ROLES,
} from '../src/lib/constants.js';
import { resetDemo } from '../src/providers/mock/seed.js';
import { readDb, writeDb } from '../src/providers/mock/db.js';
import * as authService from '../src/services/authService.js';
import { addItem } from '../src/services/cartService.js';
import * as orderService from '../src/services/orderService.js';
import * as productService from '../src/services/productService.js';
import * as taskService from '../src/services/taskService.js';

const addressSnapshot = {
  line: '12 Demo Street',
  area: 'Agrabad',
  city: 'Chattogram',
};

async function signIn(email) {
  return authService.signIn({ email, password: 'demo1234' });
}

function getAvailableProduct() {
  const db = readDb();
  const product = db.products.find((entry) => (
    !entry.isPreorder
    && entry.stock > 0
    && db.pieces.some((piece) => (
      piece.id === entry.pieceId
      && [PIECE_STATUS.LISTED, PIECE_STATUS.SOLD].includes(piece.status)
    ))
  ));
  if (!product) throw new Error('Expected an available seeded product.');
  return product;
}

async function placePaidOrder() {
  await signIn('customer@punorbunon.demo');
  const product = getAvailableProduct();
  await addItem(product.id);
  const placed = await orderService.place({
    addressSnapshot,
    paymentMethod: PAYMENT_METHOD.BKASH,
  });
  const paid = await orderService.completeMockPayment(placed.id, 'success');
  return { order: paid, product };
}

describe('admin catalogue and order delivery workflows', () => {
  beforeEach(() => {
    localStorage.clear();
    resetDemo({ now: new Date('2026-12-18T10:00:00.000Z') });
  });

  it('publishes an approved piece and renders the negative BDT 150 contribution warning in red', async () => {
    const db = readDb();
    const piece = db.pieces.find((entry) => entry.status === PIECE_STATUS.APPROVED);
    const category = db.categories.find((entry) => entry.slug === 'accessories');
    await signIn('admin@punorbunon.demo');

    const publication = await productService.publish(piece.id, {
      price: 150,
      stock: 1,
      categoryId: category.id,
      isPreorder: false,
    });
    const updated = readDb();
    expect(publication.split).toMatchObject({ contribution: -75, negative: true });
    expect(updated.pieces.find((entry) => entry.id === piece.id).status)
      .toBe(PIECE_STATUS.LISTED);
    expect(updated.products.find((entry) => entry.id === publication.product.id))
      .toMatchObject({ price: 150, stock: 1, categoryId: category.id });
    expect(updated.auditLogs.some((entry) => (
      entry.objectType === 'product'
      && entry.objectId === publication.product.id
      && entry.action === 'product.publish'
    ))).toBe(true);

    render(<PriceSplitPreview price={150} settings={updated.settings} warningTextKey="adminProducts.negativeContribution" />);
    expect(screen.getByRole('status')).toHaveTextContent(/^Contribution is negative$/);
    expect(screen.getByRole('status')).toHaveClass('text-danger');
  });

  it('completes a mock bKash order through delivery and return without editing its earning line', async () => {
    const { order, product } = await placePaidOrder();
    const initialDb = readDb();
    const piece = initialDb.pieces.find((entry) => entry.id === product.pieceId);
    const earning = initialDb.earnings.find((entry) => (
      entry.pieceId === piece.id && entry.kind === 'earning'
    ));
    earning.status = EARNING_STATUS.PAID;
    writeDb(initialDb);
    const originalEarning = { ...readDb().earnings.find((entry) => entry.id === earning.id) };

    await signIn('admin@punorbunon.demo');
    await orderService.pack(order.id);

    await signIn('delivery@punorbunon.demo');
    const deliveryTask = (await taskService.getDeliveryOrderTasks())
      .flatMap((group) => group.tasks)
      .find((task) => task.refId === order.id);
    expect(deliveryTask).toBeDefined();
    await taskService.dispatchOrder(deliveryTask.id);
    await taskService.deliverOrder(deliveryTask.id);

    await signIn('admin@punorbunon.demo');
    const returned = await orderService.returnOrder(order.id);
    const finalDb = readDb();
    expect(returned).toMatchObject({
      status: ORDER_STATUS.RETURNED,
      paymentStatus: PAYMENT_STATUS.REFUNDED,
    });
    expect(finalDb.earnings.find((entry) => entry.id === earning.id)).toEqual(originalEarning);
    expect(finalDb.earnings.filter((entry) => (
      entry.kind === 'reversal' && entry.orderId === order.id
    )).map((entry) => entry.amount)).toEqual([-finalDb.orderItems
      .filter((entry) => entry.orderId === order.id)
      .reduce((total, entry) => total + entry.makerPay * entry.qty, 0)]);

    await signIn('customer@punorbunon.demo');
    const customerOrder = await orderService.getOrder(order.id);
    expect(customerOrder.timeline.map((event) => event.status)).toEqual([
      ORDER_STATUS.PLACED,
      ORDER_STATUS.CONFIRMED,
      ORDER_STATUS.PACKED,
      ORDER_STATUS.OUT_FOR_DELIVERY,
      ORDER_STATUS.DELIVERED,
      ORDER_STATUS.RETURNED,
    ]);
  });

  it('admin-confirmed COD tasks can fail, return to the queue, be reassigned, and deliver exact cash', async () => {
    await signIn('customer@punorbunon.demo');
    const product = getAvailableProduct();
    await addItem(product.id);
    const order = await orderService.place({
      addressSnapshot,
      paymentMethod: PAYMENT_METHOD.COD,
    });

    await signIn('admin@punorbunon.demo');
    const agents = await orderService.getActiveDeliveryAgents();
    const firstAgentEmail = readDb().users.find((user) => user.id === agents[0].id).email;
    const secondAgent = agents[1] ?? agents[0];
    const secondAgentEmail = readDb().users.find((user) => user.id === secondAgent.id).email;
    const confirmed = await orderService.confirm(order.id, agents[0].id);
    expect(confirmed.status).toBe(ORDER_STATUS.CONFIRMED);
    await orderService.pack(order.id);

    await signIn(firstAgentEmail);
    const firstTask = (await taskService.getDeliveryOrderTasks())
      .flatMap((group) => group.tasks)
      .find((task) => task.refId === order.id);
    await taskService.dispatchOrder(firstTask.id);
    await expect(taskService.failOrder(firstTask.id, '   '))
      .rejects.toThrow(/failure reason is required/);
    await taskService.failOrder(firstTask.id, 'Customer was unavailable.');

    await signIn('admin@punorbunon.demo');
    expect((await orderService.getAdminOrder(order.id)).status).toBe(ORDER_STATUS.FAILED);
    const reassigned = await orderService.confirm(order.id, secondAgent.id);
    expect(reassigned.agent.id).toBe(secondAgent.id);
    await orderService.pack(order.id);

    await signIn(secondAgentEmail);
    const secondTask = (await taskService.getDeliveryOrderTasks())
      .flatMap((group) => group.tasks)
      .find((task) => task.refId === order.id);
    await taskService.dispatchOrder(secondTask.id);
    await taskService.deliverOrder(secondTask.id, { codAmount: order.total });

    const completed = readDb();
    expect(completed.orders.find((entry) => entry.id === order.id)).toMatchObject({
      status: ORDER_STATUS.DELIVERED,
      paymentStatus: PAYMENT_STATUS.PAID,
    });
    expect(completed.tasks.find((entry) => entry.id === secondTask.id).codAmount)
      .toBe(order.total);
    expect(completed.auditLogs.some((entry) => (
      entry.objectType === 'task'
      && entry.objectId === firstTask.id
      && entry.action === 'task.failOrder'
    ))).toBe(true);
  });

  it('refunds a paid order with a separate reversal and leaves its paid earning unchanged', async () => {
    const { order, product } = await placePaidOrder();
    const db = readDb();
    const earning = db.earnings.find((entry) => (
      entry.pieceId === product.pieceId && entry.kind === 'earning'
    ));
    earning.status = EARNING_STATUS.PAID;
    writeDb(db);
    const originalEarning = { ...readDb().earnings.find((entry) => entry.id === earning.id) };

    await signIn('admin@punorbunon.demo');
    const refunded = await orderService.refund(order.id);
    const updated = readDb();
    expect(refunded).toMatchObject({
      status: ORDER_STATUS.CANCELLED,
      paymentStatus: PAYMENT_STATUS.REFUNDED,
    });
    expect(updated.earnings.find((entry) => entry.id === earning.id)).toEqual(originalEarning);
    expect(updated.earnings.some((entry) => (
      entry.kind === 'reversal'
      && entry.orderId === order.id
      && entry.amount < 0
    ))).toBe(true);
  });

  it('cancels an unpaid order by restoring stock without creating a refund', async () => {
    await signIn('customer@punorbunon.demo');
    const product = getAvailableProduct();
    const stockBefore = product.stock;
    await addItem(product.id);
    const order = await orderService.place({
      addressSnapshot,
      paymentMethod: PAYMENT_METHOD.COD,
    });

    await signIn('admin@punorbunon.demo');
    const cancelled = await orderService.cancel(order.id);
    const updated = readDb();
    expect(cancelled).toMatchObject({
      status: ORDER_STATUS.CANCELLED,
      paymentStatus: PAYMENT_STATUS.PENDING,
    });
    expect(updated.products.find((entry) => entry.id === product.id).stock).toBe(stockBefore);
    expect(updated.earnings.some((entry) => entry.kind === 'reversal' && entry.orderId === order.id))
      .toBe(false);
  });

  it('forbids cancelling a delivered order', async () => {
    const { order } = await placePaidOrder();

    await signIn('admin@punorbunon.demo');
    await orderService.pack(order.id);

    await signIn('delivery@punorbunon.demo');
    const deliveryTask = (await taskService.getDeliveryOrderTasks())
      .flatMap((group) => group.tasks)
      .find((task) => task.refId === order.id);
    await taskService.dispatchOrder(deliveryTask.id);
    await taskService.deliverOrder(deliveryTask.id);

    await signIn('admin@punorbunon.demo');
    await expect(orderService.cancel(order.id)).rejects.toThrow(/Forbidden order transition/);
    expect(readDb().orders.find((entry) => entry.id === order.id).status)
      .toBe(ORDER_STATUS.DELIVERED);
  });

  it('does not consume regular stock when a preorder is placed', async () => {
    const product = readDb().products.find((entry) => entry.isPreorder);
    const pieceStatus = readDb().pieces.find((entry) => entry.id === product.pieceId).status;
    await signIn('customer@punorbunon.demo');
    await addItem(product.id);
    await orderService.place({
      addressSnapshot,
      paymentMethod: PAYMENT_METHOD.COD,
    });

    const updated = readDb();
    expect(updated.products.find((entry) => entry.id === product.id).stock).toBe(product.stock);
    expect(updated.pieces.find((entry) => entry.id === product.pieceId).status).toBe(pieceStatus);
  });

  it('rejects publishing or order actions from a non-admin account', async () => {
    const approvedPiece = readDb().pieces.find((entry) => entry.status === PIECE_STATUS.APPROVED);
    await signIn('maker@punorbunon.demo');
    expect(await authService.getSession()).toMatchObject({ role: ROLES.SELLER });
    await expect(productService.publish(approvedPiece.id, {
      price: 150,
      stock: 1,
      categoryId: readDb().categories[0].id,
      isPreorder: false,
    })).rejects.toThrow(/admin account/);
    await expect(orderService.confirm('missing-order', 'missing-agent'))
      .rejects.toThrow(/admin account/);
  });
});
