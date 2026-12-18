import {
  EARNING_STATUS,
  NOTIFICATION_CHANNEL,
  NOTIFICATION_STATUS,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  PIECE_STATUS,
  ROLES,
  TASK_STATUS,
  USER_STATUS,
} from '../lib/constants.js';
import { getCartProvider, getOrderProvider, getPaymentProvider } from '../providers/storefrontProvider.js';
import { appendWorkflowNotification, createWorkflowId, notifyWorkflowAdmins } from '../lib/workflowRecords.js';
import { appendAudit } from '../state/audit.js';
import { assertTransition } from '../state/stateMachine.js';
import { priceSplit } from '../lib/priceSplit.js';
import * as authService from './authService.js';

function createId() {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('crypto.randomUUID is required to place an order.');
  }
  return globalThis.crypto.randomUUID();
}

async function requireCustomer() {
  const user = await authService.getSession();
  if (!user || user.role !== ROLES.CUSTOMER) {
    throw new Error('A signed-in customer is required for this order action.');
  }
  return user;
}

async function requireAdmin(action) {
  const user = await authService.getSession();
  if (!user || user.role !== ROLES.ADMIN) {
    throw new Error(`An admin account is required to ${action}.`);
  }
  return user;
}

function createNotification(db, userId, template, payload, at) {
  db.notifications.push({
    id: createId(),
    userId,
    channel: NOTIFICATION_CHANNEL.IN_APP,
    template,
    payload,
    status: NOTIFICATION_STATUS.QUEUED,
    createdAt: at.toISOString(),
  });
}

function validateAddressSnapshot(address, areas) {
  if (
    typeof address?.line !== 'string'
    || !address.line.trim()
    || typeof address?.area !== 'string'
    || !areas.includes(address.area)
    || typeof address?.city !== 'string'
    || !address.city.trim()
  ) {
    throw new TypeError('A street address, valid delivery area, and city are required.');
  }

  return {
    line: address.line.trim(),
    area: address.area,
    city: address.city.trim(),
  };
}

function getOrderItems(db, orderId) {
  return db.orderItems
    .filter((item) => item.orderId === orderId)
    .map((item) => {
      const product = db.products.find((entry) => entry.id === item.productId);
      if (!product) {
        throw new Error(`Order item "${item.id}" references a missing product.`);
      }
      return {
        ...item,
        productName: product.name,
        lineTotal: item.unitPrice * item.qty,
      };
    });
}

function getOrderTimeline(db, order) {
  const events = db.auditLogs
    .filter((entry) => (
      entry.objectType === 'order'
      && entry.objectId === order.id
      && entry.newValue?.status
      && entry.oldValue?.status !== entry.newValue.status
    ))
    .map((entry) => ({
      status: entry.newValue.status,
      createdAt: entry.createdAt,
    }))
    .sort((first, second) => first.createdAt.localeCompare(second.createdAt));

  return events.length ? events : [{ status: order.status, createdAt: order.createdAt }];
}

function toOrderRecord(db, order, includeTimeline = false) {
  const items = getOrderItems(db, order.id);
  return {
    ...order,
    items,
    itemCount: items.reduce((total, item) => total + item.qty, 0),
    ...(includeTimeline ? { timeline: getOrderTimeline(db, order) } : {}),
  };
}

function toAdminOrderRecord(db, order, includeTimeline = false) {
  const customer = db.users.find((user) => user.id === order.customerId);
  const agent = db.users.find((user) => user.id === order.agentId);
  const deliveryTask = db.tasks
    .filter((task) => task.type === 'delivery' && task.refId === order.id)
    .reduce((latest, task) => (
      !latest || task.createdAt.localeCompare(latest.createdAt) > 0 ? task : latest
    ), null);

  return {
    ...toOrderRecord(db, order, includeTimeline),
    customer: customer
      ? { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone }
      : null,
    agent: agent ? { id: agent.id, name: agent.name } : null,
    deliveryTask,
  };
}

function getDeliveryAgent(db, agentId) {
  const agent = db.users.find((user) => (
    user.role === ROLES.DELIVERY
    && user.status === USER_STATUS.ACTIVE
    && (!agentId || user.id === agentId)
  ));
  if (!agent) {
    throw new Error('No active delivery agent is available for this order.');
  }
  return agent;
}

