import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import en from '../src/i18n/en.json';
import bn from '../src/i18n/bn.json';
import { LanguageProvider, LANGUAGE_STORAGE_KEY, useLanguage } from '../src/app/LanguageContext.jsx';
import LanguageToggle from '../src/components/layout/LanguageToggle.jsx';
import { formatBDT, formatNumber } from '../src/lib/format.js';
import { t } from '../src/lib/i18n.js';

function LanguageView() {
  const { language } = useLanguage();
  return (
    <div>
      <p>{t('home.heroTitle')}</p>
      <p>{formatBDT(1200)}</p>
      <p>{formatNumber(1200, 0)}</p>
      <span>{language}</span>
      <LanguageToggle />
    </div>
  );
}

describe('language support', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
  });

  it('switches and persists Bangla, including translated copy and numerals', () => {
    render(
      <LanguageProvider>
        <LanguageView />
      </LanguageProvider>,
    );

    expect(screen.getByText(en['home.heroTitle'])).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: en['language.switchToBangla'] }));

    expect(screen.getByText(bn['home.heroTitle'])).toBeInTheDocument();
    expect(screen.getByText('BDT ১,২০০')).toBeInTheDocument();
    expect(screen.getByText('১,২০০')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('bn');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('bn');
  });

  it('provides a Bangla translation for every English key', () => {
    expect(Object.keys(bn).sort()).toEqual(Object.keys(en).sort());
    expect(Object.values(bn).every((value) => value.trim().length > 0)).toBe(true);
  });
});
