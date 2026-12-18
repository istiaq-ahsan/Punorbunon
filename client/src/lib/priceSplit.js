import defaultSettings from '../../data/demo/settings.json';

const defaultSplit = defaultSettings.split;

/**
 * Calculate the integer-BDT maker share and per-piece contribution.
 * @param {number} price Retail price in whole BDT.
 * @param {object} [settings] Split settings or the complete settings object.
 * @returns {{makerPay: number, packagingFees: number, marketing: number, contribution: number, marginPct: number, negative: boolean}}
 */
export function priceSplit(price, settings = defaultSplit) {
  if (!Number.isInteger(price) || price < 0) {
    throw new RangeError('Price must be a non-negative integer amount of BDT.');
  }

  const split = settings.split || settings;
  const makerSharePct = split.makerSharePct ?? defaultSplit.makerSharePct;
  const packagingFees = split.packagingFees ?? defaultSplit.packagingFees;
  const marketing = split.marketing ?? defaultSplit.marketing;

  if (!Number.isFinite(makerSharePct) || makerSharePct < 0 || makerSharePct > 100) {
    throw new RangeError('Maker share percentage must be between 0 and 100.');
  }
  if (!Number.isInteger(packagingFees) || packagingFees < 0) {
    throw new RangeError('Packaging and fees must be a non-negative integer amount of BDT.');
  }
  if (!Number.isInteger(marketing) || marketing < 0) {
    throw new RangeError('Marketing must be a non-negative integer amount of BDT.');
  }

  const makerPay = Math.round((price * makerSharePct) / 100);
  const contribution = price - makerPay - packagingFees - marketing;
  const marginPct = price === 0 ? 0 : Number(((contribution / price) * 100).toFixed(1));

  return {
    makerPay,
    packagingFees,
    marketing,
    contribution,
    marginPct,
    negative: contribution < 0,
  };
}

export default priceSplit;
