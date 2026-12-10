import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { renderAt } from '../test/renderAt';
import { seedShift } from '../test/seedShift';
import { signInAs } from '../test/signInAs';

afterEach(() => {
  localStorage.clear();
});

/** Picks a card up from the tray and puts it on a question, the way a keyboard user would. */
async function placeCard(card: string, question: RegExp): Promise<void> {
  await userEvent.click(screen.getByRole('button', { name: card }));
  await userEvent.click(screen.getByRole('button', { name: question }));
}

describe('Briefing', () => {
  it('says there is nothing to play without an offer', async () => {
    signInAs('maya');
    renderAt('/volunteer/briefing');

    expect(await screen.findByRole('heading', { name: 'No briefing waiting' })).toBeInTheDocument();
  });

  it('coaches through the quiz, then confirms the shift once the matching game is solved', async () => {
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
    await userEvent.click(screen.getByRole('button', { name: 'Continue to the matching game' }));

    await placeCard('5:15 pm', /When should you arrive/);
    await placeCard('Main hall, by the stage door', /Where do you meet/);
    await placeCard('6:00 pm', /When does the main event start/);
    await placeCard('8:30 pm', /When does the main event finish/);
    await userEvent.click(screen.getByRole('button', { name: 'Check my answers' }));
    expect(screen.getByText(/3 of 4 right/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Where do you meet.*Not this one/ })).toBeInTheDocument();

    await placeCard('Front desk, Level 2 foyer', /Where do you meet/);
    await userEvent.click(screen.getByRole('button', { name: 'Check my answers' }));
    expect(screen.getByText('All matched.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Finish and confirm my shift' }));

    expect(await screen.findByRole('heading', { name: 'Briefing complete' })).toBeInTheDocument();
    expect(
      screen.getByText(/Briefing done\. Quiz 2\/3 first try\. Your Check-in buddy shift is confirmed\./),
    ).toBeInTheDocument();
    expect(await screen.findByText('2/3 first try')).toBeInTheDocument();
  });
});

describe('Briefing matching game', () => {
  it('accepts a card dragged onto a question and gives it back when the question is selected', async () => {
    seedShift('maya', 'buddy');
    signInAs('maya');
    renderAt('/volunteer/briefing');
    // Gets through the quiz by trying each option until one is right.
    for (let question = 0; question < 3; question++) {
      for (const option of await screen.findAllByRole('radio')) {
        await userEvent.click(option);
        await userEvent.click(screen.getByRole('button', { name: 'Check answer' }));
        if (screen.queryByText("That's it.")) break;
      }
      await userEvent.click(screen.getByRole('button', { name: /Next question|Continue to the matching game/ }));
    }

    const data = new Map<string, string>();
    const dataTransfer = {
      setData: (type: string, value: string) => data.set(type, value),
      getData: (type: string) => data.get(type) ?? '',
    };
    fireEvent.dragStart(screen.getByRole('button', { name: '5:15 pm' }), { dataTransfer });
    fireEvent.drop(screen.getByRole('button', { name: /When should you arrive/ }), { dataTransfer });
    expect(screen.getByRole('button', { name: /When should you arrive.*5:15 pm/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check my answers' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: /When should you arrive/ }));
    expect(screen.getByRole('button', { name: /When should you arrive.*Empty/ })).toBeInTheDocument();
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
