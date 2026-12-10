import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { offer } from '../mocks/selection';
import { loadState, saveState } from '../mocks/state';
import { renderAt } from '../test/renderAt';
import { signInAs } from '../test/signInAs';

const EVENT = 'ai-night';

const row = (title: string) => {
  const item = screen.getByRole('heading', { name: title }).closest('li');
  if (!item) throw new Error(`No row for ${title}`);
  return within(item);
};

const leaderboardNames = async () => {
  const card = (await screen.findByRole('heading', { name: 'Volunteer leaderboard' })).closest('section');
  if (!card) throw new Error('No leaderboard');
  const headings = await within(card).findAllByRole('heading', { level: 3 });
  return headings.map((heading) => heading.textContent);
};

beforeEach(() => {
  signInAs('priya');
});

afterEach(() => {
  localStorage.clear();
});

describe('shift coverage', () => {
  it('starts with every role open and the applicants ranked', async () => {
    renderAt('/organiser');

    expect(await screen.findByText('0 of 3 filled')).toBeInTheDocument();
    expect(screen.getByText('5 applicants in the pool')).toBeInTheDocument();
    expect(await leaderboardNames()).toHaveLength(5);
  });

  it('sends suggested offers to the top eligible applicant for each role', async () => {
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('button', { name: 'Send suggested offers' }));

    expect(await screen.findByText('3 of 3 filled')).toBeInTheDocument();
    expect(
      screen.getByText(/Offers sent: Check-in lead to Alex Chen, Check-in buddy to Sam Nguyen/),
    ).toBeInTheDocument();
    expect(row('Check-in lead').getByText('Alex Chen · Offered')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send suggested offers' })).toBeDisabled();
  });

  it('offers a role to a volunteer picked by hand and records that it was the organiser’s choice', async () => {
    renderAt('/organiser');
    const floor = row((await screen.findByRole('heading', { name: 'Event floor support' })).textContent);
    const picker = floor.getByRole('combobox', { name: 'Offer Event floor support to' });
    const second = within(picker).getAllByRole('option')[1];
    if (!(second instanceof HTMLOptionElement)) throw new Error('Expected a second candidate');

    await userEvent.selectOptions(picker, second);
    await userEvent.click(floor.getByRole('button', { name: 'Offer' }));

    expect(await screen.findByText(/Chosen by the organiser from the leaderboard/)).toBeInTheDocument();
    expect(screen.getByText('1 of 3 filled')).toBeInTheDocument();
  });

  it('verifies a checked-in shift and adds the points chosen', async () => {
    const state = loadState();
    state.rosters[EVENT].assignments.lead = { ...offer(state, EVENT, 'lead', 'alex', 'Top'), status: 'checked-in' };
    saveState(state);
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('checkbox', { name: /Helped a newcomer/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Verify shift · +40 points' }));

    expect(await screen.findByText('Alex Chen · Verified')).toBeInTheDocument();
    expect(screen.getByText(/Check-in lead shift verified: \+40 points/)).toBeInTheDocument();
  });
});

describe('selection criteria', () => {
  it('re-ranks the leaderboard when a weight changes and restores the defaults', async () => {
    renderAt('/organiser');
    const before = await leaderboardNames();
    const fairness = await screen.findByRole('slider', { name: 'Fair access' });

    // A range input has no typing or dragging in jsdom, so the value is set the way a browser reports it.
    fireEvent.change(fairness, { target: { value: '50' } });
    fireEvent.change(screen.getByRole('slider', { name: 'Reliability' }), { target: { value: '0' } });

    expect(await screen.findByText('Weights total 110')).toBeInTheDocument();
    await screen.findByText(/Reliability weight set to 0/);
    expect(await leaderboardNames()).not.toEqual(before);

    await userEvent.click(screen.getByRole('button', { name: 'Restore default weights' }));

    expect(await screen.findByText('Weights total 100')).toBeInTheDocument();
    await screen.findByText(/Default weights restored/);
    expect(await leaderboardNames()).toEqual(before);
  });
});

describe('leaderboard', () => {
  it('scores everyone against one role when asked to', async () => {
    renderAt('/organiser');
    await leaderboardNames();

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Score against' }), 'Event floor support');

    expect(await screen.findAllByText('for Event floor support')).not.toHaveLength(0);
  });

  it('offers a role straight from a row', async () => {
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('button', { name: 'Offer Check-in lead to Alex Chen' }));

    expect(await screen.findByText(/Check-in lead offered to Alex Chen \(\d+\/100 match\)\./)).toBeInTheDocument();
    expect(await screen.findByText('Check-in lead · Offered')).toBeInTheDocument();
  });
});
