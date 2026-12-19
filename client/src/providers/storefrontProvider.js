import * as mockCartProvider from './mock/cartProvider.js';
import * as mockOrderProvider from './mock/orderProvider.js';
import * as mockPaymentProvider from './mock/paymentProvider.js';
import * as mockStorefrontProvider from './mock/storefrontProvider.js';
import * as mockWorkflowProvider from './mock/workflowProvider.js';
import * as mockContactProvider from './mock/contactProvider.js';

function getProvider(mockProvider, providerName) {
  const dataMode = import.meta.env.VITE_DATA_MODE || 'demo';
  if (dataMode === 'demo') {
    return mockProvider;
  }
  if (dataMode === 'live') {
    throw new Error(`Live ${providerName} data is not available until Phase 2.`);
  }
  throw new Error(`Unsupported VITE_DATA_MODE: ${dataMode}.`);
}

/**
 * Select the storefront data provider for the configured runtime mode.
 * @returns {object} Storefront provider matching the configured data mode.
 */
export function getStorefrontProvider() {
  return getProvider(mockStorefrontProvider, 'storefront');
}

/**
 * Select the cart provider for the configured runtime mode.
 * @returns {object} Cart provider matching the configured data mode.
 */
export function getCartProvider() {
  return getProvider(mockCartProvider, 'cart');
}

/**
 * Select the order provider for the configured runtime mode.
 * @returns {object} Order provider matching the configured data mode.
 */
export function getOrderProvider() {
  return getProvider(mockOrderProvider, 'order');
}

/**
 * Select the payment provider for the configured runtime mode.
 * @returns {object} Payment provider matching the configured data mode.
 */
export function getPaymentProvider() {
  return getProvider(mockPaymentProvider, 'payment');
}

/**
 * Select the donation, pickup, and bundle workflow provider.
 * @returns {object} Workflow provider for the configured runtime mode.
 */
export function getWorkflowProvider() {
  return getProvider(mockWorkflowProvider, 'donation workflow');
}

/**
 * Select the contact-message provider for the configured runtime mode.
 * @returns {object} Contact-message provider for the configured data mode.
 */
export function getContactProvider() {
  return getProvider(mockContactProvider, 'contact message');
}
