import { beforeEach, describe, expect, it } from 'vitest';
import {
  EARNING_STATUS,
  MAX_PIECE_PHOTO_BYTES,
  PIECE_REVIEW_CHECKS,
  PIECE_STATUS,
} from '../src/lib/constants.js';
import { priceSplit } from '../src/lib/priceSplit.js';
import { resetDemo } from '../src/providers/mock/seed.js';
import { readDb, writeDb } from '../src/providers/mock/db.js';
import { getDatabase } from '../src/providers/mock/workflowProvider.js';
import * as authService from '../src/services/authService.js';
import * as earningService from '../src/services/earningService.js';
import * as pieceService from '../src/services/pieceService.js';

const imageDataUrl = 'data:image/png;base64,AAAA';
const passingChecklist = Object.fromEntries(PIECE_REVIEW_CHECKS.map((check) => [check, true]));
const failedChecklist = Object.fromEntries(PIECE_REVIEW_CHECKS.map((check) => [check, false]));

async function signIn(email) {
  return authService.signIn({ email, password: 'demo1234' });
}

async function startAndSubmitPiece() {
  await signIn('maker@punorbunon.demo');
  const options = await pieceService.getSubmissionOptions();
  const bundle = options.bundles.find((entry) => entry.availableKg >= 0.1);
  const brief = options.briefs[0];
  const piece = await pieceService.start({ bundleId: bundle.id, briefId: brief.id });
  const submitted = await pieceService.submit(piece.id, {
    title: 'Reclaimed cotton pouch',
    story: 'A practical pouch made from saved cotton fabric.',
    materials: options.fabricTypes[0],
    kgUsed: 0.1,
    proposedPrice: 900,
    photos: [imageDataUrl],
  });
  return { piece: submitted, bundle };
}

