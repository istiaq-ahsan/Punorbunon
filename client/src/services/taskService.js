import {
  DONATION_STATUS,
  MAX_PICKUP_PHOTO_BYTES,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  ROLES,
  TASK_STATUS,
} from '../lib/constants.js';
import { appendAudit } from '../state/audit.js';
import { assertTransition } from '../state/stateMachine.js';
import {
  appendWorkflowNotification,
  notifyWorkflowAdmins,
} from '../lib/workflowRecords.js';
import { getWorkflowProvider } from '../providers/storefrontProvider.js';
import * as authService from './authService.js';

async function requireDeliveryAgent(action) {
  const user = await authService.getSession();
  if (!user || user.role !== ROLES.DELIVERY) {
    throw new Error(`A delivery account is required to ${action}.`);
  }
  return user;
}

function getPickupRecord(db, task) {
  const donation = db.donations.find((entry) => entry.id === task.refId);
  if (!donation) {
    throw new Error(`Pickup task "${task.id}" references a missing donation.`);
  }
  return {
    ...task,
    donation: {
      id: donation.id,
      name: donation.name,
      phone: donation.phone,
      address: donation.address,
      area: donation.area,
      itemTypes: [...donation.itemTypes],
      estBags: donation.estBags,
      pickupDate: donation.pickupDate,
      status: donation.status,
      weightKg: donation.weightKg,
      photoUrl: donation.photoUrl,
      pickupNotes: donation.pickupNotes ?? null,
    },
  };
}

function getDeliveryRecord(db, task) {
  const order = db.orders.find((entry) => entry.id === task.refId);
  if (!order) throw new Error(`Delivery task "${task.id}" references a missing order.`);
  const customer = db.users.find((entry) => entry.id === order.customerId);
  const items = db.orderItems
    .filter((item) => item.orderId === order.id)
    .map((item) => {
      const product = db.products.find((entry) => entry.id === item.productId);
      if (!product) throw new Error(`Order item "${item.id}" references a missing product.`);
      return {
        id: item.id,
        productName: product.name,
        qty: item.qty,
        unitPrice: item.unitPrice,
        lineTotal: item.unitPrice * item.qty,
      };
    });
  const timeline = db.auditLogs
    .filter((entry) => (
      entry.objectType === 'order'
      && entry.objectId === order.id
      && entry.newValue?.status
      && entry.oldValue?.status !== entry.newValue.status
    ))
    .map((entry) => ({ status: entry.newValue.status, createdAt: entry.createdAt }))
    .sort((first, second) => first.createdAt.localeCompare(second.createdAt));

  return {
    ...task,
    order: {
      id: order.id,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      total: order.total,
      addressSnapshot: { ...order.addressSnapshot },
      customer: customer ? { name: customer.name, phone: customer.phone } : null,
      items,
      timeline: timeline.length ? timeline : [{ status: order.status, createdAt: order.createdAt }],
    },
  };
}

function validatePickupDetails(details) {
  const weightKg = Number(details?.weightKg);
  const notes = typeof details?.notes === 'string' ? details.notes.trim() : '';
  const photoUrl = details?.photoUrl;
  const match = typeof photoUrl === 'string'
    ? photoUrl.match(/^data:image\/(?:jpeg|png|gif|webp);base64,([A-Za-z0-9+/]+={0,2})$/)
    : null;

  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    throw new TypeError('Pickup weight must be a positive number of kilograms.');
  }
  if (!match || match[1].length % 4 !== 0) {
    throw new TypeError('A photo data URL is required to confirm pickup.');
  }
  const encoded = match[1];
  const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0;
  const photoBytes = Math.floor((encoded.length * 3) / 4) - padding;
  if (photoBytes > MAX_PICKUP_PHOTO_BYTES) {
    throw new RangeError('Pickup photos must be 5 MB or smaller.');
  }

  return {
    weightKg: Number(weightKg.toFixed(2)),
    photoUrl,
    notes,
  };
}

/**
 * Load pickup tasks assigned to the signed-in delivery agent, grouped by area.
 * @returns {Promise<object[]>} Pickup task groups with donation details.
 */
