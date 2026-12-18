import { beforeEach, describe, expect, it } from 'vitest';
import {
  MAKER_PROFILE_STATUS,
  ORDER_STATUS,
  PIECE_STATUS,
} from '../src/lib/constants.js';
import { DB_KEY } from '../src/providers/mock/db.js';
import { resetDemo } from '../src/providers/mock/seed.js';
import { getImpactCounters } from '../src/services/kpiService.js';
import { getMaker, getMakers } from '../src/services/makerService.js';
import { getProduct, getProducts } from '../src/services/productService.js';
import { addItem } from '../src/services/cartService.js';
import { CART_KEY } from '../src/providers/mock/cartProvider.js';

const fixedNow = new Date('2026-12-18T10:00:00.000Z');

describe('storefront services', () => {
  beforeEach(() => {
    localStorage.clear();
    resetDemo({ now: fixedNow });
  });

  it('combines product filters, sorts results, and supports empty results', async () => {
    const products = await getProducts();
    const target = products.find((product) => product.category.slug === 'bags');

    const filtered = await getProducts({
      category: target.category.slug,
      maker: target.maker.id,
      minPrice: target.price,
      maxPrice: target.price,
      query: target.name,
      sort: 'price-asc',
    });

    expect(filtered.map((product) => product.id)).toContain(target.id);
    expect(filtered.every((product) => (
      product.category.slug === target.category.slug
      && product.maker.id === target.maker.id
      && product.price === target.price
      && product.name.toLowerCase().includes(target.name.toLowerCase())
    ))).toBe(true);
    expect(await getProducts({ query: 'no-product-can-match-this' })).toEqual([]);
    expect(filtered).toEqual([...filtered].sort((first, second) => first.price - second.price));
  });

  it('returns published product detail with safe public maker data', async () => {
    const product = await getProduct('patchwork-tote-bag');

    expect(product).toMatchObject({
      name: 'Patchwork Tote Bag',
      category: { slug: 'bags' },
      maker: { name: expect.any(String), story: expect.any(String) },
    });
    expect(product.images.length).toBeGreaterThan(0);
    expect(product.maker).not.toHaveProperty('phone');
    expect(product.maker).not.toHaveProperty('address');
    expect(product.maker).not.toHaveProperty('payoutAccount');
  });

  it('shows only active makers and approved or listed pieces without contact data', async () => {
    const db = JSON.parse(localStorage.getItem(DB_KEY));
    const makers = await getMakers();

    expect(makers.length).toBeGreaterThan(0);
    makers.forEach((maker) => {
      expect(maker).not.toHaveProperty('phone');
      expect(maker).not.toHaveProperty('address');
      expect(JSON.stringify(maker)).not.toMatch(/phone|address|payoutAccount/i);
      const expectedPieceIds = db.pieces
        .filter((piece) => (
          piece.makerId === maker.id
          && [PIECE_STATUS.APPROVED, PIECE_STATUS.LISTED].includes(piece.status)
        ))
        .map((piece) => piece.id);
      expect(maker.pieces.map((piece) => piece.id)).toEqual(expectedPieceIds);
    });

    const profile = await getMaker(makers[0].id);
    expect(profile).toEqual(makers[0]);
    expect(db.makerProfiles.find((entry) => entry.userId === profile.id).status)
      .toBe(MAKER_PROFILE_STATUS.ACTIVE);
  });

  it('computes impact totals from pieces, trained makers, and delivered order items', async () => {
    const db = JSON.parse(localStorage.getItem(DB_KEY));
    const counters = await getImpactCounters();
    const deliveredOrderIds = new Set(
      db.orders.filter((order) => order.status === ORDER_STATUS.DELIVERED).map((order) => order.id),
    );

    expect(counters).toEqual({
      kgReused: db.pieces
        .filter((piece) => [
          PIECE_STATUS.APPROVED,
          PIECE_STATUS.LISTED,
          PIECE_STATUS.SOLD,
        ].includes(piece.status))
        .reduce((total, piece) => total + piece.kgUsed, 0),
      makersTrained: db.makerProfiles.filter((profile) => [
        MAKER_PROFILE_STATUS.SAMPLE_PASSED,
        MAKER_PROFILE_STATUS.ACTIVE,
        MAKER_PROFILE_STATUS.INACTIVE,
      ].includes(profile.status)).length,
      piecesSold: db.orderItems
        .filter((item) => deliveredOrderIds.has(item.orderId))
        .reduce((total, item) => total + item.qty, 0),
    });
  });

  it('adds an in-stock product to the demo cart', async () => {
    const product = (await getProducts()).find((entry) => entry.stock > 0);
    const cart = await addItem(product.id);

    expect(cart.itemCount).toBe(1);
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0]).toMatchObject({
      productId: product.id,
      quantity: 1,
      product: { id: product.id },
      lineTotal: product.price,
    });
    expect(JSON.parse(localStorage.getItem(CART_KEY))).toEqual({
      items: [{ productId: product.id, quantity: 1 }],
    });
  });
});