function createDeliveryTask(db, order, agentId, at) {
  const task = {
    id: createId(),
    type: 'delivery',
    refId: order.id,
    agentId,
    status: TASK_STATUS.ASSIGNED,
    codAmount: null,
    proofPhotoUrl: null,
    failureReason: null,
    createdAt: at.toISOString(),
  };
  db.tasks.push(task);
  return task;
}

function appendOrderNotifications(db, order, template, at) {
  const payload = {
    orderId: order.id,
    status: order.status,
    paymentStatus: order.paymentStatus,
  };
  appendWorkflowNotification(db, order.customerId, template, payload, at);
  notifyWorkflowAdmins(db, `admin_${template}`, payload, at);
}

function restoreOrderStock(db, order) {
  db.orderItems
    .filter((item) => item.orderId === order.id)
    .forEach((item) => {
      const product = db.products.find((entry) => entry.id === item.productId);
      if (!product) throw new Error(`Order item "${item.id}" references a missing product.`);
      if (!product.isPreorder) product.stock += item.qty;
    });
}

function createReversalEntries(db, order, admin, at) {
  if (db.earnings.some((earning) => earning.kind === 'reversal' && earning.orderId === order.id)) {
    throw new Error('A reversal entry already exists for this order.');
  }

  const entries = db.orderItems
    .filter((item) => item.orderId === order.id)
    .map((item) => {
      const product = db.products.find((entry) => entry.id === item.productId);
      const piece = product && db.pieces.find((entry) => entry.id === product.pieceId);
      const original = piece && db.earnings.find((earning) => (
        earning.pieceId === piece.id && earning.kind === 'earning'
      ));
      if (!product || !piece || !original || !Number.isInteger(item.makerPay)) {
        throw new Error(`Order item "${item.id}" has no valid maker earning to reverse.`);
      }

      return {
        id: createWorkflowId(),
        makerId: original.makerId,
        pieceId: piece.id,
        amount: -(item.makerPay * item.qty),
        status: EARNING_STATUS.ACCRUED,
        payoutId: null,
        kind: 'reversal',
        orderId: order.id,
        orderItemId: item.id,
        reversalOf: original.id,
        createdAt: at.toISOString(),
      };
    });

  entries.forEach((entry) => {
    db.earnings.push(entry);
    appendAudit(db, {
      userId: admin.id,
      objectType: 'earning',
      objectId: entry.id,
      action: 'earning.reverse',
      oldValue: null,
      newValue: {
        kind: entry.kind,
        amount: entry.amount,
        orderId: entry.orderId,
        reversalOf: entry.reversalOf,
      },
    }, at);
    appendWorkflowNotification(db, entry.makerId, 'earning_reversed', {
      earningId: entry.id,
      orderId: order.id,
      amount: entry.amount,
    }, at);
  });
  return entries;
}

/**
 * Load checkout settings and the signed-in customer's default address.
 * @returns {Promise<object>} Delivery areas, fee, and address defaults.
 */
export async function getCheckoutOptions() {
  const customer = await requireCustomer();
  const provider = getOrderProvider();
  const options = await provider.getCheckoutOptions(customer.id);
  if (
    !Array.isArray(options.areas)
    || options.areas.length === 0
    || !Number.isInteger(options.deliveryFee)
    || options.deliveryFee < 0
  ) {
    throw new Error('Checkout delivery settings are invalid.');
  }

  return {
    ...options,
    paymentMethods: Object.values(PAYMENT_METHOD).map((value) => ({
      value,
      labelKey: `checkout.method.${value}`,
    })),
  };
}

/**
 * Calculate the checkout subtotal, configured delivery fee, and total.
 * @param {number} subtotal Integer BDT subtotal.
 * @param {number} deliveryFee Integer BDT delivery fee.
 * @returns {Promise<object>} Checkout totals.
 */
export async function getCheckoutTotals(subtotal, deliveryFee) {
  if (
    !Number.isInteger(subtotal)
    || subtotal < 0
    || !Number.isInteger(deliveryFee)
    || deliveryFee < 0
  ) {
    throw new RangeError('Checkout amounts must be non-negative integer BDT values.');
  }
  return { subtotal, deliveryFee, total: subtotal + deliveryFee };
}

