import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readQr } from '../features/passScanner/readQr';
import { loadState, saveState } from '../mocks/state';
import { renderAt } from '../test/renderAt';
import { seedShift } from '../test/seedShift';
import { signInAs } from '../test/signInAs';

// jsdom has no canvas to decode a picture with, so the decoder is replaced where a test needs a result from it.
vi.mock('../features/passScanner/readQr', () => ({ readQr: vi.fn() }));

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

/** Ledger entries recorded for Alex at the seed posting, which has no entries before a test runs. */
const alexsNewEntries = () =>
  loadState()
    .ledger.filter((entry) => entry.person === 'alex' && entry.eventName === 'Community AI Night')
    .map((entry) => entry.kind);

const lastEntry = () => loadState().ledger.at(-1);

describe('shift coverage', () => {
  it('starts with every task open and the applicants ranked', async () => {
    renderAt('/organiser');

    expect(await screen.findByText('0 of 3 filled')).toBeInTheDocument();
    expect(screen.getByText('5 applicants in the pool')).toBeInTheDocument();
    expect(await leaderboardNames()).toHaveLength(5);
  });

  it('sends suggested offers to the top eligible applicant for each task', async () => {
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('button', { name: 'Send suggested offers' }));

    expect(await screen.findByText('3 of 3 filled')).toBeInTheDocument();
    expect(
      screen.getByText(/Offers sent: Check-in lead to Alex Chen, Check-in buddy to Sam Nguyen/),
    ).toBeInTheDocument();
    expect(row('Check-in lead').getByText('Alex Chen · Offered')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send suggested offers' })).toBeDisabled();
  });

  it('offers a task to a volunteer picked by hand and records that it was the organiser’s choice', async () => {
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

  it('marks an applicant who did not choose the task and records an offer made outside their choices', async () => {
    renderAt('/organiser');
    const floor = row((await screen.findByRole('heading', { name: 'Event floor support' })).textContent);
    const picker = floor.getByRole('combobox', { name: 'Offer Event floor support to' });
    expect(within(picker).getByRole('option', { name: /Alex Chen · \d+\/100 match$/ })).toBeInTheDocument();
    const sam = within(picker).getByRole('option', { name: /Sam Nguyen .* task not chosen/ });

    await userEvent.selectOptions(picker, sam);
    await userEvent.click(floor.getByRole('button', { name: 'Offer' }));

    expect(await screen.findByText(/Chosen by the organiser, outside their task choices/)).toBeInTheDocument();
  });

  it('invites a volunteer who has not applied, and they see the offer', async () => {
    renderAt('/organiser');
    const buddy = row((await screen.findByRole('heading', { name: 'Check-in buddy' })).textContent);
    const picker = buddy.getByRole('combobox', { name: 'Offer Check-in buddy to' });
    expect(within(picker).getByRole('group', { name: 'Not applied' })).toBeInTheDocument();

    await userEvent.selectOptions(picker, 'Maya Patel · Direct invite');
    await userEvent.click(buddy.getByRole('button', { name: 'Offer' }));

    expect(await buddy.findByText('Maya Patel · Offered')).toBeInTheDocument();
    expect(buddy.getByText(/Direct invitation from the organiser/)).toBeInTheDocument();

    cleanup();
    signInAs('maya');
    renderAt('/volunteer');
    expect(await screen.findByRole('link', { name: 'Accept and start the briefing' })).toBeInTheDocument();
  });

  it('does not list a volunteer who is not eligible for the task as a direct invite', async () => {
    renderAt('/organiser');
    const lead = row((await screen.findByRole('heading', { name: 'Check-in lead' })).textContent);
    const picker = lead.getByRole('combobox', { name: 'Offer Check-in lead to' });

    expect(within(picker).queryByRole('option', { name: /Maya Patel/ })).not.toBeInTheDocument();
  });

  it('verifies a checked-in shift and adds the points chosen', async () => {
    seedShift('alex', 'lead', 'checked-in');
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('checkbox', { name: /Helped a newcomer/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Verify shift · +40 points' }));

    expect(await screen.findByText('Alex Chen · Verified')).toBeInTheDocument();
    expect(screen.getByText(/Check-in lead shift verified: \+40 points/)).toBeInTheDocument();
    expect(alexsNewEntries()).toEqual(['completion', 'on-time', 'mentored']);
  });

  it('records a demerit for arriving late only when the volunteer had not flagged it', async () => {
    seedShift('alex', 'lead', 'checked-in');
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('checkbox', { name: /On time/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Verify shift/ }));

    expect(await screen.findByText('Alex Chen · Verified')).toBeInTheDocument();
    expect(alexsNewEntries()).toEqual(['completion', 'late-unflagged']);
  });

  it('records no demerit for lateness the volunteer flagged ahead', async () => {
    seedShift('alex', 'lead', 'checked-in');
    const state = loadState();
    for (const shift of state.postings.flatMap((posting) => posting.shifts)) shift.late = true;
    saveState(state);
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('button', { name: /^Verify shift/ }));

    expect(await screen.findByText('Alex Chen · Verified')).toBeInTheDocument();
    expect(alexsNewEntries()).toEqual(['completion']);
  });
});

describe('event metrics', () => {
  const metricsCard = async () => {
    const card = (await screen.findByRole('heading', { name: 'Event metrics' })).closest('section');
    if (!card) throw new Error('No event metrics card');
    return within(card);
  };

  it('says so when nobody holds a shift yet', async () => {
    renderAt('/organiser');

    const card = await metricsCard();
    expect(await card.findByText(/Nobody holds a shift at this event yet/)).toBeInTheDocument();
    expect(card.getByText('0 of 3')).toBeInTheDocument();
  });

  it('shows what each volunteer did, and what was recorded once the shift is verified', async () => {
    seedShift('alex', 'lead', 'checked-in');
    renderAt('/organiser');

    const card = await metricsCard();
    const row = within(await card.findByRole('row', { name: /Alex Chen/ }));
    expect(row.getByText('Checked in')).toBeInTheDocument();

    await userEvent.click(await screen.findByRole('checkbox', { name: /Helped a newcomer/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Verify shift · +40 points' }));

    const verified = within(await card.findByRole('row', { name: /Alex Chen.*Verified/ }));
    expect(verified.getByRole('cell', { name: '40' })).toBeInTheDocument();
    expect(verified.getByText(/Mentored a newcomer/)).toBeInTheDocument();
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
  it('shows each applicant’s reliability tier, task choices, eligibility and verified event history', async () => {
    renderAt('/organiser');
    await leaderboardNames();
    const alex = screen.getByRole('heading', { name: 'Alex Chen' }).closest('li');
    const sam = screen.getByRole('heading', { name: 'Sam Nguyen' }).closest('li');
    if (!alex || !sam) throw new Error('A leaderboard row is missing.');

    expect(within(alex).getByText('Returning')).toBeInTheDocument();
    expect(within(alex).getByText('Reliability · Consistent')).toBeInTheDocument();
    expect(within(alex).getByText(/Verified event history \(5\)/)).toBeInTheDocument();
    expect(within(alex).getByText('LLM Study Group · Check-in lead')).toBeInTheDocument();

    expect(within(alex).getByText(/^Chose Check-in lead, Event floor support ·/)).toBeInTheDocument();
    expect(within(alex).getByText('Eligible for Check-in lead, Event floor support')).toBeInTheDocument();
    expect(within(sam).getByText('Eligible for Check-in buddy, Event floor support')).toBeInTheDocument();
    expect(within(sam).getByText('Newcomer')).toBeInTheDocument();
    expect(within(sam).getByText('Reliability · New')).toBeInTheDocument();
    expect(within(sam).getByText('No verified shifts yet.')).toBeInTheDocument();
  });

  it('scores everyone against one task when asked to', async () => {
    renderAt('/organiser');
    await leaderboardNames();

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Score against' }), 'Event floor support');

    expect(await screen.findAllByText('for Event floor support')).not.toHaveLength(0);
  });

  it('offers a task straight from a row', async () => {
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('button', { name: 'Offer Check-in lead to Alex Chen' }));

    expect(await screen.findByText(/Check-in lead offered to Alex Chen \(\d+\/100 match\)\./)).toBeInTheDocument();
    expect(await screen.findByText('Check-in lead · Offered')).toBeInTheDocument();
  });
});

describe('pass scanner', () => {
  it('adds a volunteer to the applicants from their personal Passport code', async () => {
    renderAt('/organiser');
    await userEvent.type(await screen.findByRole('textbox', { name: 'Pass code' }), 'vp-id-0428');
    await userEvent.click(screen.getByRole('button', { name: 'Verify pass and check in' }));

    expect(await screen.findByRole('heading', { name: 'Maya Patel' })).toBeInTheDocument();
    expect(screen.getByText('Newcomer · Reliability: New')).toBeInTheDocument();
    const tasks = within(screen.getByRole('group', { name: /Tasks they would take/ }));
    expect(tasks.getByRole('checkbox', { name: /Check-in lead/ })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Confirm and add applicant' }));
    expect(await screen.findByText('Choose at least one task.')).toBeInTheDocument();

    await userEvent.click(tasks.getByRole('checkbox', { name: /Check-in buddy/ }));
    await userEvent.click(tasks.getByRole('checkbox', { name: /Event floor support/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm and add applicant' }));

    expect(await screen.findByText('Maya Patel was added to the applicant list.')).toBeInTheDocument();
    expect(await screen.findByText('6 applicants in the pool')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirm and add applicant' })).not.toBeInTheDocument();
    expect(await screen.findByText(/^Chose Check-in buddy, Event floor support ·/)).toBeInTheDocument();
  });

  it('refuses a Passport code nobody has, and one whose volunteer has already applied', async () => {
    renderAt('/organiser');
    const code = await screen.findByRole('textbox', { name: 'Pass code' });

    await userEvent.type(code, 'VP-ID-9999');
    await userEvent.click(screen.getByRole('button', { name: 'Verify pass and check in' }));
    expect(await screen.findByText(/volunteer profile for that Passport code does not exist/)).toBeInTheDocument();

    await userEvent.clear(code);
    await userEvent.type(code, 'VP-ID-0107');
    await userEvent.click(screen.getByRole('button', { name: 'Verify pass and check in' }));
    expect(await screen.findByText("Alex Chen is already on this event's applicant list.")).toBeInTheDocument();
  });

  const passCodeOf = (person: string): string => {
    const shift = loadState()
      .postings.flatMap((posting) => posting.shifts)
      .find((s) => s.person === person);
    if (!shift?.passCode) throw new Error(`No pass for ${person}`);
    return shift.passCode;
  };

  it('checks a volunteer in from the typed pass code, in any letter case', async () => {
    seedShift('maya', 'buddy', 'confirmed');
    renderAt('/organiser');

    await userEvent.type(await screen.findByRole('textbox', { name: 'Pass code' }), passCodeOf('maya').toLowerCase());
    await userEvent.click(screen.getByRole('button', { name: 'Verify pass and check in' }));

    expect(await screen.findByText('Maya Patel is checked in for Check-in buddy.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /^Verify shift/ })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Pass code' })).toHaveValue('');
  });

  it('asks for a code, rejects one that matches no pass, and will not check the same pass in twice', async () => {
    seedShift('maya', 'buddy', 'checked-in');
    renderAt('/organiser');
    const field = await screen.findByRole('textbox', { name: 'Pass code' });
    const send = screen.getByRole('button', { name: 'Verify pass and check in' });

    await userEvent.click(send);
    expect(await screen.findByText('Enter the pass code.')).toBeInTheDocument();

    await userEvent.type(field, 'VP-00000000');
    await userEvent.click(send);
    expect(await screen.findByText('That pass for this event does not exist.')).toBeInTheDocument();

    await userEvent.clear(field);
    await userEvent.type(field, passCodeOf('maya'));
    await userEvent.click(send);
    expect(await screen.findByText('Maya Patel is already checked in.')).toBeInTheDocument();
  });

  it('checks a volunteer in from an uploaded picture of their QR pass', async () => {
    seedShift('maya', 'buddy', 'confirmed');
    vi.stubGlobal('createImageBitmap', () => Promise.resolve({ width: 240, height: 240, close: () => undefined }));
    vi.mocked(readQr).mockResolvedValueOnce(passCodeOf('maya')).mockResolvedValueOnce(null);
    renderAt('/organiser');
    const picture = new File(['qr'], 'pass.png', { type: 'image/png' });

    await userEvent.upload(await screen.findByLabelText('Read QR image'), picture);
    expect(await screen.findByText('Maya Patel is checked in for Check-in buddy.')).toBeInTheDocument();

    await userEvent.upload(screen.getByLabelText('Read QR image'), picture);
    expect(await screen.findByText('No QR code found in this image.')).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it('says so when the camera is not available', async () => {
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('button', { name: 'Use camera' }));

    expect(
      await screen.findByText('The camera is not available. Upload the QR image or type the pass code.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Use camera' })).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('late arrival', () => {
  const askToArriveLate = (person: string) => {
    const state = loadState();
    const shift = state.postings.flatMap((posting) => posting.shifts).find((s) => s.person === person);
    if (!shift) throw new Error(`No shift for ${person}`);
    shift.lateArrival = 'asked';
    shift.late = true;
    saveState(state);
  };

  it('keeps the place for a volunteer the organiser chooses to wait for', async () => {
    seedShift('maya', 'buddy');
    askToArriveLate('maya');
    renderAt('/organiser');

    expect(await screen.findByText('Maya Patel can only arrive after the briefing.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Wait for volunteer' }));

    expect(
      await screen.findByText('You will wait for Maya Patel. Their place stays unfilled until they check in.'),
    ).toBeInTheDocument();
    expect(await row('Check-in buddy').findByText('Waiting for arrival')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Wait for volunteer' })).not.toBeInTheDocument();
  });

  it('offers the place to the next person by the same ranking', async () => {
    seedShift('maya', 'buddy');
    askToArriveLate('maya');
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('button', { name: 'Offer to next candidate' }));

    expect(await screen.findByText(/^Maya Patel's place was offered to .+\.$/)).toBeInTheDocument();
    expect(row('Check-in buddy').queryByText(/Maya Patel/)).not.toBeInTheDocument();
    expect(row('Check-in buddy').getByText(/· Offered$/)).toBeInTheDocument();
    expect(lastEntry()).toMatchObject({ person: 'maya', kind: 'late-replaced', source: 'organiser' });
  });

  it('keeps the late volunteer when nobody else is eligible', async () => {
    seedShift('alex', 'lead');
    askToArriveLate('alex');
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('button', { name: 'Offer to next candidate' }));

    expect(await screen.findByText('Nobody else eligible is waiting for this task.')).toBeInTheDocument();
    expect(row('Check-in lead').getByText('Alex Chen · Offered')).toBeInTheDocument();
  });
});

describe('taking a volunteer off a shift', () => {
  it('asks before recording a no-show, then reopens the shift and shows it in the leaderboard and the numbers', async () => {
    seedShift('maya', 'buddy', 'confirmed');
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('button', { name: 'Mark as no-show: Maya Patel' }));
    expect(screen.getByText(/Confirm that Maya Patel missed this confirmed shift/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(row('Check-in buddy').getByText('Maya Patel · Confirmed')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Mark as no-show: Maya Patel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Record no-show and reopen the shift' }));

    expect(
      await screen.findByText(/^No-show recorded for Maya Patel\. .+ was offered the place\.$/),
    ).toBeInTheDocument();
    expect(row('Check-in buddy').queryByText(/Maya Patel/)).not.toBeInTheDocument();
    expect(await screen.findByText('Recorded as a no-show: Maya Patel.')).toBeInTheDocument();
    expect(await screen.findByText('No-show')).toBeInTheDocument();
    expect(lastEntry()).toMatchObject({ person: 'maya', kind: 'no-show', source: 'organiser' });
  });

  it('releases a shift whose briefing was never finished without recording a no-show', async () => {
    seedShift('maya', 'buddy');
    renderAt('/organiser');

    await userEvent.click(await screen.findByRole('button', { name: 'Release incomplete briefing: Maya Patel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Release and reopen the shift' }));

    expect(
      await screen.findByText(/^Maya Patel's briefing was incomplete, so their shift was released\./),
    ).toBeInTheDocument();
    expect(await screen.findByText('Released their spot: Maya Patel.')).toBeInTheDocument();
    expect(screen.queryByText(/Recorded as a no-show/)).not.toBeInTheDocument();
  });
});
