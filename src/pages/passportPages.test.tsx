import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it } from 'vitest';
import { participationPath } from '../api/postings';
import { MY_PASSPORT_PATH, STANDINGS_PATH } from '../api/volunteers';
import { API_BASE_URL } from '../config';
import { server } from '../mocks/server';
import { loadState, saveState } from '../mocks/state';
import { renderAt } from '../test/renderAt';
import { SEED_POSTING_ID, seedShift } from '../test/seedShift';
import { signInAs } from '../test/signInAs';

afterEach(() => {
  localStorage.clear();
});

/** Selects a card and then a destination, the way a keyboard user plays the relay. */
async function placeCard(card: RegExp, destination: RegExp): Promise<void> {
  await userEvent.click(screen.getByRole('button', { name: card }));
  await userEvent.click(screen.getByRole('button', { name: destination }));
}

/** Gets through the quiz by trying each option until one is right. */
async function finishQuiz(): Promise<void> {
  for (let question = 0; question < 3; question++) {
    for (const option of await screen.findAllByRole('radio')) {
      await userEvent.click(option);
      await userEvent.click(screen.getByRole('button', { name: 'Check answer' }));
      if (screen.queryByText("That's it.")) break;
    }
    await userEvent.click(screen.getByRole('button', { name: /Next question|Continue to the skills relay/ }));
  }
}

