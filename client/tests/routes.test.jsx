import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../src/app/AuthContext.jsx';
import { CartProvider } from '../src/app/CartContext.jsx';
import { LanguageProvider } from '../src/app/LanguageContext.jsx';
import AppRouter from '../src/app/router.jsx';
import { appRoutes } from '../src/app/routes.js';

function renderAppAt(path) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = render(
    <LanguageProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <CartProvider>
            <MemoryRouter
              future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
              initialEntries={[path]}
            >
              <AppRouter />
            </MemoryRouter>
          </CartProvider>
        </AuthProvider>
      </QueryClientProvider>
    </LanguageProvider>,
  );
  return { ...view, queryClient };
}

describe('app routes', () => {
  it('defines every planned route and the UI preview route', () => {
    expect(appRoutes).toHaveLength(57);
    expect(appRoutes.map(({ path }) => path)).toContain('/demo-guide');
    expect(appRoutes.map(({ path }) => path)).toContain('/admin/audit');
    expect(appRoutes.map(({ path }) => path)).toContain('/seller/pieces/:id');
    expect(appRoutes.map(({ path }) => path)).toContain('/donations/:id');
    expect(appRoutes.map(({ path }) => path)).toContain('/admin/messages');

    renderAppAt('/ui-preview');

    expect(screen.getByRole('heading', { name: 'UI kit preview' })).toBeInTheDocument();
  });

  it('renders a not-found state for a missing product slug', async () => {
    renderAppAt('/shop/sample-item');

    expect(await screen.findByText('We could not find this product.')).toBeInTheDocument();
  });

  it('renders the data-backed homepage', async () => {
    renderAppAt('/');

    expect(await screen.findByRole('heading', { name: 'Turn Waste into Opportunity' }))
      .toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Featured pieces' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'How it works' })).toBeInTheDocument();
  });

  it('shows an empty state when shop search has no matches', async () => {
    renderAppAt('/shop');

    fireEvent.change(await screen.findByRole('searchbox', { name: 'Search products' }), {
      target: { value: 'no-product-can-match-this' },
    });

    expect(await screen.findByText('No products match these filters.')).toBeInTheDocument();
  });
});
