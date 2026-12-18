import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { setActiveLanguage } from '../lib/i18n.js';

export const LANGUAGE_STORAGE_KEY = 'punorbunon_language';
const LanguageContext = createContext(null);

function getInitialLanguage() {
  const language = globalThis.localStorage?.getItem(LANGUAGE_STORAGE_KEY) === 'bn' ? 'bn' : 'en';
  setActiveLanguage(language);
  if (globalThis.document) document.documentElement.lang = language;
  return language;
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);

  const setLanguage = useCallback((nextLanguage) => {
    if (!['en', 'bn'].includes(nextLanguage)) {
      throw new RangeError(`Unsupported language "${nextLanguage}".`);
    }
    globalThis.localStorage?.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
    setActiveLanguage(nextLanguage);
    if (globalThis.document) document.documentElement.lang = nextLanguage;
    setLanguageState(nextLanguage);
  }, []);

  const value = useMemo(() => ({ language, setLanguage }), [language, setLanguage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider.');
  return context;
}