/**
 * Place a customer order with price-split snapshots and inventory updates.
 * @param {{addressSnapshot: object, paymentMethod: string}} details Checkout details.
 * @returns {Promise<object>} Created order with item snapshots and status timeline.
 */
export async function place({ addressSnapshot, paymentMethod }) {
  const customer = await requireCustomer();
  if (!Object.values(PAYMENT_METHOD).includes(paymentMethod)) {
    throw new TypeError('A supported payment method is required.');
  }

  const orderProvider = getOrderProvider();
  const cartProvider = getCartProvider();
  const [db, cart] = await Promise.all([
    orderProvider.getDatabase(),
    cartProvider.getCart(),
  ]);
  if (cart.items.length === 0) {
    throw new Error('The cart is empty.');
  }

  const snapshot = validateAddressSnapshot(addressSnapshot, db.settings.areas);
  const createdAt = new Date();
  const orderId = createId();
  const orderItems = [];
  let subtotal = 0;
  const seenProductIds = new Set();

  for (const cartItem of cart.items) {
    if (
      typeof cartItem.productId !== 'string'
      || !Number.isInteger(cartItem.quantity)
      || cartItem.quantity < 1
      || seenProductIds.has(cartItem.productId)
    ) {
      throw new Error('The cart contains an invalid or duplicate product line.');
    }
    seenProductIds.add(cartItem.productId);

    const product = db.products.find((entry) => entry.id === cartItem.productId);
    const piece = product && db.pieces.find((entry) => entry.id === product.pieceId);
    if (
      !product
      || !product.publishedAt
      || !piece
      || ![PIECE_STATUS.LISTED, PIECE_STATUS.SOLD].includes(piece.status)
    ) {
      throw new Error('A cart product is no longer available.');
    }
    if (!product.isPreorder && cartItem.quantity > product.stock) {
      throw new Error(`There is not enough stock for "${product.name}".`);
    }

    const split = priceSplit(product.price, db.settings);
    orderItems.push({
      id: createId(),
      orderId,
      productId: product.id,
      qty: cartItem.quantity,
      unitPrice: product.price,
      makerPay: split.makerPay,
      packagingFees: split.packagingFees,
      marketing: split.marketing,
      contribution: split.contribution,
    });
    subtotal += product.price * cartItem.quantity;
    if (!product.isPreorder) product.stock = Math.max(0, product.stock - cartItem.quantity);
    if (!product.isPreorder && product.stock === 0 && piece.status === PIECE_STATUS.LISTED) {
      const previousStatus = piece.status;
      piece.status = assertTransition('piece', previousStatus, PIECE_STATUS.SOLD);
      appendAudit(db, {
        userId: customer.id,
        objectType: 'piece',
        objectId: piece.id,
        action: 'piece.markSold',
        oldValue: { status: previousStatus },
        newValue: { status: piece.status },
      }, createdAt);
    }
  }

  const deliveryFee = db.settings.deliveryFee;
  if (!Number.isInteger(deliveryFee) || deliveryFee < 0) {
    throw new Error('Checkout delivery fee must be an integer BDT amount.');
  }

  const order = {
    id: orderId,
    customerId: customer.id,
    status: assertTransition('order', 'new', ORDER_STATUS.PLACED),
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    paymentMethod,
    paymentStatus: PAYMENT_STATUS.PENDING,
    addressSnapshot: snapshot,
    agentId: null,
    createdAt: createdAt.toISOString(),
  };
  db.orders.push(order);
  db.orderItems.push(...orderItems);
  createNotification(db, customer.id, 'order_placed', {
    orderId: order.id,
    status: order.status,
    total: order.total,
  }, createdAt);
  appendAudit(db, {
    userId: customer.id,
    objectType: 'order',
    objectId: order.id,
    action: 'order.place',
    oldValue: null,
    newValue: { status: order.status, paymentStatus: order.paymentStatus },
  }, createdAt);

  await orderProvider.saveDatabase(db);
  await cartProvider.clearCart();
  return toOrderRecord(db, order, true);
}

/**
 * Record a user-selected mock payment result for a placed customer order.
 * Successful payment confirms the order and assigns a delivery task.
 * @param {string} orderId Order identifier.
 * @param {'success'|'failure'} outcome Simulated gateway outcome.
 * @returns {Promise<object>} Updated order with its status timeline.
 */
