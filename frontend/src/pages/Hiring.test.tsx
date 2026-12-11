import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadState, saveState } from '../mocks/state';
import { renderAt } from '../test/renderAt';
import { SEED_POSTING_ID } from '../test/seedShift';
import { signInAs } from '../test/signInAs';

const type = (label: string | RegExp, text: string) => userEvent.type(screen.getByLabelText(label), text);

async function fillEvent(): Promise<void> {
  await type('Event name', 'Robotics Open Day');
  await type('Hosted by', 'MLAI');
  await type('Date', '2027-02-06');
  await type('Volunteers arrive by', '09:30');
  await type('Event starts', '10:00');
  await type('Event ends', '14:00');
}

async function fillFirstTask(): Promise<void> {
  await type('Role name', 'Front of house');
  await type('Meeting place', 'Main foyer');
  await type('Task title', 'Door greeter');
  await type('Summary', 'Welcome guests at the door.');
  await type('Skill', 'Guest welcome');
  await userEvent.clear(screen.getByLabelText('People needed'));
  await type('People needed', '2');
  await type('Briefing points', 'Greet every guest{Enter}Point people to check-in');
}

beforeEach(() => {
  signInAs('priya');
});

afterEach(() => {
  localStorage.clear();
});

describe('creating a posting', () => {
  it('opens the new event on the organiser page with its tasks and seats', async () => {
    renderAt('/organiser/hiring');
    await screen.findByRole('heading', { name: 'Hiring' });
    await fillEvent();
    await fillFirstTask();

    await userEvent.click(screen.getByRole('button', { name: 'Create posting' }));

    expect(await screen.findByText(/Robotics Open Day is open for volunteers/)).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Door greeter' })).toBeInTheDocument();
    expect(screen.getByText('2 of 2 open')).toBeInTheDocument();
    expect(screen.getByText('0 applicants in the pool')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Event' })).toHaveDisplayValue('Robotics Open Day');
  });

  it('marks what is missing instead of creating an incomplete posting', async () => {
    renderAt('/organiser/hiring');
    await screen.findByRole('heading', { name: 'Hiring' });

    await userEvent.click(screen.getByRole('button', { name: 'Create posting' }));

    expect(await screen.findByText(/Some fields need attention/)).toBeInTheDocument();
    expect(screen.getByLabelText('Event name')).toBeInvalid();
    expect(screen.getByLabelText('Task title')).toBeInvalid();
    expect(loadState().postings.every((posting) => posting.eventName !== '')).toBe(true);
  });

  it('refuses an event that ends before it starts', async () => {
    renderAt('/organiser/hiring');
    await screen.findByRole('heading', { name: 'Hiring' });
    await fillEvent();
    await fillFirstTask();
    await userEvent.clear(screen.getByLabelText('Event ends'));
    await type('Event ends', '09:00');

    await userEvent.click(screen.getByRole('button', { name: 'Create posting' }));

    expect(await screen.findByText(/Some fields need attention/)).toBeInTheDocument();
    expect(screen.getByLabelText('Event ends')).toBeInvalid();
  });

  it('adds and removes roles and tasks', async () => {
    renderAt('/organiser/hiring');
    await screen.findByRole('heading', { name: 'Hiring' });

    await userEvent.click(screen.getByRole('button', { name: 'Add a role' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add a task to role 2' }));
    const second = screen.getByRole('group', { name: 'Role 2' });
    expect(within(second).getAllByLabelText('Task title')).toHaveLength(2);

    await userEvent.click(screen.getByRole('button', { name: 'Remove role 2' }));
    expect(screen.queryByRole('group', { name: 'Role 2' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove role 1' })).not.toBeInTheDocument();
  });
});

describe('role templates', () => {
  it('fills a role in from one saved earlier', async () => {
    renderAt('/organiser/hiring');

    await userEvent.selectOptions(await screen.findByLabelText('Saved role for role 1'), 'Check-in (2 tasks)');
    await userEvent.click(screen.getByRole('button', { name: 'Use saved role' }));

    expect(screen.getByLabelText('Role name')).toHaveValue('Check-in');
    expect(screen.getByLabelText('Meeting place')).not.toHaveValue('');
    const titles = screen.getAllByLabelText('Task title');
    expect(titles.map((title) => (title instanceof HTMLInputElement ? title.value : ''))).toEqual([
      'Check-in lead',
      'Check-in buddy',
    ]);
    expect(screen.getByText('Role 1 filled in from the saved Check-in role.')).toBeInTheDocument();
  });

  it('saves a ticked role so the next posting can start from it', async () => {
    renderAt('/organiser/hiring');
    await screen.findByRole('heading', { name: 'Hiring' });
    await fillEvent();
    await fillFirstTask();
    await userEvent.click(screen.getByRole('checkbox', { name: /Save this role as a template/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Create posting' }));
    await screen.findByText(/Robotics Open Day is open for volunteers/);

    await userEvent.click(screen.getByRole('link', { name: /Hiring/ }));

    const picker = await screen.findByLabelText('Saved role for role 1');
    expect(await within(picker).findByRole('option', { name: 'Front of house (1 task)' })).toBeInTheDocument();
  });

  it('keeps a posting out of the templates unless the box is ticked', async () => {
    renderAt('/organiser/hiring');
    await screen.findByRole('heading', { name: 'Hiring' });
    await fillEvent();
    await fillFirstTask();
    await userEvent.click(screen.getByRole('button', { name: 'Create posting' }));
    await screen.findByText(/Robotics Open Day is open for volunteers/);

    expect(loadState().templates.map((template) => template.name)).toEqual(['Check-in', 'Floor']);
  });
});

describe('posting options', () => {
  it('creates a posting that puts first-timers first and is for members only', async () => {
    renderAt('/organiser/hiring');
    await screen.findByRole('heading', { name: 'Hiring' });
    await fillEvent();
    await fillFirstTask();
    await userEvent.click(screen.getByRole('checkbox', { name: /Prioritise first-time volunteers/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /MLAI community members only/ }));

    await userEvent.click(screen.getByRole('button', { name: 'Create posting' }));

    expect(await screen.findByText('Only MLAI community members can apply.')).toBeInTheDocument();
    expect(screen.getByText('First-time volunteers are offered places before everyone else.')).toBeInTheDocument();
  });

  it('ranks first-timers ahead of higher scores when the posting prioritises them', async () => {
    const state = loadState();
    const posting = state.postings.find((p) => p.id === SEED_POSTING_ID);
    if (!posting) throw new Error('The seed posting is missing.');
    posting.prioritiseFirstTimers = true;
    saveState(state);
    renderAt('/organiser');

    const top = (await screen.findByText('First-timer priority')).closest('li');
    expect(top).toHaveTextContent('Sam Nguyen');
    expect(top).toHaveTextContent('Rank #1');
  });
});

describe('a task that needs more than one person', () => {
  it('is offered to as many applicants as it has seats', async () => {
    const state = loadState();
    const floor = state.postings.find((p) => p.id === SEED_POSTING_ID)?.tasks.find((t) => t.id === 'floor');
    if (!floor) throw new Error('The seed task is missing.');
    floor.seats = 2;
    saveState(state);
    renderAt('/organiser');

    expect(await screen.findByText('0 of 4 filled')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Send suggested offers' }));

    expect(await screen.findByText('4 of 4 filled')).toBeInTheDocument();
    expect(screen.getByText('All 2 filled')).toBeInTheDocument();
  });
});
