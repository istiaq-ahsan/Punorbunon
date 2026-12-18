import { getCartProvider } from '../providers/storefrontProvider.js';
import * as productService from './productService.js';

async function hydrateCart(cart) {
  const products = cart.items.length ? await productService.getProducts() : [];
  const items = cart.items.map((item) => {
    const product = products.find((entry) => entry.id === item.productId);
    if (!product) {
      throw new Error(`Cart product "${item.productId}" is no longer available.`);
    }
    return {
      ...item,
      product,
      lineTotal: product.price * item.quantity,
    };
  });

  return {
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: items.reduce((total, item) => total + item.lineTotal, 0),
  };
}

/**
 * Load the current cart with product details and calculated subtotal.
 * @returns {Promise<object>} Hydrated cart summary.
 */
export async function getCart() {
  const provider = getCartProvider();
  return hydrateCart(await provider.getCart());
}

/**
 * Add a product to the demo cart.
 * @param {string} productId Product identifier.
 * @param {number} [quantity] Positive item quantity.
 * @returns {Promise<object>} Updated cart and total item count.
 */
export async function addItem(productId, quantity = 1) {
  if (typeof productId !== 'string' || !productId.trim()) {
    throw new TypeError('A product identifier is required.');
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new RangeError('Cart quantity must be a positive whole number.');
  }
  const provider = getCartProvider();
  await provider.addItem(productId, quantity);
  return getCart();
}

/**
 * Update an existing cart line and recalculate cart totals.
 * @param {string} productId Product identifier.
 * @param {number} quantity Positive item quantity.
 * @returns {Promise<object>} Updated hydrated cart.
 */
export async function updateItem(productId, quantity) {
  if (typeof productId !== 'string' || !productId.trim()) {
    throw new TypeError('A product identifier is required.');
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new RangeError('Cart quantity must be a positive whole number.');
  }
  const provider = getCartProvider();
  await provider.updateItem(productId, quantity);
  return getCart();
}

/**
 * Remove a product from the current cart and recalculate totals.
 * @param {string} productId Product identifier.
 * @returns {Promise<object>} Updated hydrated cart.
 */
export async function removeItem(productId) {
  if (typeof productId !== 'string' || !productId.trim()) {
    throw new TypeError('A product identifier is required.');
  }
  const provider = getCartProvider();
  await provider.removeItem(productId);
  return getCart();
}

/**
 * Clear all items from the current cart.
 * @returns {Promise<object>} Empty hydrated cart.
 */
export async function clearCart() {
  const provider = getCartProvider();
  await provider.clearCart();
  return getCart();
}
