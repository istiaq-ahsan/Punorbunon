import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it } from 'vitest';
import AdminPayoutsPage from '../src/pages/admin/AdminPayoutsPage.jsx';
import { EARNING_STATUS } from '../src/lib/constants.js';
import { readDb, writeDb } from '../src/providers/mock/db.js';
import { resetDemo } from '../src/providers/mock/seed.js';
import * as authService from '../src/services/authService.js';

describe('admin payouts page', () => {
  beforeEach(() => {
    localStorage.clear();
    resetDemo({ now: new Date('2026-12-18T10:00:00.000Z') });
  });

  it('requires confirmation before recording a payout as paid', async () => {
    await authService.signIn({
      email: 'admin@punorbunon.demo',
      password: 'demo1234',
    });
    const db = readDb();
    const accruedLine = db.earnings.find(
      (earning) => earning.status === EARNING_STATUS.ACCRUED,
    );
    db.earnings = db.earnings.filter((earning) => (
      earning.makerId === accruedLine.makerId
      && earning.status === EARNING_STATUS.ACCRUED
    ));
    db.payouts = [];
    writeDb(db);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <AdminPayoutsPage />
      </QueryClientProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Build draft batches' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Approve batch' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Mark paid' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(readDb().earnings.every(
      (earning) => earning.status === EARNING_STATUS.APPROVED,
    )).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Confirm payment' }));
    await waitFor(() => {
      expect(readDb().payouts[0].status).toBe('paid');
    });
    expect(readDb().payouts[0].reference).toMatch(/^DEMO-/);
    expect(await screen.findByText(/Mock reference: DEMO-/)).toBeInTheDocument();
  });
});
