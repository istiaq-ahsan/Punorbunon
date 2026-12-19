import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from '../src/app/LanguageContext.jsx';
import AboutPage from '../src/pages/public/AboutPage.jsx';
import ContactPage from '../src/pages/public/ContactPage.jsx';
import HowItWorksPage from '../src/pages/public/HowItWorksPage.jsx';
import ImpactPage from '../src/pages/public/ImpactPage.jsx';

function renderPage(Page) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <LanguageProvider>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <Page />
        </MemoryRouter>
      </QueryClientProvider>
    </LanguageProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
});

describe('public information pages', () => {
  it('renders the how-it-works page', async () => {
    renderPage(HowItWorksPage);
    expect(await screen.findByRole('heading', { name: 'From donated fabric to new opportunities' }))
      .toBeInTheDocument();
  });

  it('renders the impact page', async () => {
    renderPage(ImpactPage);
    expect(await screen.findByRole('heading', { name: 'Our impact' })).toBeInTheDocument();
  });

  it('renders the about page', async () => {
    renderPage(AboutPage);
    expect(await screen.findByRole('heading', { name: 'Turning reused fabric into opportunity' }))
      .toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Istiaq Ahsan Romi' }))
      .toHaveAttribute('src', expect.stringContaining('/demo/cover/istiaq.jpeg'));
    expect(screen.getByRole('img', { name: 'Sumaiya Sultana Oishee' }))
      .toHaveAttribute('src', expect.stringContaining('/demo/cover/oishee.jpeg'));
    expect(screen.getByText('CEO, CTO')).toBeInTheDocument();
    expect(screen.getByText('COO, CFO')).toBeInTheDocument();
  });

  it('renders the contact page', async () => {
    renderPage(ContactPage);
    expect(await screen.findByRole('heading', { name: 'Contact us' })).toBeInTheDocument();
  });
});
