import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { renderAt } from '../test/renderAt';
import { signInAs } from '../test/signInAs';

afterEach(() => {
  localStorage.clear();
});

const legalLinks = () => within(screen.getByRole('navigation', { name: 'Legal' }));

describe('the legal pages', () => {
  it.each([
    ['/terms', 'Terms of use', 'Acceptable use'],
    ['/privacy', 'Privacy notice', 'Other organisations involved'],
    ['/accessibility', 'Accessibility', 'Known limitations'],
  ])('shows %s to a visitor who is not signed in', async (path, title, section) => {
    renderAt(path);

    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: section })).toBeInTheDocument();
    expect(document.title).toBe(`${title} · Roo Passport`);
  });

  it('can be reached from the sign-in page', async () => {
    const router = renderAt('/sign-in');
    await screen.findByRole('heading', { level: 1, name: 'Sign in' });

    await userEvent.click(legalLinks().getByRole('link', { name: 'Privacy' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Privacy notice' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/privacy');
  });

  it('can be reached from inside the app, and leads back to it', async () => {
    signInAs('maya');
    renderAt('/volunteer');
    await screen.findByRole('heading', { level: 1, name: 'Hi Maya' });

    await userEvent.click(legalLinks().getByRole('link', { name: 'Terms' }));
    await screen.findByRole('heading', { level: 1, name: 'Terms of use' });
    await userEvent.click(screen.getByRole('link', { name: 'Back to Roo Passport' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Hi Maya' })).toBeInTheDocument();
  });
});
