import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { postingPath } from '../api/postings';
import { API_BASE_URL } from '../config';
import { initialState, offer, type Assignment } from '../lib/logic';
import { saveState } from '../lib/savedState';
import { server } from '../mocks/server';
import { renderAt } from '../test/renderAt';
import { signInAs } from '../test/signInAs';

const EVENT = 'ai-night';

/** Saves a roster in which Maya applied for Check-in buddy and holds that shift at the given status. */
function giveMayaTheBuddyShift(status: Assignment['status']): void {
  const state = initialState();
  const roster = state.rosters[EVENT];
  roster.requests.maya = { role: 'buddy', slots: ['main'], briefingAck: true };
  roster.assignments.buddy = { ...offer(state, EVENT, 'buddy', 'maya', 'Top-ranked applicant'), status };
  saveState(state);
}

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
});

describe('a shift the volunteer has been offered', () => {
  it('shows why it was offered and a link to the briefing', async () => {
    giveMayaTheBuddyShift('offered');
    renderAt('/volunteer');

    expect(await screen.findByText(/Top-ranked applicant · \d+\/100 match/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Play the briefing game' })).toHaveAttribute('href', '/volunteer/briefing');
  });

  it('hands the place to the next eligible volunteer when it is released', async () => {
    giveMayaTheBuddyShift('offered');
    renderAt('/volunteer');

    await userEvent.click(await screen.findByRole('button', { name: 'Release my spot' }));

    expect(await screen.findByRole('heading', { name: 'You released your spot' })).toBeInTheDocument();
    expect(
      screen.getByText(/You released Check-in buddy\. .+ was offered the place automatically\./),
    ).toBeInTheDocument();
  });
});

describe('a confirmed shift', () => {
  it('flags running late and takes it back', async () => {
    giveMayaTheBuddyShift('confirmed');
    renderAt('/volunteer');

    await userEvent.click(await screen.findByRole('button', { name: "I'm running late" }));

    expect(await screen.findByText('Running late: the team has been told')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Running late (undo)' }));

    expect(await screen.findByRole('button', { name: "I'm running late" })).toHaveAttribute('aria-pressed', 'false');
  });

  it('checks in', async () => {
    giveMayaTheBuddyShift('confirmed');
    renderAt('/volunteer');

    await userEvent.click(await screen.findByRole('button', { name: 'Check in' }));

    expect(await screen.findByText(/Once the organiser verifies the shift/)).toBeInTheDocument();
    expect(screen.getByText('You are checked in for Check-in buddy.')).toBeInTheDocument();
  });
});

describe('when the API fails', () => {
  it('shows the error and loads the event after Try again', async () => {
    server.use(
      http.get(
        `${API_BASE_URL}${postingPath(EVENT)}`,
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