describe('Briefing', () => {
  it('says there is nothing to play without an offer', async () => {
    signInAs('maya');
    renderAt('/volunteer/briefing');

    expect(await screen.findByRole('heading', { name: 'No briefing waiting' })).toBeInTheDocument();
  });

  it('coaches through the quiz, then confirms the shift once the skills relay is finished', async () => {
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
    await userEvent.click(screen.getByRole('button', { name: 'Continue to the skills relay' }));
    await userEvent.click(screen.getByRole('button', { name: 'Start skills relay' }));

    await placeCard(/^Meet your team/, /^6:00 pm/);
    expect(screen.getByText('Volunteers meet at 5:15 pm, before the event starts. Try again.')).toBeInTheDocument();
    // The card stays in hand after a wrong destination, so only the destination is chosen again.
    await userEvent.click(screen.getByRole('button', { name: /^5:15 pm/ }));
    expect(screen.getByText('Placed Meet your team.')).toBeInTheDocument();
    await placeCard(/^Main event starts/, /^6:00 pm/);
    await placeCard(/^Main event finishes/, /^8:30 pm/);
    await userEvent.click(screen.getByRole('button', { name: 'Next round' }));

    await placeCard(/^Start the shift/, /^Front desk, Level 2 foyer/);
    await placeCard(/^Guest missing from the list/, /^Ask the lead/);
    await placeCard(/^Close the station/, /^End of shift/);
    await userEvent.click(screen.getByRole('button', { name: 'Finish skills relay and confirm my shift' }));

    expect(await screen.findByRole('heading', { name: 'Briefing complete' })).toBeInTheDocument();
    expect(
      screen.getByText(
        /Skills relay done in \d+s with 1 retry\. Quiz 2\/3 first try\. Your Check-in buddy shift is confirmed\./,
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText('2/3 first try')).toBeInTheDocument();
  });
});

describe('Skills relay', () => {
  it('accepts a dragged card and asks for a card when a destination is selected with none in hand', async () => {
    seedShift('maya', 'buddy');
    signInAs('maya');
    renderAt('/volunteer/briefing');
    await finishQuiz();
    await userEvent.click(screen.getByRole('button', { name: 'Start skills relay' }));

    await userEvent.click(screen.getByRole('button', { name: /^5:15 pm/ }));
    expect(screen.getByText('Select a card first.')).toBeInTheDocument();

    const data = new Map<string, string>();
    const dataTransfer = {
      setData: (type: string, value: string) => data.set(type, value),
      getData: (type: string) => data.get(type) ?? '',
    };
    fireEvent.dragStart(screen.getByRole('button', { name: /^Meet your team/ }), { dataTransfer });
    fireEvent.drop(screen.getByRole('button', { name: /^5:15 pm/ }), { dataTransfer });

    expect(screen.getByRole('button', { name: /^5:15 pm.*✓ Meet your team/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Meet your team/ })).not.toBeInTheDocument();
  });

  it('gives a task with no quiz its briefing points to read, then the relay built from its own details', async () => {
    const state = loadState();
    const posting = state.postings.find((p) => p.id === SEED_POSTING_ID);
    const buddy = posting?.tasks.find((task) => task.id === 'buddy');
    if (!buddy) throw new Error('The seed task is missing.');
    buddy.scenarios = [];
    buddy.roleName = 'Welcome crew';
    saveState(state);
    seedShift('maya', 'buddy');
    signInAs('maya');
    renderAt('/volunteer/briefing');

    await userEvent.click(await screen.findByRole('button', { name: 'I have read this, continue' }));
    await userEvent.click(screen.getByRole('button', { name: 'Start skills relay' }));
    await placeCard(/^Meet your team/, /^5:15 pm/);
    await placeCard(/^Main event starts/, /^6:00 pm/);
    await placeCard(/^Main event finishes/, /^8:30 pm/);
    await userEvent.click(screen.getByRole('button', { name: 'Next round' }));

    expect(screen.getByRole('button', { name: /^Something unexpected comes up/ })).toBeInTheDocument();
  });

  it('uses the published programme for a conference desk role, with links to the organiser’s pages', async () => {
    seedShift('maya', 'buddy', 'offered', 'ai-engineer-sydney');
    localStorage.setItem('volunteer-passport:posting', 'ai-engineer-sydney');
    signInAs('maya');
    renderAt('/volunteer/briefing');
    await finishQuiz();

    expect(screen.getByText(/using the real conference programme/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Official programme/ })).toHaveAttribute(
      'href',
      'https://webdirections.org/ai-engineer/schedule/?schedule_view=list',
    );

    await userEvent.click(screen.getByRole('button', { name: 'Start skills relay' }));
    await placeCard(/^Doors and badges/, /^8:00 am/);
    await placeCard(/^Conference welcome/, /^9:30 am/);
    await placeCard(/^First keynote/, /^9:35 am/);
    await userEvent.click(screen.getByRole('button', { name: 'Next round' }));

    expect(screen.getByRole('heading', { name: 'Run the registration desk' })).toBeInTheDocument();
  });

  it('keeps the roster-built relay for a conference role away from the desk', async () => {
    seedShift('maya', 'floor', 'offered', 'ai-engineer-sydney');
    localStorage.setItem('volunteer-passport:posting', 'ai-engineer-sydney');
    signInAs('maya');
    renderAt('/volunteer/briefing');
    await finishQuiz();

    expect(screen.getByText(/Practise the tasks on your role card/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Official programme/ })).not.toBeInTheDocument();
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
    expect(screen.getByText('0 of 5 earned')).toBeInTheDocument();
    const reliable = screen.getByRole('heading', { name: 'Reliable Volunteer' }).closest('li');
    expect(reliable).toHaveTextContent('Locked · 0/3');
    const you = (await screen.findByText('(you)')).closest('li');
    expect(you).toHaveAttribute('aria-current', 'true');
    expect(you).toHaveTextContent('Maya Patel');
  });

  it('shows an experienced volunteer’s tier and earned badges', async () => {
    signInAs('alex');
    renderAt('/volunteer/awards');

    expect(await screen.findByText('Top tier reached. Thank you for showing up.')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Progress to Gold' })).toHaveAttribute('aria-valuenow', '110');
    expect(screen.getByText('5 of 5 earned')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Event Hero' }).closest('li')).toHaveTextContent('Earned');
  });

  const ledgerCard = async () => {
    const card = (await screen.findByRole('heading', { name: 'Points ledger' })).closest('section');
    if (!card) throw new Error('No points ledger');
    return within(card);
  };

  it('lists every entry behind the points with its reason, who recorded it and the balance', async () => {
    signInAs('alex');
    renderAt('/volunteer/awards');

    const ledger = await ledgerCard();
    expect(ledger.getByText('185 points')).toBeInTheDocument();
    const [newest] = ledger.getAllByRole('row').slice(1);
    expect(newest).toHaveTextContent('LLM Study Group');
    expect(newest).toHaveTextContent('Positive feedback from the organiser');
    expect(newest).toHaveTextContent('Organiser');
    expect(newest).toHaveTextContent('+5');
    expect(
      within(newest ?? document.body)
        .getAllByRole('cell')
        .at(-1),
    ).toHaveTextContent('185');
  });

  it('shows a demerit in the ledger and takes it off the points and tier', async () => {
    const state = loadState();
    state.ledger.push({
      person: 'alex',
      eventName: 'Community AI Night',
      date: '2026-12-17',
      kind: 'no-show',
      source: 'organiser',
    });
    saveState(state);
    signInAs('alex');
    renderAt('/volunteer/awards');

    const ledger = await ledgerCard();
    const [newest] = ledger.getAllByRole('row').slice(1);
    expect(newest).toHaveTextContent('Did not turn up for a confirmed shift');
    expect(newest).toHaveTextContent('−20');
    expect(ledger.getByText('165 points')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Progress to Gold' })).toHaveAttribute(
      'aria-valuetext',
      '165 of 110 points',
    );
  });

  it('says so when the ledger is empty, and explains what earns and costs points', async () => {
    signInAs('maya');
    renderAt('/volunteer/awards');

    const ledger = await ledgerCard();
    expect(ledger.getByText(/No entries yet\./)).toBeInTheDocument();
    const guide = screen.getByRole('heading', { name: 'How points work' }).closest('section');
    expect(guide).toHaveTextContent('Not turning up for a confirmed shift−20');
    expect(guide).toHaveTextContent('Your points never go below zero.');
  });
});

describe('Passport', () => {
  it('opens with the volunteer’s name and whether they have volunteered before', async () => {
    signInAs('alex');
    renderAt('/volunteer/passport');

    const banner = within(await screen.findByRole('region', { name: 'Volunteer' }));
    expect(banner.getByRole('heading', { name: 'Alex Chen' })).toBeInTheDocument();
    expect(banner.getByText('Returning volunteer')).toBeInTheDocument();
  });

  it('saves a new display name and avatar, and organisers see the new name', async () => {
    signInAs('alex');
    renderAt('/volunteer/passport');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Passport' }));

    const name = screen.getByRole('textbox', { name: /Your name/ });
    expect(name).toHaveValue('Alex Chen');
    expect(screen.getByRole('radio', { name: 'Teal' })).toBeChecked();
    await userEvent.clear(name);
    await userEvent.click(screen.getByRole('button', { name: 'Save Passport' }));
    expect(await screen.findByText('Enter your name.')).toBeInTheDocument();

    await userEvent.type(name, 'Lex Chen');
    await userEvent.click(screen.getByRole('radio', { name: 'Pink' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save Passport' }));

    expect(await screen.findByText('Your Volunteer Passport was saved.')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Lex Chen', level: 2 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Edit your Passport' })).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Signed in as').parentElement).toHaveTextContent('Lex Chen');
    });

    cleanup();
    signInAs('priya');
    renderAt('/organiser');
    expect(await screen.findByRole('heading', { name: 'Lex Chen' })).toBeInTheDocument();
  });

  it('links each verified shift to its certificate, which opens without signing in', async () => {
    signInAs('alex');
    renderAt('/volunteer/passport');

    const history = (await screen.findByRole('heading', { name: 'Event history' })).closest('section');
    const link = within(history ?? document.body).getByRole('link', {
      name: /^View\s*certificate for LLM Study Group \(opens in a new tab\)$/,
    });
    const path = link.getAttribute('href') ?? '';
    expect(path).toMatch(/^\/certificates\/shifts\//);

    cleanup();
    localStorage.clear();
    renderAt(path);

    const certificate = within(await screen.findByRole('region', { name: 'Certificate' }));
    expect(certificate.getByRole('heading', { name: 'Alex Chen' })).toBeInTheDocument();
    expect(certificate.getByText('Check-in lead')).toBeInTheDocument();
    expect(certificate.getByText('LLM Study Group')).toBeInTheDocument();
    expect(certificate.getByText('VPC-0107-05')).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Add to LinkedIn' })).toBeInTheDocument();
    expect(screen.getByText('Check-in lead volunteer, LLM Study Group')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy credential id' })).toBeInTheDocument();
  });

  it('refuses a certificate link that has been altered', async () => {
    renderAt('/certificates/shifts/not-a-certificate');

    expect(await screen.findByRole('heading', { name: 'This link does not work' })).toBeInTheDocument();
  });

  it('shows the personal Passport code an organiser can scan', async () => {
    signInAs('maya');
    renderAt('/volunteer/passport');

    expect(await screen.findByRole('heading', { name: 'Personal Passport QR' })).toBeInTheDocument();
    expect(screen.getByText('VP-ID-0428')).toBeInTheDocument();
  });

  it('invites a volunteer with no practice runs to try the briefing game', async () => {
    signInAs('maya');
    renderAt('/volunteer/passport');

    expect(await screen.findByText('Practise the Hacks of Kindness opening before your shift.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open briefing game' })).toHaveAttribute('href', '/volunteer/missions');
  });

  it('shows the reliability tier, what it means, and any recorded no-show', async () => {
    const state = loadState();
    const posting = state.postings.find((p) => p.id === SEED_POSTING_ID);
    if (!posting) throw new Error('The seed posting is missing.');
    posting.released.push('alex');
    posting.noShows.push('alex');
    state.ledger.push({
      person: 'alex',
      eventName: posting.eventName,
      date: posting.date,
      kind: 'no-show',
      source: 'organiser',
    });
    saveState(state);
    signInAs('alex');
    renderAt('/volunteer/passport');

    const heading = await screen.findByRole('heading', { name: 'Reliability tier' });
    const card = within(heading.closest('section') ?? document.body);
    expect(card.getByText(/On time for at least two of every three recorded shifts\./)).toBeInTheDocument();
    expect(card.getByText(/^Consistent/, { selector: 'li[aria-current="step"] > span' })).toBeInTheDocument();
    expect(card.getByText('Community AI Night')).toBeInTheDocument();
  });

  it('calls a volunteer with no recorded attendance new', async () => {
    signInAs('maya');
    renderAt('/volunteer/passport');

    const heading = await screen.findByRole('heading', { name: 'Reliability tier' });
    expect(
      within(heading.closest('section') ?? document.body).getByText(/No attendance recorded yet\./),
    ).toBeInTheDocument();
  });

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
    cleanup();
    renderAt(path);

    expect(await screen.findByText(/5 verified shifts/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Alex Chen' })).toBeInTheDocument();
  });
});

describe('when a part of a page fails or is empty', () => {
  const failOnce = (path: string) =>
    http.get(
      `${API_BASE_URL}${path}`,
      () => HttpResponse.json({ title: 'Server error', status: 500, detail: 'Try again shortly.' }, { status: 500 }),
      { once: true },
    );

  it('says so when there is nobody in the standings', async () => {
    server.use(http.get(`${API_BASE_URL}${STANDINGS_PATH}`, () => HttpResponse.json([])));
    signInAs('maya');
    renderAt('/volunteer/awards');

    expect(await screen.findByText('No volunteers to rank yet.')).toBeInTheDocument();
  });

  it('loads the event pass after Try again', async () => {
    seedShift('maya', 'buddy', 'confirmed');
    server.use(failOnce(participationPath(SEED_POSTING_ID)));
    signInAs('maya');
    renderAt('/volunteer/passport');

    expect(await screen.findByText('Could not load your event pass.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Volunteer event pass' })).toBeInTheDocument();
  });

  it('loads the briefing history after Try again', async () => {
    server.use(failOnce(MY_PASSPORT_PATH));
    signInAs('alex');
    renderAt('/volunteer/briefing');

    expect(await screen.findByText(/Could not load your briefing history\./)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    const history = (await screen.findByRole('heading', { name: 'Your briefing history' })).closest('section');
    expect(history).toHaveTextContent('Founders Demo Day');
  });
});