describe('piece submission and review workflow', () => {
  beforeEach(() => {
    localStorage.clear();
    resetDemo();
  });

  it('keeps remake feedback, restarts the piece, and accrues earnings after approval', async () => {
    const { piece, bundle } = await startAndSubmitPiece();
    const originalBundleUsedKg = bundle.usedKg;
    await signIn('trainer@punorbunon.demo');

    expect(piece.status).toBe(PIECE_STATUS.SUBMITTED);
    expect((await pieceService.getTrainerReviewQueue()).some((entry) => entry.id === piece.id))
      .toBe(true);

    const note = 'Please reinforce the pouch corner seams and submit again.';
    const rejected = await pieceService.reject(piece.id, note, failedChecklist);
    expect(rejected).toMatchObject({
      status: PIECE_STATUS.REMAKE,
      reviewNote: note,
    });

    await signIn('maker@punorbunon.demo');
    const remake = await pieceService.getSellerPiece(piece.id);
    expect(remake.reviewHistory).toHaveLength(1);
    expect(remake.reviewHistory[0].note).toBe(note);
    expect((await pieceService.restart(piece.id)).status).toBe(PIECE_STATUS.IN_PROGRESS);
    const resubmitted = await pieceService.submit(piece.id, {
      title: 'Reinforced reclaimed cotton pouch',
      story: 'The corners are now reinforced for daily use.',
      materials: 'cotton',
      kgUsed: 0.1,
      proposedPrice: 900,
      photos: [imageDataUrl],
    });
    expect(resubmitted.status).toBe(PIECE_STATUS.SUBMITTED);
    expect(resubmitted.reviewHistory[0].note).toBe(note);

    await signIn('trainer@punorbunon.demo');
    const approved = await pieceService.approve(piece.id, passingChecklist);
    expect(approved).toMatchObject({
      status: PIECE_STATUS.APPROVED,
      kgUsed: 0.1,
      earning: {
        amount: priceSplit(900, readDb().settings).makerPay,
        status: EARNING_STATUS.ACCRUED,
      },
    });
    expect(approved.reviewHistory.map((review) => review.decision)).toEqual([
      'rejected',
      'approved',
    ]);

    const db = readDb();
    expect(db.bundles.find((entry) => entry.id === bundle.id).usedKg)
      .toBeCloseTo(originalBundleUsedKg + 0.1);
    expect(db.earnings.filter((entry) => entry.pieceId === piece.id)).toHaveLength(1);
    expect(db.auditLogs.some((entry) => (
      entry.objectType === 'earning'
      && entry.objectId === approved.earning.id
      && entry.action === 'earning.accrue'
    ))).toBe(true);

    await signIn('maker@punorbunon.demo');
    const dashboard = await earningService.getMakerDashboard();
    const ledger = await earningService.getMakerLedger();
    expect(dashboard.totalEarnings).toBe(
      ledger.lines.reduce((total, line) => total + line.amount, 0),
    );
    expect(ledger.lines.some((line) => line.pieceId === piece.id)).toBe(true);
  });

  it('shows only approved briefs and enforces reviewer cohort and checklist rules', async () => {
    const { piece } = await startAndSubmitPiece();
    await signIn('maker@punorbunon.demo');
    const briefs = await pieceService.getMakerBriefs();
    expect(briefs.every((brief) => brief.status === 'approved')).toBe(true);
    await expect(pieceService.approve(piece.id, passingChecklist))
      .rejects.toThrow(/trainer or admin account/);

    await signIn('trainer02@punorbunon.demo');
    expect((await pieceService.getTrainerReviewQueue()).some((entry) => entry.id === piece.id))
      .toBe(false);
    await expect(pieceService.approve(piece.id, passingChecklist))
      .rejects.toThrow(/cohorts/);

    await signIn('trainer@punorbunon.demo');
    await expect(pieceService.approve(piece.id, failedChecklist))
      .rejects.toThrow(/All review checks must pass/);
    await expect(pieceService.reject(piece.id, '  ', failedChecklist))
      .rejects.toThrow(/rejection note is required/);
    expect(readDb().pieces.find((entry) => entry.id === piece.id).status)
      .toBe(PIECE_STATUS.SUBMITTED);
  });

  it('rejects invalid photo data and material amounts without changing the piece status', async () => {
    await signIn('maker@punorbunon.demo');
    const options = await pieceService.getSubmissionOptions();
    const piece = await pieceService.start({
      bundleId: options.bundles[0].id,
      briefId: options.briefs[0].id,
    });

    await expect(pieceService.submit(piece.id, {
      title: 'Invalid piece',
      story: 'A test.',
      materials: options.fabricTypes[0],
      kgUsed: 0.15,
      proposedPrice: 900,
      photos: ['not-an-image'],
    })).rejects.toThrow(/valid image data URLs/);
    await expect(pieceService.submit(piece.id, {
      title: 'Invalid piece',
      story: 'A test.',
      materials: options.fabricTypes[0],
      kgUsed: 0.15,
      proposedPrice: 900,
      photos: [imageDataUrl],
    })).rejects.toThrow(/positive multiple/);
    const encodedBytes = Math.ceil((MAX_PIECE_PHOTO_BYTES + 1) / 3) * 4;
    await expect(pieceService.submit(piece.id, {
      title: 'Invalid piece',
      story: 'A test.',
      materials: options.fabricTypes[0],
      kgUsed: 0.1,
      proposedPrice: 900,
      photos: [`data:image/png;base64,${'A'.repeat(encodedBytes)}`],
    })).rejects.toThrow(/total 5 MB or less/);
    expect(readDb().pieces.find((entry) => entry.id === piece.id).status)
      .toBe(PIECE_STATUS.IN_PROGRESS);
  });

  it('accepts a saved local demo photo when submitting an in-progress seeded piece', async () => {
    const piece = readDb().pieces.find((entry) => entry.status === PIECE_STATUS.IN_PROGRESS);
    const maker = readDb().users.find((user) => user.id === piece.makerId);
    await signIn(maker.email);

    const submitted = await pieceService.submit(piece.id, {
      title: piece.title,
      story: piece.story,
      materials: piece.materials,
      kgUsed: 0.1,
      proposedPrice: 900,
      photos: piece.photos,
    });

    expect(submitted.photos).toEqual(piece.photos);
    expect(submitted.photos[0]).toMatch(/\/demo\/pieces\/piece-\d+-1\.jpg$/);
  });

  it('accepts a saved local demo photo when submitting an in-progress seeded piece', async () => {
    const piece = readDb().pieces.find((entry) => entry.status === PIECE_STATUS.IN_PROGRESS);
    const maker = readDb().users.find((user) => user.id === piece.makerId);
    await signIn(maker.email);

    const submitted = await pieceService.submit(piece.id, {
      title: piece.title,
      story: piece.story,
      materials: piece.materials,
      kgUsed: 0.1,
      proposedPrice: 900,
      photos: piece.photos,
    });

    expect(submitted.photos).toEqual(piece.photos);
    expect(submitted.photos[0]).toMatch(/\/demo\/pieces\/piece-\d+-1\.jpg$/);
  });

  it('loads seeded review and remake details with their material and note history', async () => {
    const db = readDb();
    const seededSubmission = db.pieces.find((piece) => piece.status === PIECE_STATUS.SUBMITTED);
    const seededRemake = db.pieces.find((piece) => piece.status === PIECE_STATUS.REMAKE);
    await signIn('trainer@punorbunon.demo');
    const trainerView = await pieceService.getTrainerReview(seededSubmission.id);
    expect(trainerView.proposedKgUsed).toBeGreaterThan(0);

    const maker = db.users.find((user) => user.id === seededRemake.makerId);
    await signIn(maker.email);
    const makerView = await pieceService.getSellerPiece(seededRemake.id);
    expect(makerView.reviewHistory[0].note).toBe(seededRemake.reviewNote);
  });

  it('migrates older demo pieces with review fields before services read them', async () => {
    const db = readDb();
    const submitted = db.pieces.find((piece) => piece.status === PIECE_STATUS.SUBMITTED);
    const remake = db.pieces.find((piece) => piece.status === PIECE_STATUS.REMAKE);
    delete submitted.proposedKgUsed;
    delete submitted.reviewChecklist;
    delete submitted.reviewHistory;
    delete remake.proposedKgUsed;
    delete remake.reviewChecklist;
    delete remake.reviewHistory;
    writeDb(db);

    const migrated = await getDatabase();
    expect(migrated.pieces.find((piece) => piece.id === submitted.id).proposedKgUsed)
      .toBeGreaterThan(0);
    expect(migrated.pieces.find((piece) => piece.id === remake.id).reviewHistory[0].note)
      .toBe(remake.reviewNote);
  });
});
