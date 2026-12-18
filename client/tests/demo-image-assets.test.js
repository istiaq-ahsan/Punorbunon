import { beforeEach, describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import seedConfig from '../data/demo/seed-config.json';
import { demoImage, demoImageFiles } from '../src/lib/demoImages.js';
import { resetDemo } from '../src/providers/mock/seed.js';

const publicDemoPath = (relativePath) => resolve(process.cwd(), 'public', 'demo', relativePath);
const manifest = JSON.parse(readFileSync(publicDemoPath('manifest.json'), 'utf8'));

function manifestPaths(folder) {
  const entries = manifest[folder];
  if (folder === 'donations' || folder === 'orders') return entries;
  return entries.map((entry) => entry.url);
}

function removeBaseUrl(url) {
  const baseUrl = import.meta.env.BASE_URL;
  const relativePath = url.startsWith(baseUrl) ? url.slice(baseUrl.length) : url;
  return `/${relativePath.replace(/^\/+/, '')}`;
}

describe('demo image assets', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('keeps the manifest, deterministic helper, and files on disk in sync', () => {
    Object.entries(demoImageFiles).forEach(([folder, files]) => {
      expect(files.map((file, index) => removeBaseUrl(demoImage(folder, index))))
        .toEqual(manifestPaths(folder));
      expect(files.every((file) => file.endsWith('.jpg'))).toBe(true);

      const actualFiles = readdirSync(publicDemoPath(`${folder}/`)).sort();
      expect(actualFiles).toEqual([...new Set(files)].sort());
      files.forEach((file) => {
        expect(existsSync(publicDemoPath(`${folder}/${file}`))).toBe(true);
      });
    });
  });

  it('seeds only existing demo image URLs and cycles through available photos', () => {
    const db = resetDemo({ now: new Date('2026-12-18T10:00:00.000Z') });
    const seededUrls = {
      products: db.productImages.map((image) => image.url),
      makers: db.makerProfiles.map((maker) => maker.photoUrl),
      pieces: db.pieces.flatMap((piece) => piece.photos),
      donations: db.donations.map((donation) => donation.photoUrl).filter(Boolean),
      orders: db.tasks
        .filter((task) => task.type === 'delivery' && task.proofPhotoUrl)
        .map((task) => task.proofPhotoUrl),
      pickupTasks: db.tasks
        .filter((task) => task.type === 'pickup' && task.proofPhotoUrl)
        .map((task) => task.proofPhotoUrl),
    };

    expect(seededUrls.products).toHaveLength(seedConfig.counts.products);
    expect(seededUrls.makers).toHaveLength(seedConfig.counts.makers);
    expect(seededUrls.pieces).toHaveLength(seedConfig.counts.pieces);
    expect(seededUrls.donations).toHaveLength(12);
    expect(seededUrls.orders).toHaveLength(5);
    expect(seededUrls.pickupTasks).toEqual(seededUrls.donations);

    const uniqueImages = {
      products: 15,
      makers: 11,
      pieces: 15,
      donations: 5,
      orders: 5,
    };
    Object.entries(uniqueImages).forEach(([folder, count]) => {
      expect(new Set(seededUrls[folder]).size).toBe(count);
      seededUrls[folder].forEach((url) => {
        const path = removeBaseUrl(url).replace(/^\/demo\//, '');
        expect(existsSync(publicDemoPath(path))).toBe(true);
      });
    });
  });
});
