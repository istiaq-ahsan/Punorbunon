import { addDays, isValid, startOfDay, subDays } from 'date-fns';
import catalogue from '../../../data/demo/catalogue.json';
import people from '../../../data/demo/people.json';
import seedConfig from '../../../data/demo/seed-config.json';
import defaultSettings from '../../../data/demo/settings.json';
import {
  BUNDLE_STATUS,
  DESIGN_BRIEF_STATUS,
  DONATION_STATUS,
  EARNING_STATUS,
  MAKER_PROFILE_STATUS,
  MATERIAL_WEIGHT_STEP_KG,
  NOTIFICATION_CHANNEL,
  NOTIFICATION_STATUS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  PIECE_REVIEW_CHECKS,
  PIECE_STATUS,
  PAYOUT_STATUS,
  ROLES,
  TASK_STATUS,
  USER_STATUS,
} from '../../lib/constants.js';
import { demoImage } from '../../lib/demoImages.js';
import { priceSplit } from '../../lib/priceSplit.js';
import { clearDb, createEmptyDb, writeDb } from './db.js';

const { counts } = seedConfig;

function makeIdFactory() {
  let next = 1;
  return () => `00000000-0000-4000-8000-${String(next++).padStart(12, '0')}`;
}

function mulberry32(seed) {
  return function nextRandom() {
    let value = (seed += 0x6d2b79f5);
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function createDateTools(now) {
  if (!(now instanceof Date) || !isValid(now)) {
    throw new TypeError('Seed date must be a valid Date.');
  }

  const today = startOfDay(now);
  return {
    iso: (daysFromToday = 0) => addDays(today, daysFromToday).toISOString(),
    date: (daysFromToday = 0) => addDays(today, daysFromToday).toISOString().slice(0, 10),
    isoDaysAgo: (daysAgo = 0) => subDays(today, daysAgo).toISOString(),
  };
}

function makeEmail(role, index) {
  if (role === ROLES.ADMIN) return 'admin@punorbunon.demo';
  if (role === ROLES.TRAINER && index === 0) return 'trainer@punorbunon.demo';
  if (role === ROLES.DELIVERY && index === 0) return 'delivery@punorbunon.demo';
  if (role === ROLES.SELLER && index === 0) return 'maker@punorbunon.demo';
  if (role === ROLES.CUSTOMER && index === 0) return 'customer@punorbunon.demo';

  const prefix = role === ROLES.SELLER ? 'maker' : role;
  return `${prefix}${String(index + 1).padStart(2, '0')}@punorbunon.demo`;
}

function createSeedData(now) {
  const db = createEmptyDb();
  const id = makeIdFactory();
  const random = mulberry32(seedConfig.randomSeed);
  const dates = createDateTools(now);
  const randomInt = (min, max) => min + Math.floor(random() * (max - min + 1));
  const pick = (items) => items[randomInt(0, items.length - 1)];
  let phoneNumber = 1;

  db.settings = structuredClone(defaultSettings);

  function addUser(role, name, index) {
    const user = {
      id: id(),
      role,
      email: makeEmail(role, index),
      password: 'demo1234',
      phone: `01700-${String(phoneNumber++).padStart(6, '0')}`,
      name,
      language: index % 2 === 0 ? 'en' : 'bn',
      status: USER_STATUS.ACTIVE,
      createdAt: dates.isoDaysAgo(120 - index),
    };
    db.users.push(user);
    return user;
  }

  addUser(ROLES.ADMIN, 'Demo Administrator', 0);
  const trainers = people.trainers.map((name, index) => addUser(ROLES.TRAINER, name, index));
  const deliveryAgents = people.deliveryAgents.map((name, index) => (
    addUser(ROLES.DELIVERY, name, index)
  ));
  const makerUsers = people.makers.map((name, index) => addUser(ROLES.SELLER, name, index));
  const customers = people.customers.map((name, index) => addUser(ROLES.CUSTOMER, name, index));

  const addressByUserId = new Map();
  customers.forEach((customer, index) => {
    const address = {
      id: id(),
      userId: customer.id,
      line: `House ${index + 1}, Fictional Lane`,
      area: pick(db.settings.areas),
      city: 'Chattogram',
      isDefault: true,
    };
    db.addresses.push(address);
    addressByUserId.set(customer.id, address);
  });

  const cohort = {
    id: id(),
    trainerId: trainers[0].id,
    name: 'Chattogram Maker Cohort',
    startDate: dates.date(-100),
  };
  db.cohorts.push(cohort);

  const makerStatuses = [
    ...Array(8).fill(MAKER_PROFILE_STATUS.ACTIVE),
    ...Array(2).fill(MAKER_PROFILE_STATUS.SAMPLE_PASSED),
    ...Array(2).fill(MAKER_PROFILE_STATUS.APPLICANT),
  ];
  const makerProfiles = makerUsers.map((user, index) => {
    const status = makerStatuses[index];
    const profile = {
      id: id(),
      userId: user.id,
      displayName: user.name,
      story: `${user.name} makes useful pieces from reclaimed fabric and locally sourced offcuts.`,
      photoUrl: demoImage('makers', index),
      consentRecordedAt: dates.isoDaysAgo(110 - index),
      status,
      cohortId: cohort.id,
      payoutMethod: index % 2 === 0 ? 'bkash' : 'nagad',
      payoutAccount: user.phone,
      skillStart: status === MAKER_PROFILE_STATUS.APPLICANT ? null : 2 + (index % 2),
      skillEnd: status === MAKER_PROFILE_STATUS.APPLICANT ? null : 3 + (index % 2),
    };
    db.makerProfiles.push(profile);
    db.cohortMembers.push({
      id: id(),
      cohortId: cohort.id,
      makerId: user.id,
    });
    return profile;
  });

  for (let index = 0; index < counts.trainingSessions; index += 1) {
    const session = {
      id: id(),
      cohortId: cohort.id,
      date: dates.date(-70 + index * 28),
      topic: index === 0 ? 'Fabric sorting and care' : 'Basic stitching and finishing',
      materials: ['reclaimed fabric', 'thread', 'sample pieces'],
    };
    db.trainingSessions.push(session);
    makerUsers.forEach((maker, makerIndex) => {
      db.attendance.push({
        id: id(),
        sessionId: session.id,
        makerId: maker.id,
        present: (makerIndex + index) % 5 !== 0,
      });
    });
  }

  const donationStatuses = [
    DONATION_STATUS.SUBMITTED,
    DONATION_STATUS.SCHEDULED,
    DONATION_STATUS.PICKED_UP,
    DONATION_STATUS.SORTED,
    DONATION_STATUS.ASSIGNED,
    DONATION_STATUS.REJECTED,
  ];
  const donations = Array.from({ length: counts.donations }, (_, index) => {
    const source = index < 5 ? 'factory' : 'household';
    const status = donationStatuses[index % donationStatuses.length];
    const donorCustomerIndex = index >= 5 && index < 11 ? index - 5 : null;
    const donor = donorCustomerIndex === null ? null : customers[donorCustomerIndex];
    const assignedToAgent = [
      DONATION_STATUS.SCHEDULED,
      DONATION_STATUS.PICKED_UP,
      DONATION_STATUS.SORTED,
      DONATION_STATUS.ASSIGNED,
    ].includes(status);
    const itemIndex = randomInt(0, people.itemTypes.length - 1);
    const hasPickup = [
      DONATION_STATUS.PICKED_UP,
      DONATION_STATUS.SORTED,
      DONATION_STATUS.ASSIGNED,
    ].includes(status);
    const donation = {
      id: id(),
      donorUserId: donor?.id ?? null,
      name: donor?.name ?? (source === 'factory' ? `Fictional Factory ${index + 1}` : `Guest Donor ${index + 1}`),
      phone: donor?.phone ?? `01700-${String(900001 + index).padStart(6, '0')}`,
      area: pick(db.settings.areas),
      address: donor
        ? addressByUserId.get(donor.id).line
        : `${source === 'factory' ? 'Offcut collection point' : 'Fictional Lane'} ${index + 1}`,
      itemTypes: [
        people.itemTypes[itemIndex],
        people.itemTypes[(itemIndex + 1) % people.itemTypes.length],
      ],
      estBags: randomInt(1, 4),
      pickupDate: dates.date(status === DONATION_STATUS.SUBMITTED ? randomInt(1, 7) : -randomInt(0, 30)),
      slot: index % 2 === 0 ? 'morning' : 'afternoon',
      source,
      batchId: source === 'factory' ? `FACTORY-BATCH-${String(index + 1).padStart(2, '0')}` : null,
      status,
      rejectReason: status === DONATION_STATUS.REJECTED ? 'Items are not suitable for fabric reuse.' : null,
      agentId: assignedToAgent ? deliveryAgents[index % deliveryAgents.length].id : null,
      weightKg: hasPickup ? Number((2 + random() * 38).toFixed(1)) : null,
      photoUrl: hasPickup ? demoImage('donations', index) : null,
      createdAt: dates.isoDaysAgo(randomInt(1, 80)),
    };
    db.donations.push(donation);
    return donation;
  });

  const bundleStatuses = [
    BUNDLE_STATUS.CREATED,
    BUNDLE_STATUS.CREATED,
    ...Array(12).fill(BUNDLE_STATUS.WITH_MAKER),
    BUNDLE_STATUS.CONSUMED,
  ];
  const bundles = Array.from({ length: counts.bundles }, (_, index) => {
    const status = bundleStatuses[index];
    const makerProfile = index >= 2 ? makerProfiles[(index - 2) % makerProfiles.length] : null;
    const totalKg = randomInt(2, 40);
    const bundle = {
      id: id(),
      code: `BND-${String(index + 1).padStart(4, '0')}`,
      makerId: makerProfile?.userId ?? null,
      totalKg,
      usedKg: status === BUNDLE_STATUS.CONSUMED
        ? totalKg
        : status === BUNDLE_STATUS.WITH_MAKER ? randomInt(0, totalKg - 1) : 0,
      status,
      createdAt: dates.isoDaysAgo(75 - index),
    };
    db.bundles.push(bundle);
    return bundle;
  });

  const materialDonations = donations.filter((donation) => [
    DONATION_STATUS.PICKED_UP,
    DONATION_STATUS.SORTED,
    DONATION_STATUS.ASSIGNED,
  ].includes(donation.status));
  for (let index = 0; index < counts.materialLines; index += 1) {
    const bundleIndex = Math.floor(index / 2);
    const bundle = bundles[bundleIndex];
    const firstLine = index % 2 === 0;
    const kg = firstLine ? Math.floor(bundle.totalKg / 2) : bundle.totalKg - Math.floor(bundle.totalKg / 2);
    db.materialLines.push({
      id: id(),
      donationId: materialDonations[index % materialDonations.length].id,
      fabricType: people.fabricTypes[index % people.fabricTypes.length],
      grade: ['A', 'B', 'C'][index % 3],
      kg,
      bundleId: bundle.id,
      createdAt: dates.isoDaysAgo(60 - index),
    });
  }

  const approvedBriefs = [];
  for (let index = 0; index < 10; index += 1) {
    const brief = {
      id: id(),
      title: catalogue.additionalProductNames[index % catalogue.additionalProductNames.length],
      category: catalogue.categories[index % catalogue.categories.length].name,
      spec: 'Use reclaimed fabric; include reinforced seams and a clean finish.',
      status: index < 8 ? DESIGN_BRIEF_STATUS.APPROVED : DESIGN_BRIEF_STATUS.DRAFT,
      createdAt: dates.isoDaysAgo(90 - index),
    };
    db.designBriefs.push(brief);
    if (brief.status === DESIGN_BRIEF_STATUS.APPROVED) approvedBriefs.push(brief);
  }

  const pieceStatusCounts = [
    [PIECE_STATUS.BRIEFED, 5],
    [PIECE_STATUS.IN_PROGRESS, 5],
    [PIECE_STATUS.SUBMITTED, 5],
    [PIECE_STATUS.APPROVED, 5],
    [PIECE_STATUS.REMAKE, 5],
    [PIECE_STATUS.LISTED, 30],
    [PIECE_STATUS.SOLD, 5],
  ];
  const pieceStatuses = pieceStatusCounts.flatMap(([status, amount]) => Array(amount).fill(status));
  const pieces = Array.from({ length: counts.pieces }, (_, index) => {
    const status = pieceStatuses[index];
    const bundle = bundles[2 + (index % makerProfiles.length)];
    const maker = makerUsers.find((user) => user.id === bundle.makerId);
    const listedPieceIndex = pieceStatusCounts.slice(0, 5).reduce((sum, [, amount]) => sum + amount, 0);
    const sampleIndex = index - listedPieceIndex;
    const sample = sampleIndex >= 0 && sampleIndex < catalogue.samples.length
      ? catalogue.samples[sampleIndex]
      : null;
    const price = sample?.price ?? [400, 600, 900, 1500, 350, 500, 700, 1100, 1400, 300][index % 10];
    const hasReview = [
      PIECE_STATUS.APPROVED,
      PIECE_STATUS.REMAKE,
      PIECE_STATUS.LISTED,
      PIECE_STATUS.SOLD,
    ].includes(status);
    const reviewedAt = hasReview ? dates.isoDaysAgo(40 - (index % 35)) : null;
    const reviewNote = status === PIECE_STATUS.REMAKE
      ? 'Please reinforce the handle seam and resubmit.'
      : null;
    const reviewChecklist = hasReview
      ? Object.fromEntries(PIECE_REVIEW_CHECKS.map((check) => [
        check,
        status !== PIECE_STATUS.REMAKE,
      ]))
      : null;
    const proposedKgUsed = [
      PIECE_STATUS.IN_PROGRESS,
      PIECE_STATUS.SUBMITTED,
      PIECE_STATUS.REMAKE,
    ].includes(status) ? MATERIAL_WEIGHT_STEP_KG : null;
    const piece = {
      id: id(),
      makerId: maker.id,
      bundleId: bundle.id,
      briefId: approvedBriefs[index % approvedBriefs.length].id,
      title: sample?.name ?? `Handmade Reclaimed Fabric Piece ${String(index + 1).padStart(2, '0')}`,
      story: `${maker.name} transformed reclaimed cloth into a practical, long-lasting piece.`,
      materials: people.fabricTypes[index % people.fabricTypes.length],
      kgUsed: [
        PIECE_STATUS.APPROVED,
        PIECE_STATUS.LISTED,
        PIECE_STATUS.SOLD,
      ].includes(status) ? Number((0.5 + (index % 3) * 0.25).toFixed(2)) : 0,
      proposedKgUsed,
      photos: [demoImage('pieces', index)],
      proposedPrice: price,
      status,
      reviewedBy: hasReview ? trainers[0].id : null,
      reviewNote,
      reviewChecklist,
      reviewHistory: hasReview ? [{
        decision: status === PIECE_STATUS.REMAKE ? 'rejected' : 'approved',
        note: reviewNote,
        checklist: reviewChecklist,
        reviewedBy: trainers[0].id,
        reviewedAt,
      }] : [],
      reviewedAt,
      createdAt: dates.isoDaysAgo(55 - (index % 50)),
    };
    db.pieces.push(piece);
    return piece;
  });

  const categoryIds = new Map();
  catalogue.categories.forEach((category) => {
    const record = { id: id(), ...category };
    db.categories.push(record);
    categoryIds.set(record.slug, record.id);
  });

  const listedPieces = pieces.filter((piece) => [
    PIECE_STATUS.LISTED,
    PIECE_STATUS.SOLD,
  ].includes(piece.status));
  const productPrices = [400, 600, 900, 1500, 350, 500, 700, 1100, 1400, 300];
  const productStockOutIndices = new Set([12, 22, 32]);
  const products = Array.from({ length: counts.products }, (_, index) => {
    const sample = catalogue.samples[index] ?? null;
    const category = sample
      ? catalogue.categories.find((entry) => entry.slug === sample.category)
      : catalogue.categories[index % catalogue.categories.length];
    const name = sample?.name
      ?? `${catalogue.additionalProductNames[(index - catalogue.samples.length) % catalogue.additionalProductNames.length]} ${String(index + 1).padStart(2, '0')}`;
    const price = sample?.price ?? productPrices[(index - catalogue.samples.length) % productPrices.length];
    const isPreorder = index >= catalogue.samples.length && index < catalogue.samples.length + 6;
    const product = {
      id: id(),
      pieceId: listedPieces[index % listedPieces.length].id,
      slug: sample?.slug ?? name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      categoryId: categoryIds.get(category.slug),
      name,
      description: 'Made by hand from reclaimed fabric by a Punorbunon maker.',
      price,
      stock: productStockOutIndices.has(index) ? 0 : randomInt(1, 8),
      isPreorder,
      expectedDate: isPreorder ? dates.date(randomInt(7, 28)) : null,
      publishedAt: dates.isoDaysAgo(30 + (index % 50)),
    };
    db.products.push(product);
    db.productImages.push({
      id: id(),
      productId: product.id,
      url: demoImage('products', index),
      sort: 0,
    });
    return product;
  });

  const orderStatuses = [
    ORDER_STATUS.PLACED,
    ORDER_STATUS.CONFIRMED,
    ORDER_STATUS.PACKED,
    ORDER_STATUS.OUT_FOR_DELIVERY,
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.FAILED,
    ORDER_STATUS.CANCELLED,
    ORDER_STATUS.RETURNED,
  ];
  const codOrderIndexes = new Set([4, 13, 22, 31, 39]);
  const orderItemsByOrder = new Map();
  const orders = Array.from({ length: counts.orders }, (_, index) => {
    const customer = customers[index % 10];
    const orderId = id();
    const status = orderStatuses[index % orderStatuses.length];
    const paymentMethod = codOrderIndexes.has(index)
      ? 'cod'
      : index % 2 === 0 ? 'bkash' : 'nagad';
    const itemCount = status === ORDER_STATUS.DELIVERED ? 3 : 1;
    const items = [];
    let subtotal = 0;

    for (let itemIndex = 0; itemIndex < itemCount; itemIndex += 1) {
      const product = products[(index * 3 + itemIndex) % products.length];
      const qty = 1 + ((index + itemIndex) % 2);
      const split = priceSplit(product.price, db.settings);
      const orderItem = {
        id: id(),
        orderId,
        productId: product.id,
        qty,
        unitPrice: product.price,
        makerPay: split.makerPay,
        packagingFees: split.packagingFees,
        marketing: split.marketing,
        contribution: split.contribution,
      };
      subtotal += product.price * qty;
      items.push(orderItem);
      db.orderItems.push(orderItem);
    }
    orderItemsByOrder.set(orderId, items);

    let paymentStatus = PAYMENT_STATUS.PENDING;
    if (status === ORDER_STATUS.DELIVERED) paymentStatus = PAYMENT_STATUS.PAID;
    else if (status === ORDER_STATUS.RETURNED) paymentStatus = PAYMENT_STATUS.REFUNDED;
    else if (status === ORDER_STATUS.FAILED) paymentStatus = PAYMENT_STATUS.FAILED;
    else if (status === ORDER_STATUS.CANCELLED && paymentMethod !== 'cod') {
      paymentStatus = PAYMENT_STATUS.REFUNDED;
    } else if (status !== ORDER_STATUS.PLACED && paymentMethod !== 'cod') {
      paymentStatus = PAYMENT_STATUS.PAID;
    }

    const address = addressByUserId.get(customer.id);
    const order = {
      id: orderId,
      customerId: customer.id,
      status,
      subtotal,
      deliveryFee: db.settings.deliveryFee,
      total: subtotal + db.settings.deliveryFee,
      paymentMethod,
      paymentStatus,
      addressSnapshot: {
        line: address.line,
        area: address.area,
        city: address.city,
      },
      agentId: status === ORDER_STATUS.PLACED || status === ORDER_STATUS.CANCELLED
        ? null
        : deliveryAgents[index % deliveryAgents.length].id,
      createdAt: dates.isoDaysAgo(index + 1),
    };
    db.orders.push(order);
    return order;
  });

  const pickupTaskStatuses = new Map([
    [DONATION_STATUS.SCHEDULED, TASK_STATUS.ASSIGNED],
    [DONATION_STATUS.PICKED_UP, TASK_STATUS.DONE],
    [DONATION_STATUS.SORTED, TASK_STATUS.DONE],
    [DONATION_STATUS.ASSIGNED, TASK_STATUS.DONE],
  ]);
  donations.filter((donation) => pickupTaskStatuses.has(donation.status)).forEach((donation) => {
    db.tasks.push({
      id: id(),
      type: 'pickup',
      refId: donation.id,
      agentId: donation.agentId,
      status: pickupTaskStatuses.get(donation.status),
      codAmount: null,
      proofPhotoUrl: donation.photoUrl,
      failureReason: null,
      createdAt: donation.createdAt,
    });
  });

  const orderTaskStatuses = new Map([
    [ORDER_STATUS.CONFIRMED, TASK_STATUS.ASSIGNED],
    [ORDER_STATUS.PACKED, TASK_STATUS.ASSIGNED],
    [ORDER_STATUS.OUT_FOR_DELIVERY, TASK_STATUS.IN_PROGRESS],
    [ORDER_STATUS.DELIVERED, TASK_STATUS.DONE],
    [ORDER_STATUS.FAILED, TASK_STATUS.FAILED],
  ]);
  orders.forEach((order, index) => {
    if (!orderTaskStatuses.has(order.status)) return;
    db.tasks.push({
      id: id(),
      type: 'delivery',
      refId: order.id,
      agentId: order.agentId,
      status: orderTaskStatuses.get(order.status),
      codAmount: order.paymentMethod === 'cod' && order.status === ORDER_STATUS.DELIVERED
        ? order.total
        : null,
      proofPhotoUrl: order.status === ORDER_STATUS.DELIVERED
        ? demoImage('orders', index)
        : null,
      failureReason: order.status === ORDER_STATUS.FAILED ? 'Customer was unavailable.' : null,
      createdAt: order.createdAt,
    });
  });

  const listableProductPrice = new Map();
  products.forEach((product) => {
    if (!listableProductPrice.has(product.pieceId)) {
      listableProductPrice.set(product.pieceId, product.price);
    }
  });
  const earningStatuses = [
    EARNING_STATUS.ACCRUED,
    EARNING_STATUS.APPROVED,
    EARNING_STATUS.HELD,
    EARNING_STATUS.PAID,
  ];
  const earnings = pieces.filter((piece) => [
    PIECE_STATUS.APPROVED,
    PIECE_STATUS.LISTED,
    PIECE_STATUS.SOLD,
  ].includes(piece.status)).map((piece, index) => {
    const unitPrice = listableProductPrice.get(piece.id) ?? piece.proposedPrice;
    const earning = {
      id: id(),
      makerId: piece.makerId,
      pieceId: piece.id,
      amount: priceSplit(unitPrice, db.settings).makerPay,
      status: earningStatuses[index % earningStatuses.length],
      payoutId: null,
      kind: 'earning',
      createdAt: piece.reviewedAt,
    };
    db.earnings.push(earning);
    return earning;
  });

  const payoutGroups = new Map();
  earnings.forEach((earning) => {
    if (earning.status === EARNING_STATUS.ACCRUED) return;
    const status = earning.status === EARNING_STATUS.PAID
      ? PAYOUT_STATUS.PAID
      : earning.status === EARNING_STATUS.HELD ? PAYOUT_STATUS.DRAFT : PAYOUT_STATUS.APPROVED;
    const key = `${earning.makerId}:${status}`;
    if (!payoutGroups.has(key)) {
      payoutGroups.set(key, { makerId: earning.makerId, status, earnings: [] });
    }
    payoutGroups.get(key).earnings.push(earning);
  });
  payoutGroups.forEach((group) => {
    const profile = makerProfiles.find((entry) => entry.userId === group.makerId);
    const payout = {
      id: id(),
      makerId: group.makerId,
      amount: group.earnings.reduce((sum, earning) => sum + earning.amount, 0),
      method: profile.payoutMethod,
      reference: group.status === PAYOUT_STATUS.PAID ? `DEMO-${db.payouts.length + 1}` : null,
      status: group.status,
      paidAt: group.status === PAYOUT_STATUS.PAID ? dates.isoDaysAgo(5) : null,
      createdAt: dates.isoDaysAgo(10),
    };
    db.payouts.push(payout);
    group.earnings.forEach((earning) => {
      earning.payoutId = payout.id;
    });
  });

  const deliveredItems = db.orderItems.filter((item) => {
    const order = orders.find((entry) => entry.id === item.orderId);
    return order.status === ORDER_STATUS.DELIVERED;
  });
  for (let index = 0; index < counts.reviews; index += 1) {
    const orderItem = deliveredItems[index % deliveredItems.length];
    const order = orders.find((entry) => entry.id === orderItem.orderId);
    db.reviews.push({
      id: id(),
      orderItemId: orderItem.id,
      customerId: order.customerId,
      rating: 3 + (index % 3),
      text: ['Thoughtfully made and useful.', 'Lovely fabric and careful stitching.', 'A meaningful gift.'][index % 3],
      createdAt: dates.isoDaysAgo(2 + index),
    });
  }

  for (let index = 0; index < 20; index += 1) {
    db.notifications.push({
      id: id(),
      userId: index % 2 === 0 ? customers[index % customers.length].id : makerUsers[index % makerUsers.length].id,
      channel: index % 2 === 0 ? NOTIFICATION_CHANNEL.IN_APP : NOTIFICATION_CHANNEL.CONSOLE,
      template: index % 2 === 0 ? 'demo_order_update' : 'demo_piece_update',
      payload: { message: 'A demo update is available in your workspace.' },
      status: index % 4 === 0 ? NOTIFICATION_STATUS.QUEUED : NOTIFICATION_STATUS.SENT,
      createdAt: dates.isoDaysAgo(index),
    });
  }

  return db;
}

/**
 * Build and persist deterministic demo data using the fixed seed configuration.
 * @param {object} [options] Optional storage provider and current date.
 * @param {Storage} [options.storage] localStorage-compatible provider.
 * @param {Date} [options.now] Date used as the relative seed-date anchor.
 * @returns {object} Seeded database.
 */
export function seed({ storage = globalThis.localStorage, now = new Date() } = {}) {
  return writeDb(createSeedData(now), storage);
}

/**
 * Clear and restore the deterministic demo database.
 * @param {object} [options] Optional storage provider and current date.
 * @param {Storage} [options.storage] localStorage-compatible provider.
 * @param {Date} [options.now] Date used as the relative seed-date anchor.
 * @returns {object} Reset database.
 */
export function resetDemo({ storage = globalThis.localStorage, now = new Date() } = {}) {
  clearDb(storage);
  return seed({ storage, now });
}
