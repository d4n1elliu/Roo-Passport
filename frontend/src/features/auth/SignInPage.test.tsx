import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_ACCOUNTS_PATH } from '../../api/session';
import { readToken } from '../../api/token';
import { API_BASE_URL } from '../../config';
import { ACCOUNTS } from '../../mocks/fixtures/accounts';
import { server } from '../../mocks/server';
import { SignInPage } from './SignInPage';

const [volunteer] = ACCOUNTS;

function renderSignIn() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <SignInPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  localStorage.clear();
});

describe('SignInPage', () => {
  it('explains what is missing next to each field and does not sign in', async () => {
    renderSignIn();

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter a valid email address, such as name@example.org.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInvalid();
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(/valid email address/);
    expect(readToken()).toBeNull();
  });

  it('shows the reason when the email and password do not match an account', async () => {
    renderSignIn();

    await userEvent.type(screen.getByLabelText('Email'), 'nobody@example.org');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('That email and password do not match an account.')).toBeInTheDocument();
    expect(readToken()).toBeNull();
  });

  it('signs in with a typed email and password', async () => {
    if (!volunteer) throw new Error('The fixtures need at least one account.');
    renderSignIn();

    await userEvent.type(screen.getByLabelText('Email'), volunteer.email);
    await userEvent.type(screen.getByLabelText('Password'), volunteer.password);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(readToken()).not.toBeNull();
    });
  });

  it('lists the demo accounts with their roles', async () => {
    renderSignIn();

    for (const account of ACCOUNTS) {
      expect(await screen.findByRole('button', { name: `Sign in as ${account.name}` })).toBeInTheDocument();
    }
  });

  it('shows only the form when the API offers no demo accounts', async () => {
    server.use(http.get(`${API_BASE_URL}${DEMO_ACCOUNTS_PATH}`, () => new HttpResponse(null, { status: 404 })));
    renderSignIn();

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByText('Enter your password.');

    expect(screen.queryByRole('heading', { name: 'Demo accounts' })).not.toBeInTheDocument();
  });
});
