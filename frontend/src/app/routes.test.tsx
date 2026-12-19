import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderAt } from '../test/renderAt';
import { signInAs } from '../test/signInAs';
import { RouteError } from './RouteError';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('routes for a signed-in volunteer', () => {
  it('sends the home address to the Volunteer page', async () => {
    signInAs('maya');
    const router = renderAt('/');

    expect(await screen.findByRole('heading', { level: 1, name: 'Hi Maya' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/volunteer');
  });

  it('opens a page directly from its address and marks it as current in the navigation', async () => {
    signInAs('maya');
    renderAt('/volunteer/awards');

    expect(await screen.findByRole('heading', { level: 1, name: 'Awards' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Awards' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Volunteer' })).not.toHaveAttribute('aria-current');
  });

  it('names each page in the browser tab and describes it', async () => {
    document.head.innerHTML = '<meta name="description" content="" />';
    signInAs('maya');
    renderAt('/volunteer/awards');

    await screen.findByRole('heading', { level: 1, name: 'Awards' });
    // The tab title is set a moment after the page appears.
    await waitFor(() => {
      expect(document.title).toBe('Awards · Roo Passport');
    });
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      'Your tier, badges, points ledger and where you stand among volunteers.',
    );

    await userEvent.click(screen.getByRole('link', { name: 'Passport' }));
    await screen.findByRole('heading', { level: 1, name: 'Passport' });
    await waitFor(() => {
      expect(document.title).toBe('Passport · Roo Passport');
    });
  });

  it('moves between pages with the navigation links', async () => {
    signInAs('maya');
    const router = renderAt('/volunteer');

    await userEvent.click(await screen.findByRole('link', { name: 'Passport' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Passport' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/volunteer/passport');
  });

  it('opens the menu from its button and closes it again when a link is chosen', async () => {
    signInAs('maya');
    renderAt('/volunteer');
    const menu = await screen.findByRole('button', { name: 'Menu' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'true');

    await userEvent.click(screen.getByRole('link', { name: 'Awards' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Awards' })).toBeInTheDocument();
    expect(menu).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the open menu with the Escape key', async () => {
    signInAs('maya');
    renderAt('/volunteer');
    const menu = await screen.findByRole('button', { name: 'Menu' });

    await userEvent.click(menu);
    await userEvent.keyboard('{Escape}');

    expect(menu).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows a not found page, with the navigation still available, for an unknown address', async () => {
    signInAs('maya');
    renderAt('/nowhere');

    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  it('refuses the organiser page and offers no link to it', async () => {
    signInAs('maya');
    const router = renderAt('/organiser');

    expect(await screen.findByRole('heading', { level: 1, name: 'Not authorised' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/not-authorised');
    expect(screen.queryByRole('link', { name: 'Organiser' })).not.toBeInTheDocument();
  });

  it('returns to the sign-in screen after signing out', async () => {
    signInAs('maya');
    const router = renderAt('/volunteer');

    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/sign-in');
  });
});

describe('routes for a signed-in organiser', () => {
  it('sends the home address to the Organiser page', async () => {
    signInAs('priya');
    const router = renderAt('/');

    expect(await screen.findByRole('heading', { level: 1, name: 'Organiser' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/organiser');
  });

  it('refuses the volunteer pages', async () => {
    signInAs('priya');
    renderAt('/volunteer/passport');

    expect(await screen.findByRole('heading', { level: 1, name: 'Not authorised' })).toBeInTheDocument();
  });
});

describe('routes for a visitor who is not signed in', () => {
  it('sends a protected address to the sign-in screen', async () => {
    const router = renderAt('/organiser');

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/sign-in');
  });

  it('shows the landing page at the site’s own address, which leads to the sign-in screen', async () => {
    const router = renderAt('/');

    expect(await screen.findByRole('heading', { level: 2, name: 'Fair shifts' })).toBeInTheDocument();
    await waitFor(() => {
      expect(document.title).toBe('Fair volunteering for community events · Roo Passport');
    });
    await userEvent.click(screen.getByRole('link', { name: 'Try the demo' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/sign-in');
  });

  it('signs in with a demo account and lands on that role’s home page', async () => {
    const router = renderAt('/sign-in');

    await userEvent.click(await screen.findByRole('button', { name: 'Sign in as Priya Nair' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Organiser' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/organiser');
  });

  it('opens the certificate page without signing in and without the workspace around it', async () => {
    renderAt('/certificates/not-a-real-code');

    expect(await screen.findByRole('heading', { name: 'This link does not work' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();
  });
});

describe('RouteError', () => {
  it('replaces a page that crashes and shows it again after Try again', async () => {
    // React reports the caught error to the console, which would otherwise fill the test output.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldCrash = true;
    function FlakyPage() {
      if (shouldCrash) throw new Error('Crashed while rendering');
      return <h1>Recovered</h1>;
    }
    renderAt('/flaky', [{ path: '/flaky', Component: FlakyPage, ErrorBoundary: RouteError }]);

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');

    shouldCrash = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Recovered' })).toBeInTheDocument();
  });
});
