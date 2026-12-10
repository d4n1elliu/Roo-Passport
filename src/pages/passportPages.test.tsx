import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { renderAt } from '../test/renderAt';
import { seedShift } from '../test/seedShift';
import { signInAs } from '../test/signInAs';

afterEach(() => {
  localStorage.clear();
});

describe('Briefing', () => {
  it('says there is nothing to play without an offer', async () => {
    signInAs('maya');
    renderAt('/volunteer/briefing');

    expect(await screen.findByRole('heading', { name: 'No briefing waiting' })).toBeInTheDocument();
  });

  it('coaches after a wrong answer, then confirms the shift when all three are done', async () => {
    seedShift('maya', 'buddy');
    signInAs('maya');
    renderAt('/volunteer/briefing');

    await userEvent.click(await screen.findByRole('radio', { name: 'Tell them they cannot come in.' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(screen.getByText('Not quite.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: /Ask the check-in lead to help/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Check answer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next question' }));

    await userEvent.click(screen.getByRole('radio', { name: /Flag "running late" in the app/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Check answer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next question' }));

    await userEvent.click(screen.getByRole('radio', { name: /Let me find out for you/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Check answer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Finish and confirm my shift' }));

    expect(await screen.findByRole('heading', { name: 'Briefing complete' })).toBeInTheDocument();
    expect(
      screen.getByText(/Quiz done: 2\/3 first try\. Your Check-in buddy shift is confirmed\./),
    ).toBeInTheDocument();
    expect(await screen.findByText('2/3 first try')).toBeInTheDocument();
  });
});

describe('Event pass', () => {
  it('is not issued before the briefing is done', async () => {
    seedShift('maya', 'buddy');
    signInAs('maya');
    renderAt('/volunteer/passport');

    await screen.findByRole('heading', { name: 'Event history' });
    expect(screen.queryByRole('heading', { name: 'Volunteer event pass' })).not.toBeInTheDocument();
  });

  it('shows the pass code as text and as a QR code that can be downloaded', async () => {
    seedShift('maya', 'buddy', 'confirmed');
    signInAs('maya');
    renderAt('/volunteer/passport');

    const pass = (await screen.findByRole('heading', { name: 'Volunteer event pass' })).closest('section');
    if (!pass) throw new Error('No event pass');
    const code = within(pass).getByText(/^VP-[0-9A-F]{8}$/).textContent;
    expect(within(pass).getByText('Maya Patel · Check-in buddy')).toBeInTheDocument();
    expect(await within(pass).findByRole('img', { name: 'QR code for organiser check-in' })).toBeInTheDocument();
    expect(within(pass).getByRole('link', { name: 'Download QR' })).toHaveAttribute('download', `${code}.png`);
  });

  it('becomes a receipt once the volunteer is checked in', async () => {
    seedShift('maya', 'buddy', 'checked-in');
    signInAs('maya');
    renderAt('/volunteer/passport');

    expect(await screen.findByText('Check-in recorded. Keep this as your event receipt.')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'QR code for organiser check-in' })).not.toBeInTheDocument();
  });
});

describe('Awards', () => {
  it('shows a newcomer with no points, no badges and their place in the standings', async () => {
    signInAs('maya');
    renderAt('/volunteer/awards');

    expect(await screen.findByText('20 more points to reach Bronze.')).toBeInTheDocument();
    expect(screen.getByText('0 of 4 earned')).toBeInTheDocument();
    const you = (await screen.findByText('(you)')).closest('li');
    expect(you).toHaveAttribute('aria-current', 'true');
    expect(you).toHaveTextContent('Maya Patel');
  });

  it('shows an experienced volunteer’s tier and earned badges', async () => {
    signInAs('alex');
    renderAt('/volunteer/awards');

    expect(await screen.findByText('Top tier reached. Thank you for showing up.')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Progress to Gold' })).toHaveAttribute('aria-valuenow', '110');
    expect(screen.getByText('4 of 4 earned')).toBeInTheDocument();
  });
});

describe('Passport', () => {
  it('lists verified shifts with Australian dates, newest first', async () => {
    signInAs('alex');
    renderAt('/volunteer/passport');

    const table = within(await screen.findByRole('table'));
    const rows = table.getAllByRole('row');
    expect(rows).toHaveLength(6);
    expect(rows[1]).toHaveTextContent('LLM Study Group');
    expect(rows[1]).toHaveTextContent('Thursday 22 October 2026');
  });

  it('shares a snapshot link that opens without signing in', async () => {
    signInAs('alex');
    renderAt('/volunteer/passport');

    const link = await screen.findByRole('textbox', { name: 'Snapshot link' });
    if (!(link instanceof HTMLInputElement)) throw new Error('Expected an input');
    const path = new URL(link.value).pathname;
    expect(path).toMatch(/^\/certificates\/[A-Za-z0-9_-]+$/);

    localStorage.clear();
    renderAt(path);

    expect(await screen.findByText(/5 verified shifts/)).toBeInTheDocument();
  });
});
