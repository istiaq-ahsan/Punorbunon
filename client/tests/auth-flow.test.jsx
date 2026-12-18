import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../src/app/AuthContext.jsx';
import { LanguageProvider } from '../src/app/LanguageContext.jsx';
import AppRouter from '../src/app/router.jsx';
import { signIn } from '../src/services/authService.js';
import { readDb } from '../src/providers/mock/db.js';

function renderAppAt(path) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = render(
    <LanguageProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter
            future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
            initialEntries={[path]}
          >
            <AppRouter />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    </LanguageProvider>,
  );
  return { ...view, queryClient };
}

beforeEach(() => {
  localStorage.clear();
});

describe('demo authentication and guarded layouts', () => {
  it.each([
    ['Admin', 'Admin dashboard'],
    ['Trainer', 'Trainer workspace'],
    ['Maker', 'Maker workspace'],
    ['Delivery', 'Delivery workspace'],
    ['Customer', 'Turn Waste into Opportunity'],
  ])('fills and signs in as the %s demo account', async (roleLabel, landingHeading) => {
    const { queryClient, unmount } = renderAppAt('/login');
    const accountButton = await screen.findByRole('button', { name: new RegExp(`Use ${roleLabel}`) });
    const signInButton = screen.getByRole('button', { name: 'Sign in' });

    fireEvent.click(accountButton);
    await waitFor(() => expect(signInButton).toBeEnabled());
    fireEvent.click(signInButton);

    expect(await screen.findByRole('heading', { name: landingHeading })).toBeInTheDocument();
    unmount();
    queryClient.clear();
  });

  it('shows a plain error for an incorrect password', async () => {
    renderAppAt('/login');
    fireEvent.click(await screen.findByRole('button', { name: /Use Admin/ }));
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong-password' } });
    const signInButton = screen.getByRole('button', { name: 'Sign in' });
    await waitFor(() => expect(signInButton).toBeEnabled());
    fireEvent.click(signInButton);

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
  });

  it('redirects an unauthenticated visitor to sign in and a seller away from admin', async () => {
    renderAppAt('/admin');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();

    localStorage.clear();
    await signIn({ email: 'maker@punorbunon.demo', password: 'demo1234' });
    const { queryClient, unmount } = renderAppAt('/admin');

    expect(await screen.findByRole('heading', { name: 'Maker workspace' })).toBeInTheDocument();
    unmount();
    queryClient.clear();
  });

  it('does not show a floating role switcher after sign in', async () => {
    renderAppAt('/login');
    fireEvent.click(await screen.findByRole('button', { name: /Use Trainer/ }));
    const signInButton = screen.getByRole('button', { name: 'Sign in' });
    await waitFor(() => expect(signInButton).toBeEnabled());
    fireEvent.click(signInButton);
    await screen.findByRole('heading', { name: 'Trainer workspace' });

    expect(screen.queryByRole('button', { name: 'Switch role' })).not.toBeInTheDocument();
  });

  it('registers a customer account and signs them in', async () => {
    renderAppAt('/register');
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Demo New Customer' } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'new@punorbunon.demo' } });
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '01700-999999' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'newdemo1234' } });
    const createAccountButton = screen.getByRole('button', { name: 'Create account' });
    await waitFor(() => expect(createAccountButton).toBeEnabled());
    fireEvent.click(createAccountButton);

    expect(await screen.findByRole('heading', { name: 'Turn Waste into Opportunity' }))
      .toBeInTheDocument();
    await waitFor(() => {
      expect(readDb().users.some((user) => user.email === 'new@punorbunon.demo')).toBe(true);
    });
  });
});
