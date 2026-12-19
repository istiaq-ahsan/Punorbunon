import { beforeEach, describe, expect, it } from 'vitest';
import catalogue from '../data/demo/catalogue.json';
import seedConfig from '../data/demo/seed-config.json';
import {
  DONATION_STATUS,
  MAKER_PROFILE_STATUS,
  ORDER_STATUS,
  PIECE_STATUS,
  ROLES,
} from '../src/lib/constants.js';
import { priceSplit } from '../src/lib/priceSplit.js';
import { DB_KEY, readDb } from '../src/providers/mock/db.js';
import { resetDemo } from '../src/providers/mock/seed.js';

const fixedNow = new Date('2026-12-18T10:00:00.000Z');

function countBy(records, field) {
  return records.reduce((counts, record) => {
    counts[record[field]] = (counts[record[field]] || 0) + 1;
    return counts;
  }, {});
}

describe('demo seed', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('persists deterministic data when reset repeatedly', () => {
    const first = resetDemo({ now: fixedNow });
    const firstSerialized = localStorage.getItem(DB_KEY);
    const second = resetDemo({ now: fixedNow });

    expect(second).toEqual(first);
    expect(localStorage.getItem(DB_KEY)).toBe(firstSerialized);
    expect(readDb()).toEqual(second);
    expect(second.version).toBe(3);
  });

  it('discards older stores before demo providers reseed them', () => {
    localStorage.setItem('punorbunon_db_v1', JSON.stringify({
      version: 1,
      products: [{ image: 'stale' }],
    }));
    localStorage.setItem('punorbunon_db_v2', JSON.stringify({
      version: 2,
      products: [{ image: 'stale' }],
    }));

    expect(readDb()).toBeNull();
    expect(localStorage.getItem('punorbunon_db_v1')).toBeNull();
    expect(localStorage.getItem('punorbunon_db_v2')).toBeNull();

    const db = resetDemo({ now: fixedNow });
    expect(db.version).toBe(3);
    expect(db.contactMessages).toEqual([]);
    expect(localStorage.getItem(DB_KEY)).not.toBeNull();
  });

  it('matches PRD counts, status coverage, catalogue, and demo logins', () => {
    const db = resetDemo({ now: fixedNow });
    const roleCounts = countBy(db.users, 'role');

    expect(roleCounts).toEqual({
      [ROLES.ADMIN]: seedConfig.counts.admins,
      [ROLES.TRAINER]: seedConfig.counts.trainers,
      [ROLES.DELIVERY]: seedConfig.counts.deliveryAgents,
      [ROLES.SELLER]: seedConfig.counts.makers,
      [ROLES.CUSTOMER]: seedConfig.counts.customers,
    });
    expect(db.users.find((user) => user.role === ROLES.ADMIN).email).toBe('admin@punorbunon.demo');
    expect(db.users.find((user) => user.role === ROLES.TRAINER).email).toBe('trainer@punorbunon.demo');
    expect(db.users.find((user) => user.role === ROLES.DELIVERY).email).toBe('delivery@punorbunon.demo');
    expect(db.users.find((user) => user.role === ROLES.SELLER).email).toBe('maker@punorbunon.demo');
    expect(db.users.find((user) => user.role === ROLES.CUSTOMER).email).toBe('customer@punorbunon.demo');
    expect(db.users.every((user) => user.password === 'demo1234')).toBe(true);

    expect(db.donations).toHaveLength(seedConfig.counts.donations);
    expect(db.materialLines).toHaveLength(seedConfig.counts.materialLines);
    expect(db.bundles).toHaveLength(seedConfig.counts.bundles);
    expect(db.pieces).toHaveLength(seedConfig.counts.pieces);
    expect(db.products).toHaveLength(seedConfig.counts.products);
    expect(db.orders).toHaveLength(seedConfig.counts.orders);
    expect(db.reviews).toHaveLength(seedConfig.counts.reviews);
    expect(db.categories).toHaveLength(catalogue.categories.length);
    expect(db.bundles.every((bundle) => bundle.totalKg >= 2 && bundle.totalKg <= 40)).toBe(true);
    expect([...new Set(db.materialLines.map((line) => line.grade))].sort()).toEqual(['A', 'B', 'C']);

    const donationCounts = countBy(db.donations, 'status');
    Object.values(DONATION_STATUS).forEach((status) => {
      expect(donationCounts[status]).toBeGreaterThanOrEqual(3);
    });
    const pieceCounts = countBy(db.pieces, 'status');
    Object.values(PIECE_STATUS).forEach((status) => {
      expect(pieceCounts[status]).toBeGreaterThanOrEqual(5);
    });
      expect(db.pieces.filter((piece) => piece.status === PIECE_STATUS.REMAKE && piece.reviewNote)).toHaveLength(5);
    const orderCounts = countBy(db.orders, 'status');
    Object.values(ORDER_STATUS).forEach((status) => {
      expect(orderCounts[status]).toBeGreaterThan(0);
    });

    const makerStatusCounts = countBy(db.makerProfiles, 'status');
    expect(makerStatusCounts[MAKER_PROFILE_STATUS.ACTIVE]).toBe(8);
    expect(makerStatusCounts[MAKER_PROFILE_STATUS.SAMPLE_PASSED]).toBe(2);
    expect(makerStatusCounts[MAKER_PROFILE_STATUS.APPLICANT]).toBe(2);
    expect(db.cohorts).toHaveLength(1);
    expect(db.cohortMembers.filter((member) => member.cohortId === db.cohorts[0].id)).toHaveLength(12);
    expect([...new Set(db.donations.filter((donation) => donation.donorUserId).map((donation) => donation.donorUserId))]).toHaveLength(6);
    expect([...new Set(db.orders.map((order) => order.customerId))]).toHaveLength(10);

    expect(db.donations.filter((donation) => donation.source === 'factory')).toHaveLength(5);
    expect(new Set(db.donations.filter((donation) => donation.batchId).map((donation) => donation.batchId))).toHaveLength(5);
    expect(db.orders.filter((order) => order.paymentMethod === 'cod')).toHaveLength(5);
    expect(new Set(db.orders.map((order) => order.paymentMethod))).toEqual(new Set(['bkash', 'nagad', 'cod']));
    expect(db.products.filter((product) => product.isPreorder)).toHaveLength(6);
    expect(db.products.filter((product) => product.stock === 0)).toHaveLength(3);
    expect(Math.min(...db.products.map((product) => product.price))).toBe(150);
    expect(Math.max(...db.products.map((product) => product.price))).toBe(1500);
    expect(db.reviews.every((review) => review.rating >= 3 && review.rating <= 5)).toBe(true);

    catalogue.samples.forEach((sample) => {
      const product = db.products.find((entry) => entry.slug === sample.slug);
      expect(product).toMatchObject({ name: sample.name, price: sample.price });
    });
    expect(priceSplit(150, db.settings).contribution).toBe(-75);
  });
});
