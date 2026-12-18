import { getStorefrontProvider } from '../providers/storefrontProvider.js';

/**
 * Load public active makers who have approved or listed pieces.
 * @returns {Promise<object[]>} Public maker directory records.
 */
export async function getMakers() {
  const provider = getStorefrontProvider();
  return provider.getMakers();
}

/**
 * Load one public maker profile and its approved or listed pieces.
 * @param {string} id Maker user identifier.
 * @returns {Promise<object|null>} Public maker profile or null when unavailable.
 */
export async function getMaker(id) {
  const provider = getStorefrontProvider();
  return provider.getMaker(id);
}
