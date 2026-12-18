import en from '../i18n/en.json';
import bn from '../i18n/bn.json';

let activeLanguage = 'en';

export function getActiveLanguage() {
  return activeLanguage;
}

export function setActiveLanguage(language) {
  if (!['en', 'bn'].includes(language)) {
    throw new RangeError(`Unsupported language "${language}".`);
  }
  activeLanguage = language;
}

export function t(key, values = {}) {
  const catalog = activeLanguage === 'bn' ? bn : en;
  const message = catalog[key] ?? en[key] ?? key;
  return Object.entries(values).reduce(
    (result, [name, value]) => result.split(`{{${name}}}`).join(String(value)),
    message,
  );
}