export async function completeMockPayment(orderId, outcome) {
  const customer = await requireCustomer();
  if (typeof orderId !== 'string' || !orderId.trim()) {
    throw new TypeError('An order identifier is required.');
  }

  const orderProvider = getOrderProvider();
  const db = await orderProvider.getDatabase();
  const order = db.orders.find((entry) => (
    entry.id === orderId && entry.customerId === customer.id
  ));
  if (!order) {
    throw new Error('The requested order could not be found.');
  }
  if (
    order.paymentMethod === PAYMENT_METHOD.COD
    || order.status !== ORDER_STATUS.PLACED
    || order.paymentStatus !== PAYMENT_STATUS.PENDING
  ) {
    throw new Error('This order is not awaiting a mock payment.');
  }

  const paymentProvider = getPaymentProvider();
  const paymentResult = await paymentProvider.simulate(outcome);
  assertTransition('payment', order.paymentStatus, paymentResult.status);

  const oldValue = {
    status: order.status,
    paymentStatus: order.paymentStatus,
  };
  const updatedAt = new Date();
  let assignedAgent = null;
  if (paymentResult.status === PAYMENT_STATUS.PAID) {
    assertTransition('order', order.status, ORDER_STATUS.CONFIRMED);
    assignedAgent = getDeliveryAgent(db);
    order.status = ORDER_STATUS.CONFIRMED;
    order.agentId = assignedAgent.id;
    const task = createDeliveryTask(db, order, assignedAgent.id, updatedAt);
    appendAudit(db, {
      userId: customer.id,
      objectType: 'task',
      objectId: task.id,
      action: 'task.assignDelivery',
      oldValue: null,
      newValue: { status: task.status, orderId: order.id, agentId: assignedAgent.id },
    }, updatedAt);
    appendWorkflowNotification(db, assignedAgent.id, 'delivery_task_assigned', {
      taskId: task.id,
      orderId: order.id,
    }, updatedAt);
  }
  order.paymentStatus = paymentResult.status;

  createNotification(db, customer.id, `order_payment_${outcome}`, {
    orderId: order.id,
    status: order.status,
    paymentStatus: order.paymentStatus,
  }, updatedAt);
  appendAudit(db, {
    userId: customer.id,
    objectType: 'order',
    objectId: order.id,
    action: 'order.payment',
    oldValue,
    newValue: { status: order.status, paymentStatus: order.paymentStatus },
  }, updatedAt);

  await orderProvider.saveDatabase(db);
  return toOrderRecord(db, order, true);
}

/**
 * Load orders belonging to the signed-in customer.
 * @returns {Promise<object[]>} Customer order summaries.
 */
export async function getOrders() {
  const customer = await requireCustomer();
  const provider = getOrderProvider();
  const db = await provider.getDatabase();
  return db.orders
    .filter((order) => order.customerId === customer.id)
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .map((order) => toOrderRecord(db, order));
}

/**
 * Load one order belonging to the signed-in customer with its status timeline.
 * @param {string} id Order identifier.
 * @returns {Promise<object|null>} Customer order detail or null when unavailable.
 */
export async function getOrder(id) {
  const customer = await requireCustomer();
  const provider = getOrderProvider();
  const db = await provider.getDatabase();
  const order = db.orders.find((entry) => entry.id === id && entry.customerId === customer.id);
  return order ? toOrderRecord(db, order, true) : null;
}

/**
 * Load all customer orders for the signed-in admin order queue.
 * @returns {Promise<object[]>} Orders with customer, agent, and latest task details.
 */
export async function getAdminOrders() {
  await requireAdmin('view orders');
  const provider = getOrderProvider();
  const db = await provider.getDatabase();
  return [...db.orders]
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .map((order) => toAdminOrderRecord(db, order));
}

/**
 * Load one order and its timeline for the signed-in admin.
 * @param {string} id Order identifier.
 * @returns {Promise<object|null>} Admin order detail or null.
 */
export async function getAdminOrder(id) {
  await requireAdmin('view order details');
  const db = await getOrderProvider().getDatabase();
  const order = db.orders.find((entry) => entry.id === id);
  return order ? toAdminOrderRecord(db, order, true) : null;
}

