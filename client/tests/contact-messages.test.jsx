import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from '../src/app/LanguageContext.jsx';
import AdminMessagesPage from '../src/pages/admin/AdminMessagesPage.jsx';
import ContactPage from '../src/pages/public/ContactPage.jsx';
import { resetDemo } from '../src/providers/mock/seed.js';
import { signIn } from '../src/services/authService.js';
import { readDb, writeDb } from '../src/providers/mock/db.js';

function createQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

beforeEach(() => {
  localStorage.clear();
});

describe('contact messages', () => {
  it('validates, saves, and confirms a contact message', async () => {
    const queryClient = createQueryClient();
    render(
      <LanguageProvider>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <ContactPage />
          </MemoryRouter>
        </QueryClientProvider>
      </LanguageProvider>,
    );

    await screen.findByText('These contact details are placeholders and are not active.');
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Demo Visitor' } });
    fireEvent.change(screen.getByLabelText('Phone or email'), {
      target: { value: 'visitor@example.test' },
    });
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Question' } });
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: 'I would like to learn about becoming a maker.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save message' }));

    expect(await screen.findByText('Your message was saved in the demo. It was not sent.'))
      .toBeInTheDocument();
    expect(readDb().contactMessages).toHaveLength(1);
    expect(readDb().contactMessages[0]).toMatchObject({
      name: 'Demo Visitor',
      contact: 'visitor@example.test',
      subject: 'Question',
      isRead: false,
    });
    queryClient.clear();
  });

  it('renders admin messages and marks one as read', async () => {
    resetDemo();
    await signIn({ email: 'admin@punorbunon.demo', password: 'demo1234' });
    const now = new Date().toISOString();
    const db = readDb();
    db.contactMessages.push({
      id: 'contact-test-1',
      name: 'Demo Visitor',
      contact: 'visitor@example.test',
      subject: 'Question from a visitor',
      message: 'A saved demo message.',
      isRead: false,
      createdAt: now,
      updatedAt: now,
    });
    writeDb(db);

    const queryClient = createQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AdminMessagesPage />
      </QueryClientProvider>,
    );

    expect(await screen.findByRole('heading', { name: 'Contact messages' })).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: 'Mark as read' }));
    await waitFor(() => {
      expect(readDb().contactMessages[0].isRead).toBe(true);
      expect(screen.getByText('Read')).toBeInTheDocument();
    });
    expect(readDb().auditLogs.some((entry) => (
      entry.objectType === 'contact_message' && entry.action === 'contact_message.mark_read'
    ))).toBe(true);
    queryClient.clear();
  });
});