export async function getPickupTasks() {
  const agent = await requireDeliveryAgent('view pickup tasks');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const tasks = db.tasks
    .filter((task) => (
      task.type === 'pickup'
      && task.agentId === agent.id
      && [TASK_STATUS.ASSIGNED, TASK_STATUS.IN_PROGRESS].includes(task.status)
    ))
    .map((task) => getPickupRecord(db, task))
    .filter((task) => task.donation.status === DONATION_STATUS.SCHEDULED)
    .sort((first, second) => first.donation.pickupDate.localeCompare(second.donation.pickupDate));
  const groups = new Map();

  tasks.forEach((task) => {
    const area = task.donation.area;
    if (!groups.has(area)) groups.set(area, []);
    groups.get(area).push(task);
  });

  return [...groups.entries()].map(([area, entries]) => ({ area, tasks: entries }));
}

/**
 * Load one pickup task assigned to the signed-in delivery agent.
 * @param {string} id Pickup task UUID.
 * @returns {Promise<object|null>} Task details, or null when unavailable.
 */
export async function getPickupTask(id) {
  const agent = await requireDeliveryAgent('view pickup task details');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const task = db.tasks.find((entry) => (
    entry.id === id
    && entry.type === 'pickup'
    && entry.agentId === agent.id
  ));
  if (!task || ![TASK_STATUS.ASSIGNED, TASK_STATUS.IN_PROGRESS, TASK_STATUS.DONE].includes(task.status)) {
    return null;
  }
  const record = getPickupRecord(db, task);
  return [DONATION_STATUS.SCHEDULED, DONATION_STATUS.PICKED_UP].includes(record.donation.status)
    ? record
    : null;
}

/**
 * Confirm a scheduled donation pickup with measured weight, photo, and notes.
 * The action completes the assigned task and records the donation status change.
 * @param {string} taskId Pickup task UUID.
 * @param {{weightKg: number|string, photoUrl: string, notes?: string}} details Pickup evidence.
 * @returns {Promise<object>} Completed pickup task and updated donation details.
 */
export async function confirmPickup(taskId, details) {
  const agent = await requireDeliveryAgent('confirm a pickup');
  if (typeof taskId !== 'string' || !taskId.trim()) {
    throw new TypeError('A pickup task identifier is required.');
  }
  const normalized = validatePickupDetails(details);
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const task = db.tasks.find((entry) => (
    entry.id === taskId && entry.type === 'pickup' && entry.agentId === agent.id
  ));
  if (!task) throw new Error('The requested pickup task could not be found.');
  const donation = db.donations.find((entry) => entry.id === task.refId);
  if (!donation) throw new Error('The pickup task has no associated donation.');
  const previousDonationStatus = donation.status;
  const nextDonationStatus = assertTransition(
    'donation',
    previousDonationStatus,
    DONATION_STATUS.PICKED_UP,
  );
  const createdAt = new Date();
  const previousTaskStatus = task.status;

  if (task.status === TASK_STATUS.ASSIGNED) {
    task.status = assertTransition('task', task.status, TASK_STATUS.IN_PROGRESS);
    appendAudit(db, {
      userId: agent.id,
      objectType: 'task',
      objectId: task.id,
      action: 'task.startPickup',
      oldValue: { status: previousTaskStatus },
      newValue: { status: task.status },
    }, createdAt);
  }
  const completedTaskStatus = assertTransition('task', task.status, TASK_STATUS.DONE);
  task.status = completedTaskStatus;
  donation.status = nextDonationStatus;
  donation.weightKg = normalized.weightKg;
  donation.photoUrl = normalized.photoUrl;
  task.proofPhotoUrl = normalized.photoUrl;
  donation.pickupNotes = normalized.notes;

  appendAudit(db, {
    userId: agent.id,
    objectType: 'task',
    objectId: task.id,
    action: 'task.confirmPickup',
    oldValue: { status: TASK_STATUS.IN_PROGRESS },
    newValue: { status: task.status, donationId: donation.id },
  }, createdAt);
  appendAudit(db, {
    userId: agent.id,
    objectType: 'donation',
    objectId: donation.id,
    action: 'donation.confirmPickup',
    oldValue: { status: previousDonationStatus },
    newValue: {
      status: donation.status,
      weightKg: donation.weightKg,
      photoUrl: 'provided',
      pickupNotes: donation.pickupNotes,
    },
  }, createdAt);
  const payload = { donationId: donation.id, status: donation.status, weightKg: donation.weightKg };
  appendWorkflowNotification(db, donation.donorUserId, 'donation_picked_up', payload, createdAt);
  notifyWorkflowAdmins(db, 'admin_donation_picked_up', payload, createdAt);
  await provider.saveDatabase(db);
  return getPickupRecord(db, task);
}

/**
 * Load active delivery tasks assigned to the signed-in delivery agent, grouped by area.
 * @returns {Promise<object[]>} Delivery order task groups.
 */
