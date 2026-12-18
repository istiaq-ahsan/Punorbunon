import { PIECE_STATUS } from '../../lib/constants.js';
import { readDb } from './db.js';
import { seed } from './seed.js';

export const CART_KEY = 'punorbunon_cart_v1';

function readCart() {
  if (!globalThis.localStorage) {
    throw new Error('localStorage is required for the demo cart.');
  }
  const serialized = globalThis.localStorage?.getItem(CART_KEY);
  if (serialized === null || serialized === undefined) {
    return { items: [] };
  }

  const cart = JSON.parse(serialized);
  if (
    !cart
    || !Array.isArray(cart.items)
    || cart.items.some((item) => (
      typeof item?.productId !== 'string'
      || !Number.isInteger(item.quantity)
      || item.quantity < 1
    ))
    || new Set(cart.items.map((item) => item.productId)).size !== cart.items.length
  ) {
    throw new Error('Stored demo cart is invalid.');
  }
  return cart;
}

function getPublicProduct(db, productId) {
  const product = db.products.find((entry) => entry.id === productId);
  const piece = product && db.pieces.find((entry) => entry.id === product.pieceId);
  if (
    !product
    || !product.publishedAt
    || !piece
    || ![PIECE_STATUS.LISTED, PIECE_STATUS.SOLD].includes(piece.status)
  ) {
    throw new Error('This product is no longer available.');
  }
  return product;
}

function getDatabase() {
  return readDb() ?? seed();
}

function saveCart(cart) {
  globalThis.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  return {
    ...cart,
    itemCount: cart.items.reduce((total, item) => total + item.quantity, 0),
  };
}

/**
 * Read the current browser's demo cart.
 * @returns {Promise<object>} Cart entries containing product identifiers and quantities.
 */
export async function getCart() {
  const cart = readCart();
  return {
    ...cart,
    itemCount: cart.items.reduce((total, item) => total + item.quantity, 0),
  };
}

/**
 * Add an available public product to the current browser's demo cart.
 * @param {string} productId Product identifier.
 * @param {number} quantity Positive item quantity.
 * @returns {Promise<object>} Updated cart and total item count.
 */
export async function addItem(productId, quantity) {
  if (!globalThis.localStorage) {
    throw new Error('localStorage is required for the demo cart.');
  }

  const product = getPublicProduct(getDatabase(), productId);
  const cart = readCart();
  const existing = cart.items.find((item) => item.productId === productId);
  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  if (!product.isPreorder && nextQuantity > product.stock) {
    throw new Error('There is not enough stock for this quantity.');
  }

  if (existing) {
    existing.quantity = nextQuantity;
  } else {
    cart.items.push({ productId, quantity });
  }
  return saveCart(cart);
}

/**
 * Set the quantity of an existing demo cart item.
 * @param {string} productId Product identifier.
 * @param {number} quantity Positive item quantity.
 * @returns {Promise<object>} Updated cart.
 */
export async function updateItem(productId, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new RangeError('Cart quantity must be a positive whole number.');
  }
  const product = getPublicProduct(getDatabase(), productId);
  if (!product.isPreorder && quantity > product.stock) {
    throw new Error('There is not enough stock for this quantity.');
  }

  const cart = readCart();
  const existing = cart.items.find((item) => item.productId === productId);
  if (!existing) {
    throw new Error('The product is not in the demo cart.');
  }
  existing.quantity = quantity;
  return saveCart(cart);
}

/**
 * Remove an item from the current demo cart.
 * @param {string} productId Product identifier.
 * @returns {Promise<object>} Updated cart.
 */
export async function removeItem(productId) {
  const cart = readCart();
  const remainingItems = cart.items.filter((item) => item.productId !== productId);
  if (remainingItems.length === cart.items.length) {
    throw new Error('The product is not in the demo cart.');
  }
  cart.items = remainingItems;
  return saveCart(cart);
}

/**
 * Empty the current demo cart.
 * @returns {Promise<object>} Empty cart.
 */
export async function clearCart() {
  return saveCart({ items: [] });
}
