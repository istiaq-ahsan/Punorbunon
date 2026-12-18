import { format, formatDistance, isValid, parseISO } from 'date-fns';
import { bn, enUS } from 'date-fns/locale';
import { getActiveLanguage, t } from './i18n.js';

function getNumberLocale() {
  return getActiveLanguage() === 'bn' ? 'bn-BD' : 'en-US';
}

function getDateLocale() {
  return getActiveLanguage() === 'bn' ? bn : enUS;
}

/**
 * Format a whole-BDT amount using the active language's numerals.
 * @param {number} amount Integer amount in BDT.
 * @returns {string} Formatted amount, such as "BDT 1,200".
 */
export function formatBDT(amount) {
  if (!Number.isInteger(amount)) {
    throw new TypeError('BDT amount must be an integer.');
  }

  return `${t('currency.bdt')} ${new Intl.NumberFormat(getNumberLocale()).format(amount)}`;
}

/**
 * Format an ISO date relative to a base date.
 * @param {string|Date} value ISO date string or Date.
 * @param {Date} [baseDate] Date to compare against.
 * @returns {string} Relative date with a past/future suffix.
 */
export function formatRelativeDate(value, baseDate = new Date()) {
  const date = value instanceof Date ? value : parseISO(value);
  if (!isValid(date) || !isValid(baseDate)) {
    throw new RangeError('Both dates must be valid.');
  }

  return formatDistance(date, baseDate, { addSuffix: true, locale: getDateLocale() });
}

/**
 * Format a finite numeric value with an English thousands separator.
 * @param {number} value Number to format.
 * @param {number} [maximumFractionDigits] Maximum decimal places to show.
 * @returns {string} Formatted numeric value.
 */
export function formatNumber(value, maximumFractionDigits = 1) {
  if (!Number.isFinite(value)) {
    throw new TypeError('Value must be a finite number.');
  }
  return new Intl.NumberFormat(getNumberLocale(), { maximumFractionDigits }).format(value);
}

/**
 * Format an ISO date for a product detail view using the active language.
 * @param {string} value ISO date string.
 * @returns {string} Localized English date.
 */
export function formatFullDate(value) {
  const date = parseISO(value);
  if (!isValid(date)) {
    throw new RangeError('Date must be a valid ISO date string.');
  }
  return format(date, 'd MMM yyyy', { locale: getDateLocale() });
}