export async function getDeliveryOrderTasks() {
  const agent = await requireDeliveryAgent('view delivery tasks');
  const db = await getWorkflowProvider().getDatabase();
  const activeStatuses = [TASK_STATUS.ASSIGNED, TASK_STATUS.IN_PROGRESS];
  const tasks = db.tasks
    .filter((task) => (
      task.type === 'delivery'
      && task.agentId === agent.id
      && activeStatuses.includes(task.status)
      && db.orders.some((order) => (
        order.id === task.refId
        && [ORDER_STATUS.CONFIRMED, ORDER_STATUS.PACKED, ORDER_STATUS.OUT_FOR_DELIVERY]
          .includes(order.status)
      ))
    ))
    .map((task) => getDeliveryRecord(db, task))
    .sort((first, second) => first.createdAt.localeCompare(second.createdAt));
  const groups = new Map();
  tasks.forEach((task) => {
    const area = task.order.addressSnapshot.area;
    if (!groups.has(area)) groups.set(area, []);
    groups.get(area).push(task);
  });
  return [...groups.entries()].map(([area, entries]) => ({ area, tasks: entries }));
}

/**
 * Load one delivery task assigned to the signed-in delivery agent.
 * @param {string} taskId Delivery task identifier.
 * @returns {Promise<object|null>} Task and order details or null.
 */
export async function getDeliveryOrderTask(taskId) {
  const agent = await requireDeliveryAgent('view delivery task details');
  const db = await getWorkflowProvider().getDatabase();
  const task = db.tasks.find((entry) => (
    entry.id === taskId && entry.type === 'delivery' && entry.agentId === agent.id
  ));
  if (!task) return null;
  const order = db.orders.find((entry) => entry.id === task.refId);
  if (!order || [ORDER_STATUS.CANCELLED, ORDER_STATUS.RETURNED].includes(order.status)) {
    return null;
  }
  return getDeliveryRecord(db, task);
}

/**
 * Dispatch a packed order by starting its assigned delivery task.
 * @param {string} taskId Delivery task identifier.
 * @returns {Promise<object>} Updated delivery task and order details.
 */
export async function dispatchOrder(taskId) {
  const agent = await requireDeliveryAgent('dispatch an order');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const task = db.tasks.find((entry) => (
    entry.id === taskId && entry.type === 'delivery' && entry.agentId === agent.id
  ));
  if (!task) throw new Error('The requested delivery task could not be found.');
  const order = db.orders.find((entry) => entry.id === task.refId);
  if (!order) throw new Error('The delivery task has no associated order.');

  const oldOrderStatus = order.status;
  const oldTaskStatus = task.status;
  const nextOrderStatus = assertTransition('order', order.status, ORDER_STATUS.OUT_FOR_DELIVERY);
  const nextTaskStatus = assertTransition('task', task.status, TASK_STATUS.IN_PROGRESS);
  const now = new Date();
  order.status = nextOrderStatus;
  task.status = nextTaskStatus;
  appendAudit(db, {
    userId: agent.id,
    objectType: 'order',
    objectId: order.id,
    action: 'order.dispatch',
    oldValue: { status: oldOrderStatus },
    newValue: { status: order.status },
  }, now);
  appendAudit(db, {
    userId: agent.id,
    objectType: 'task',
    objectId: task.id,
    action: 'task.dispatchOrder',
    oldValue: { status: oldTaskStatus },
    newValue: { status: task.status, orderId: order.id },
  }, now);
  appendWorkflowNotification(db, order.customerId, 'order_out_for_delivery', {
    orderId: order.id,
    status: order.status,
  }, now);
  await provider.saveDatabase(db);
  return getDeliveryRecord(db, task);
}

/**
 * Complete an assigned order delivery and record COD cash when applicable.
 * @param {string} taskId Delivery task identifier.
 * @param {{codAmount?: number|string}} details Delivery collection details.
 * @returns {Promise<object>} Completed delivery task and updated order.
 */
