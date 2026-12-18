import { beforeEach, describe, expect, it } from 'vitest';
import { format, parseISO } from 'date-fns';
import {
  BUNDLE_STATUS,
  DONATION_STATUS,
  MAX_PICKUP_PHOTO_BYTES,
  TASK_STATUS,
} from '../src/lib/constants.js';
import { resetDemo } from '../src/providers/mock/seed.js';
import { readDb } from '../src/providers/mock/db.js';
import * as authService from '../src/services/authService.js';
import * as bundleService from '../src/services/bundleService.js';
import * as donationService from '../src/services/donationService.js';
import * as taskService from '../src/services/taskService.js';

const fixedNow = new Date('2026-12-18T10:00:00.000Z');

async function submitGuestDonation() {
  const options = await donationService.getFormOptions();
  return donationService.submit({
    name: 'Fictional Donor',
    phone: '01700-123456',
    address: '12 Demo Street',
    area: options.areas[0],
    pickupDay: options.pickupDays[0],
    itemTypes: [options.itemTypes[0]],
    estBags: 2,
  });
}

async function signIn(email) {
  return authService.signIn({ email, password: 'demo1234' });
}

describe('donation-to-bundle workflow', () => {
  beforeEach(() => {
    localStorage.clear();
    resetDemo({ now: fixedNow });
  });

  it('accepts a guest donation using configured areas and pickup days with safe tracking', async () => {
    const options = await donationService.getFormOptions();
    const donation = await donationService.submit({
      name: 'Fictional Donor',
      phone: '01700-123456',
      address: '12 Demo Street',
      area: options.areas[0],
      pickupDay: options.pickupDays[0],
      itemTypes: [options.itemTypes[0]],
      estBags: '2',
    });
    const tracked = await donationService.getDonation(donation.id);
    const db = readDb();

    expect(donation.status).toBe(DONATION_STATUS.SUBMITTED);
    expect(format(parseISO(donation.pickupDate), 'EEE')).toBe(options.pickupDays[0]);
    expect(tracked.timeline.map((event) => event.status)).toEqual([DONATION_STATUS.SUBMITTED]);
    expect(tracked).not.toHaveProperty('phone');
    expect(tracked).not.toHaveProperty('address');
    expect(db.notifications.some((entry) => (
      entry.template === 'donation_submitted' && entry.userId === null
    ))).toBe(true);
    expect(db.notifications.some((entry) => entry.template === 'admin_donation_submitted')).toBe(true);
  });

  it('completes pickup, sorting, bundle creation, maker assignment, and donor tracking', async () => {
    const donation = await submitGuestDonation();
    await signIn('admin@punorbunon.demo');
    const agents = await donationService.getDeliveryAgents();
    const scheduled = await donationService.schedule(donation.id, agents[0].id);
    let db = readDb();
    const pickupTask = db.tasks.find((task) => (
      task.type === 'pickup' && task.refId === donation.id
    ));

    expect(scheduled.status).toBe(DONATION_STATUS.SCHEDULED);
    expect(pickupTask).toMatchObject({
      agentId: agents[0].id,
      status: TASK_STATUS.ASSIGNED,
    });

    await signIn('delivery@punorbunon.demo');
    const taskGroups = await taskService.getPickupTasks();
    expect(taskGroups.flatMap((group) => group.tasks).some((task) => task.id === pickupTask.id))
      .toBe(true);
    const completedTask = await donationService.confirmPickup(pickupTask.id, {
      weightKg: 2.5,
      photoUrl: 'data:image/png;base64,AAAA',
      notes: 'Fabric collected safely.',
    });
    expect(completedTask.status).toBe(TASK_STATUS.DONE);
    expect(completedTask.donation.status).toBe(DONATION_STATUS.PICKED_UP);
    expect(completedTask.donation.weightKg).toBe(2.5);
    expect(completedTask.proofPhotoUrl).toBe(completedTask.donation.photoUrl);

    await signIn('admin@punorbunon.demo');
    const sorted = await donationService.markSorted(donation.id, [
      { fabricType: 'cotton', grade: 'A', kg: 1.5 },
      { fabricType: 'denim', grade: 'B', kg: 1 },
    ]);
    expect(sorted.status).toBe(DONATION_STATUS.SORTED);
    expect(sorted.materialLines).toHaveLength(2);

    const bundle = await bundleService.create(donation.id);
    expect(bundle).toMatchObject({
      status: BUNDLE_STATUS.CREATED,
      totalKg: 2.5,
      materialLines: expect.arrayContaining([
        expect.objectContaining({ donationId: donation.id, bundleId: bundle.id }),
      ]),
    });
    const sortingQueue = await bundleService.getSortingQueue();
    const maker = sortingQueue.makers[0];
    const assignedBundle = await bundleService.assign(bundle.id, maker.id);
    expect(assignedBundle).toMatchObject({
      status: BUNDLE_STATUS.WITH_MAKER,
      makerId: maker.id,
    });

    const assignedDonation = readDb().donations.find((entry) => entry.id === donation.id);
    expect(assignedDonation.status).toBe(DONATION_STATUS.ASSIGNED);
    await signIn('maker@punorbunon.demo');
    expect((await bundleService.getMakerBundles()).some((entry) => entry.id === bundle.id)).toBe(true);

    const publicTracking = await donationService.getDonation(donation.id);
    expect(publicTracking.timeline.map((event) => event.status)).toEqual([
      DONATION_STATUS.SUBMITTED,
      DONATION_STATUS.SCHEDULED,
      DONATION_STATUS.PICKED_UP,
      DONATION_STATUS.SORTED,
      DONATION_STATUS.ASSIGNED,
    ]);
    expect(publicTracking).not.toHaveProperty('phone');

    db = readDb();
    expect(db.auditLogs.some((entry) => (
      entry.objectType === 'task' && entry.objectId === pickupTask.id
    ))).toBe(true);
    expect(db.notifications.some((entry) => (
      entry.template === 'bundle_assigned' && entry.userId === maker.id
    ))).toBe(true);
  });

  it('enforces admin and delivery roles plus pickup photo size limits', async () => {
    const donation = await submitGuestDonation();
    await signIn('maker@punorbunon.demo');
    await expect(donationService.schedule(donation.id, 'unknown-agent'))
      .rejects.toThrow(/admin account/);
    await expect(bundleService.create(donation.id)).rejects.toThrow(/admin account/);

    await signIn('admin@punorbunon.demo');
    const [agent] = await donationService.getDeliveryAgents();
    await donationService.schedule(donation.id, agent.id);
    const task = readDb().tasks.find((entry) => entry.refId === donation.id);

    await signIn('delivery@punorbunon.demo');
    const encodedBytes = Math.ceil((MAX_PICKUP_PHOTO_BYTES + 1) / 3) * 4;
    const oversizedPhoto = `data:image/png;base64,${'A'.repeat(encodedBytes)}`;
    await expect(taskService.confirmPickup(task.id, {
      weightKg: 2,
      photoUrl: oversizedPhoto,
      notes: '',
    })).rejects.toThrow(/5 MB or smaller/);
    expect(readDb().donations.find((entry) => entry.id === donation.id).status)
      .toBe(DONATION_STATUS.SCHEDULED);
  });

  it('requires a rejection reason and rejects only allowed current statuses', async () => {
    const donation = await submitGuestDonation();
    await signIn('admin@punorbunon.demo');
    await expect(donationService.reject(donation.id, '  ')).rejects.toThrow(/reason is required/);

    const rejected = await donationService.reject(donation.id, 'Not suitable for reuse.');
    expect(rejected.status).toBe(DONATION_STATUS.REJECTED);
    await expect(donationService.reject(donation.id, 'Another reason'))
      .rejects.toThrow(/Forbidden donation transition/);
  });
});
