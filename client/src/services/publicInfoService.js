import { getStorefrontProvider } from '../providers/storefrontProvider.js';

/**
 * Load public-page display metadata through the selected storefront provider.
 * @returns {Promise<object>} Public-page role, step, SDG, team, and contact metadata.
 */
export async function getPublicInfo() {
  return getStorefrontProvider().getPublicInfo();
}
