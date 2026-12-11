import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { postingPath } from '../api/postings';
import { API_BASE_URL } from '../config';
import { server } from '../mocks/server';
import { loadState, saveState } from '../mocks/state';
import { renderAt } from '../test/renderAt';
import { SEED_POSTING_ID, seedShift } from '../test/seedShift';
import { signInAs } from '../test/signInAs';

beforeEach(() => {
  signInAs('maya');
});

afterEach(() => {
  localStorage.clear();
});

describe('choosing a task', () => {
  it('lists the tasks and disables one the volunteer is not eligible for', async () => {
    renderAt('/volunteer');

    expect(await screen.findByRole('heading', { name: 'Check-in buddy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Select task: Check-in buddy' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Needs lead experience' })).toBeDisabled();
  });

  it('explains what is missing when the form is sent incomplete', async () => {
    renderAt('/volunteer');
    await userEvent.click(await screen.findByRole('button', { name: 'Select task: Check-in buddy' }));

    await userEvent.click(screen.getByRole('checkbox', { name: /Main event/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm task' }));

    expect(await screen.findByText('Tick the box to confirm you have read the briefing.')).toBeInTheDocument();
    expect(screen.getByText('Choose at least one time you are available.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /I've read the briefing/ })).toBeInvalid();
  });

  it('applies, confirms it in the status region, and lets the volunteer change their mind', async () => {
    renderAt('/volunteer');
    await userEvent.click(await screen.findByRole('button', { name: 'Select task: Check-in buddy' }));

    await userEvent.click(screen.getByRole('checkbox', { name: /I've read the briefing/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /Setup/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm task' }));

    expect(await screen.findByRole('heading', { name: 'Your application' })).toBeInTheDocument();
    const availability = within(screen.getByRole('list', { name: 'Your availability' }));
    expect(availability.getByText(/Setup/)).toBeInTheDocument();
    expect(availability.getByText(/Main event/)).toBeInTheDocument();
    expect(screen.getByText(/You chose Check-in buddy/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Change task' }));

    expect(await screen.findByRole('heading', { name: 'Choose a task' })).toBeInTheDocument();
    expect(screen.getByText(/Application for Check-in buddy withdrawn/)).toBeInTheDocument();
  });

  it('lets the volunteer add other tasks they would take, but only ones they are eligible for', async () => {
    renderAt('/volunteer');
    await userEvent.click(await screen.findByRole('button', { name: 'Select task: Check-in buddy' }));

    const others = within(screen.getByRole('group', { name: /Other tasks you would take/ }));
    expect(others.getByRole('checkbox', { name: /Check-in lead/ })).toBeDisabled();
    expect(others.getByText('Not eligible · Needs lead experience')).toBeInTheDocument();

    await userEvent.click(others.getByRole('checkbox', { name: /Event floor support/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /I've read the briefing/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm task' }));

    expect(await screen.findByText('You would also take: Event floor support.')).toBeInTheDocument();
  });
});

describe('a posting for MLAI community members only', () => {
  beforeEach(() => {
    const state = loadState();
    const posting = state.postings.find((p) => p.id === SEED_POSTING_ID);
    if (!posting) throw new Error('The seed posting is missing.');
    posting.mlaiMembersOnly = true;
    // Alex starts with an application, which would show in place of the task board.
    delete posting.applications.alex;
    saveState(state);
  });

  it('tells a member about the restriction and lets them apply', async () => {
    renderAt('/volunteer');

    expect(await screen.findByText('Only MLAI community members can apply.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Select task: Check-in buddy' })).toBeEnabled();
  });

  it('stops a volunteer who is not a member from applying', async () => {
    signInAs('alex');
    renderAt('/volunteer');

    const blocked = await screen.findAllByRole('button', { name: 'MLAI community members only' });
    expect(blocked).toHaveLength(3);
    blocked.forEach((button) => {
      expect(button).toBeDisabled();
    });
  });
});

describe('a shift the volunteer has been offered', () => {
  it('shows why it was offered and a link to the briefing', async () => {
    seedShift('maya', 'buddy');
    renderAt('/volunteer');

    expect(await screen.findByText(/Top-ranked applicant · \d+\/100 match/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Accept and start the briefing' })).toHaveAttribute(
      'href',
      '/volunteer/briefing',
    );
  });

  it('tells the organiser when the volunteer can only arrive after the briefing, and holds the briefing until they decide', async () => {
    seedShift('maya', 'buddy');
    renderAt('/volunteer');

    await userEvent.click(await screen.findByRole('button', { name: 'I can only arrive after briefing' }));

    expect(await screen.findByText(/The organiser is deciding whether to wait for you/)).toBeInTheDocument();
    expect(screen.getByText('The organiser can see that you will arrive after the briefing.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Accept and start the briefing' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Release my spot' })).toBeInTheDocument();
  });

  it('hands the place to the next eligible volunteer when it is released', async () => {
    seedShift('maya', 'buddy');
    renderAt('/volunteer');

    await userEvent.click(await screen.findByRole('button', { name: 'Decline offer' }));

    expect(await screen.findByRole('heading', { name: 'You released your spot' })).toBeInTheDocument();
    expect(
      screen.getByText(/You released Check-in buddy\. .+ was offered the place automatically\./),
    ).toBeInTheDocument();
  });
});

describe('releasing a confirmed spot', () => {
  const confirmedShiftOn = (date: string) => {
    seedShift('maya', 'buddy', 'confirmed');
    const state = loadState();
    const posting = state.postings.find((p) => p.id === SEED_POSTING_ID);
    if (!posting) throw new Error('The seed posting is missing.');
    posting.date = date;
    saveState(state);
  };
  const mayasLedger = () => loadState().ledger.filter((entry) => entry.person === 'maya');

  it('takes points off when the event is less than 48 hours away', async () => {
    confirmedShiftOn(new Date().toISOString().slice(0, 10));
    renderAt('/volunteer');

    await userEvent.click(await screen.findByRole('button', { name: 'Release my spot' }));

    expect(await screen.findByText(/5 points were deducted for the short notice\.$/)).toBeInTheDocument();
    expect(mayasLedger()).toMatchObject([{ kind: 'late-release', source: 'volunteer' }]);
  });

  it('costs nothing with enough notice', async () => {
    confirmedShiftOn('2999-01-01');
    renderAt('/volunteer');

    await userEvent.click(await screen.findByRole('button', { name: 'Release my spot' }));

    expect(await screen.findByText(/^You released Check-in buddy\. .+ automatically\.$/)).toBeInTheDocument();
    expect(mayasLedger()).toEqual([]);
  });
});

describe('a confirmed shift', () => {
  it('tells a volunteer when the organiser recorded a no-show', async () => {
    seedShift('maya', 'buddy', 'confirmed');
    const state = loadState();
    const posting = state.postings.find((p) => p.id === SEED_POSTING_ID);
    if (!posting) throw new Error('The seed posting is missing.');
    posting.shifts = [];
    posting.released.push('maya');
    posting.noShows.push('maya');
    saveState(state);
    signInAs('maya');
    renderAt('/volunteer');

    expect(await screen.findByRole('heading', { name: 'No-show recorded' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'You released your spot' })).not.toBeInTheDocument();
  });

  it('shows the quiz score out of however many questions the quiz had', async () => {
    seedShift('maya', 'buddy', 'confirmed');
    const state = loadState();
    state.briefings.push({
      person: 'maya',
      postingId: SEED_POSTING_ID,
      eventName: 'Community AI Night',
      taskTitle: 'Check-in buddy',
      score: 4,
      outOf: 5,
    });
    saveState(state);
    renderAt('/volunteer');

    expect(await screen.findByText('Briefing quiz: 4/5 first try.')).toBeInTheDocument();
  });

  it('flags running late and takes it back', async () => {
    seedShift('maya', 'buddy', 'confirmed');
    renderAt('/volunteer');

    await userEvent.click(await screen.findByRole('button', { name: "I'm running late" }));

    expect(await screen.findByText('Running late: the team has been told')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Running late (undo)' }));

    expect(await screen.findByRole('button', { name: "I'm running late" })).toHaveAttribute('aria-pressed', 'false');
  });

  it('sends the volunteer to their event pass instead of checking themselves in', async () => {
    seedShift('maya', 'buddy', 'confirmed');
    renderAt('/volunteer');

    expect(await screen.findByText('Show your event pass to the organiser to check in.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open event pass' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Check in' })).not.toBeInTheDocument();
  });
});

describe('when the API fails', () => {
  it('shows the error and loads the event after Try again', async () => {
    server.use(
      http.get(
        `${API_BASE_URL}${postingPath(SEED_POSTING_ID)}`,
        () =>
          HttpResponse.json(
            { title: 'Server error', status: 500, detail: 'The roster is unavailable.' },
            { status: 500 },
          ),
        { once: true },
      ),
    );
    renderAt('/volunteer');

    expect(await screen.findByText(/Could not load the event\./)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Choose a task' })).toBeInTheDocument();
  });
});