export async function deliverOrder(taskId, details = {}) {
  const agent = await requireDeliveryAgent('complete an order delivery');
  if (!details || typeof details !== 'object') {
    throw new TypeError('Delivery details are required.');
  }
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const task = db.tasks.find((entry) => (
    entry.id === taskId && entry.type === 'delivery' && entry.agentId === agent.id
  ));
  if (!task) throw new Error('The requested delivery task could not be found.');
  const order = db.orders.find((entry) => entry.id === task.refId);
  if (!order) throw new Error('The delivery task has no associated order.');
  let codAmount = null;
  if (order.paymentMethod === PAYMENT_METHOD.COD) {
    const rawAmount = details.codAmount;
    codAmount = typeof rawAmount === 'string' && rawAmount.trim() ? Number(rawAmount) : rawAmount;
    if (!Number.isInteger(codAmount) || codAmount !== order.total) {
      throw new RangeError('Collected COD amount must exactly match the integer-BDT order total.');
    }
    if (order.paymentStatus !== PAYMENT_STATUS.PENDING) {
      throw new Error('COD payment must still be pending before delivery is recorded.');
    }
  } else if (order.paymentStatus !== PAYMENT_STATUS.PAID) {
    throw new Error('The order must be paid before delivery is completed.');
  }

  const oldOrderValue = { status: order.status, paymentStatus: order.paymentStatus };
  const oldTaskStatus = task.status;
  const nextOrderStatus = assertTransition('order', order.status, ORDER_STATUS.DELIVERED);
  const nextTaskStatus = assertTransition('task', task.status, TASK_STATUS.DONE);
  const nextPaymentStatus = order.paymentMethod === PAYMENT_METHOD.COD
    ? assertTransition('payment', order.paymentStatus, PAYMENT_STATUS.PAID)
    : order.paymentStatus;
  const now = new Date();
  order.status = nextOrderStatus;
  order.paymentStatus = nextPaymentStatus;
  task.status = nextTaskStatus;
  task.codAmount = codAmount;
  appendAudit(db, {
    userId: agent.id,
    objectType: 'order',
    objectId: order.id,
    action: 'order.deliver',
    oldValue: oldOrderValue,
    newValue: { status: order.status, paymentStatus: order.paymentStatus, codAmount },
  }, now);
  appendAudit(db, {
    userId: agent.id,
    objectType: 'task',
    objectId: task.id,
    action: 'task.deliverOrder',
    oldValue: { status: oldTaskStatus },
    newValue: { status: task.status, orderId: order.id, codAmount },
  }, now);
  appendWorkflowNotification(db, order.customerId, 'order_delivered', {
    orderId: order.id,
    status: order.status,
    paymentStatus: order.paymentStatus,
  }, now);
  await provider.saveDatabase(db);
  return getDeliveryRecord(db, task);
}

/**
 * Fail an in-progress delivery with a required reason and return it to the admin queue.
 * @param {string} taskId Delivery task identifier.
 * @param {string} reason Reason the order could not be delivered.
 * @returns {Promise<object>} Failed delivery task and order details.
 */
export async function failOrder(taskId, reason) {
  const agent = await requireDeliveryAgent('report a failed delivery');
  const normalizedReason = typeof reason === 'string' ? reason.trim() : '';
  if (!normalizedReason) throw new TypeError('A delivery failure reason is required.');
  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const task = db.tasks.find((entry) => (
    entry.id === taskId && entry.type === 'delivery' && entry.agentId === agent.id
  ));
  if (!task) throw new Error('The requested delivery task could not be found.');
  const order = db.orders.find((entry) => entry.id === task.refId);
  if (!order) throw new Error('The delivery task has no associated order.');

  const oldOrderStatus = order.status;
  const oldTaskStatus = task.status;
  const nextOrderStatus = assertTransition('order', order.status, ORDER_STATUS.FAILED);
  const nextTaskStatus = assertTransition('task', task.status, TASK_STATUS.FAILED);
  const now = new Date();
  order.status = nextOrderStatus;
  task.status = nextTaskStatus;
  task.failureReason = normalizedReason;
  appendAudit(db, {
    userId: agent.id,
    objectType: 'order',
    objectId: order.id,
    action: 'order.fail',
    oldValue: { status: oldOrderStatus },
    newValue: { status: order.status, reason: normalizedReason },
  }, now);
  appendAudit(db, {
    userId: agent.id,
    objectType: 'task',
    objectId: task.id,
    action: 'task.failOrder',
    oldValue: { status: oldTaskStatus },
    newValue: { status: task.status, orderId: order.id, reason: normalizedReason },
  }, now);
  appendWorkflowNotification(db, order.customerId, 'order_delivery_failed', {
    orderId: order.id,
    status: order.status,
    reason: normalizedReason,
  }, now);
  notifyWorkflowAdmins(db, 'admin_order_delivery_failed', {
    orderId: order.id,
    status: order.status,
    reason: normalizedReason,
  }, now);
  await provider.saveDatabase(db);
  return getDeliveryRecord(db, task);
}