/**
 * Load active delivery agents for an admin order assignment.
 * @returns {Promise<object[]>} Active delivery agent choices.
 */
export async function getActiveDeliveryAgents() {
  await requireAdmin('assign a delivery agent');
  const db = await getOrderProvider().getDatabase();
  return db.users
    .filter((user) => user.role === ROLES.DELIVERY && user.status === USER_STATUS.ACTIVE)
    .map(({ id, name }) => ({ id, name }));
}

/**
 * Confirm a placed or failed order, assign an agent, and create its delivery task.
 * @param {string} orderId Order identifier.
 * @param {string} agentId Active delivery agent identifier.
 * @returns {Promise<object>} Updated admin order with timeline.
 */
export async function confirm(orderId, agentId) {
  const admin = await requireAdmin('confirm an order');
  if (typeof orderId !== 'string' || !orderId.trim()) {
    throw new TypeError('An order identifier is required.');
  }
  if (typeof agentId !== 'string' || !agentId.trim()) {
    throw new TypeError('An active delivery agent must be assigned.');
  }
  const provider = getOrderProvider();
  const db = await provider.getDatabase();
  const order = db.orders.find((entry) => entry.id === orderId);
  if (!order) throw new Error('The requested order could not be found.');
  if (![ORDER_STATUS.PLACED, ORDER_STATUS.FAILED].includes(order.status)) {
    throw new Error('Only placed or failed orders can be confirmed or reassigned.');
  }
  if (
    order.paymentStatus === PAYMENT_STATUS.FAILED
    || order.paymentStatus === PAYMENT_STATUS.REFUNDED
    || (order.paymentMethod !== PAYMENT_METHOD.COD && order.paymentStatus !== PAYMENT_STATUS.PAID)
  ) {
    throw new Error('The order payment must be successful before confirmation.');
  }
  const agent = getDeliveryAgent(db, agentId);
  const activeTaskExists = db.tasks.some((task) => (
    task.type === 'delivery'
    && task.refId === order.id
    && [TASK_STATUS.ASSIGNED, TASK_STATUS.IN_PROGRESS].includes(task.status)
  ));
  if (activeTaskExists) throw new Error('This order already has an active delivery task.');

  const oldValue = {
    status: order.status,
    paymentStatus: order.paymentStatus,
    agentId: order.agentId,
  };
  const now = new Date();
  order.status = assertTransition('order', order.status, ORDER_STATUS.CONFIRMED);
  order.agentId = agent.id;
  const task = createDeliveryTask(db, order, agent.id, now);
  appendAudit(db, {
    userId: admin.id,
    objectType: 'order',
    objectId: order.id,
    action: 'order.confirm',
    oldValue,
    newValue: { status: order.status, paymentStatus: order.paymentStatus, agentId: agent.id },
  }, now);
  appendAudit(db, {
    userId: admin.id,
    objectType: 'task',
    objectId: task.id,
    action: 'task.assignDelivery',
    oldValue: null,
    newValue: { status: task.status, orderId: order.id, agentId: agent.id },
  }, now);
  appendWorkflowNotification(db, agent.id, 'delivery_task_assigned', {
    taskId: task.id,
    orderId: order.id,
  }, now);
  appendOrderNotifications(db, order, 'order_confirmed', now);
  await provider.saveDatabase(db);
  return toAdminOrderRecord(db, order, true);
}

/**
 * Mark a confirmed order as packed by an admin.
 * @param {string} orderId Order identifier.
 * @returns {Promise<object>} Updated admin order with timeline.
 */
export async function pack(orderId) {
  const admin = await requireAdmin('pack an order');
  const provider = getOrderProvider();
  const db = await provider.getDatabase();
  const order = db.orders.find((entry) => entry.id === orderId);
  if (!order) throw new Error('The requested order could not be found.');
  const oldStatus = order.status;
  order.status = assertTransition('order', order.status, ORDER_STATUS.PACKED);
  const now = new Date();
  appendAudit(db, {
    userId: admin.id,
    objectType: 'order',
    objectId: order.id,
    action: 'order.pack',
    oldValue: { status: oldStatus },
    newValue: { status: order.status },
  }, now);
  appendOrderNotifications(db, order, 'order_packed', now);
  await provider.saveDatabase(db);
  return toAdminOrderRecord(db, order, true);
}

/**
 * Cancel an unpaid placed or confirmed order and restore its stock.
 * @param {string} orderId Order identifier.
 * @returns {Promise<object>} Cancelled admin order.
 */
export async function cancel(orderId) {
  const admin = await requireAdmin('cancel an order');
  const provider = getOrderProvider();
  const db = await provider.getDatabase();
  const order = db.orders.find((entry) => entry.id === orderId);
  if (!order) throw new Error('The requested order could not be found.');
  const nextStatus = assertTransition('order', order.status, ORDER_STATUS.CANCELLED);
  if (order.paymentStatus === PAYMENT_STATUS.PAID) {
    throw new Error('Paid orders must use the refund action.');
  }
  const oldValue = { status: order.status, paymentStatus: order.paymentStatus };
  order.status = nextStatus;
  restoreOrderStock(db, order);
  const now = new Date();
  appendAudit(db, {
    userId: admin.id,
    objectType: 'order',
    objectId: order.id,
    action: 'order.cancel',
    oldValue,
    newValue: { status: order.status, paymentStatus: order.paymentStatus },
  }, now);
  appendOrderNotifications(db, order, 'order_cancelled', now);
  await provider.saveDatabase(db);
  return toAdminOrderRecord(db, order, true);
}

/**
 * Refund and cancel a paid order, appending maker earning reversals without editing original lines.
 * @param {string} orderId Order identifier.
 * @returns {Promise<object>} Refunded admin order and timeline.
 */
export async function refund(orderId) {
  const admin = await requireAdmin('refund an order');
  const provider = getOrderProvider();
  const db = await provider.getDatabase();
  const order = db.orders.find((entry) => entry.id === orderId);
  if (!order) throw new Error('The requested order could not be found.');
  if (order.paymentStatus !== PAYMENT_STATUS.PAID) {
    throw new Error('Only paid orders can be refunded.');
  }
  const oldValue = { status: order.status, paymentStatus: order.paymentStatus };
  const nextStatus = assertTransition('order', order.status, ORDER_STATUS.CANCELLED);
  const nextPaymentStatus = assertTransition('payment', order.paymentStatus, PAYMENT_STATUS.REFUNDED);
  const now = new Date();
  createReversalEntries(db, order, admin, now);
  order.status = nextStatus;
  order.paymentStatus = nextPaymentStatus;
  restoreOrderStock(db, order);
  appendAudit(db, {
    userId: admin.id,
    objectType: 'order',
    objectId: order.id,
    action: 'order.refund',
    oldValue,
    newValue: { status: order.status, paymentStatus: order.paymentStatus },
  }, now);
  appendOrderNotifications(db, order, 'order_refunded', now);
  await provider.saveDatabase(db);
  return toAdminOrderRecord(db, order, true);
}

/**
 * Return a delivered order and refund payment with append-only earning reversals.
 * @param {string} orderId Order identifier.
 * @returns {Promise<object>} Returned admin order and timeline.
 */
export async function returnOrder(orderId) {
  const admin = await requireAdmin('process an order return');
  const provider = getOrderProvider();
  const db = await provider.getDatabase();
  const order = db.orders.find((entry) => entry.id === orderId);
  if (!order) throw new Error('The requested order could not be found.');
  if (order.paymentStatus !== PAYMENT_STATUS.PAID) {
    throw new Error('Only paid orders can be returned and refunded.');
  }
  const oldValue = { status: order.status, paymentStatus: order.paymentStatus };
  const nextStatus = assertTransition('order', order.status, ORDER_STATUS.RETURNED);
  const nextPaymentStatus = assertTransition('payment', order.paymentStatus, PAYMENT_STATUS.REFUNDED);
  const now = new Date();
  createReversalEntries(db, order, admin, now);
  order.status = nextStatus;
  order.paymentStatus = nextPaymentStatus;
  appendAudit(db, {
    userId: admin.id,
    objectType: 'order',
    objectId: order.id,
    action: 'order.return',
    oldValue,
    newValue: { status: order.status, paymentStatus: order.paymentStatus },
  }, now);
  appendOrderNotifications(db, order, 'order_returned', now);
  await provider.saveDatabase(db);
  return toAdminOrderRecord(db, order, true);
}
