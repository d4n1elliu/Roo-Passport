import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderAt } from '../test/renderAt';
import { signInAs } from '../test/signInAs';

beforeEach(() => {
  localStorage.clear();
});

describe('Shift Missions', () => {
  it('plays the Doors Open practice through three levels, counting a wrong station as a retry', async () => {
    signInAs('maya');
    renderAt('/volunteer/missions');

    await userEvent.click(await screen.findByRole('button', { name: 'Play game now' }));
    await userEvent.click(screen.getByRole('button', { name: '▶ Start the rehearsal' }));
    expect(screen.getByRole('heading', { name: 'Level 1 of 3 · Manage the queue' })).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: /^Welcome desk/ }));
    expect(screen.getByText('Pick up the yellow task card first.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Attendees are queuing at the doors/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Catering station/ }));
    expect(screen.getByText('Alex manages the guest list at the welcome desk.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^Welcome desk/ }));
    expect(screen.getByText('The extra check-in line gets arrivals moving.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next level' }));

    await userEvent.click(screen.getByRole('button', { name: /A guest asks for a step-free route/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Event floor/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Next level' }));

    await userEvent.click(screen.getByRole('button', { name: /Catering volunteer is running late/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Catering station/ }));
    expect(screen.getByRole('heading', { name: 'Ready to open' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Finish practice' }));

    expect(screen.getByText(/· \d+s · 1 retry/)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Practice complete in \d+s with 1 retry\./);

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByRole('button', { name: '▶ Start the rehearsal' })).toBeInTheDocument();

    cleanup();
    renderAt('/volunteer/passport');
    expect(await screen.findByText('1 practice run completed')).toBeInTheDocument();
    expect(screen.getByText(/Latest: \d+s · 1 retry/)).toBeInTheDocument();
  });

  it('walks the organiser scenario from a cancellation to a stamp in the volunteer’s Passport', async () => {
    signInAs('maya');
    renderAt('/volunteer/missions');

    await userEvent.click(await screen.findByRole('button', { name: 'Simulate cancellation' }));
    expect(screen.getByText('One place uncovered')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Accept and rehearse' }));

    await userEvent.click(screen.getByRole('button', { name: '▶ Start the rehearsal' }));
    for (const [task, station] of [
      [/Attendees are queuing/, /^Welcome desk/],
      [/A guest asks for a step-free route/, /^Event floor/],
      [/Catering volunteer is running late/, /^Catering station/],
    ] as const) {
      await userEvent.click(screen.getByRole('button', { name: task }));
      await userEvent.click(screen.getByRole('button', { name: station }));
      await userEvent.click(screen.getByRole('button', { name: /Next level|Unlock my event pass/ }));
    }
    expect(screen.getByText('Fully covered')).toBeInTheDocument();

    const passCode = screen.getByText(/^VP-[0-9A-F]{8}$/).textContent;
    await userEvent.type(screen.getByRole('textbox', { name: 'Pass code' }), 'VP-WRONG000');
    await userEvent.click(screen.getByRole('button', { name: 'Verify pass and check in' }));
    expect(screen.getByRole('status')).toHaveTextContent('This code does not match the active event pass.');

    await userEvent.clear(screen.getByRole('textbox', { name: 'Pass code' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Pass code' }), passCode);
    await userEvent.click(screen.getByRole('button', { name: 'Verify pass and check in' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Verify completed shift' }));

    expect(await screen.findByText(/Hacks of Kindness stamp/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('link', { name: 'Passport' }));
    const row = await screen.findByRole('row', { name: /Hacks of Kindness/ });
    expect(row).toHaveTextContent('✦ Event stamp');
    expect(row).toHaveTextContent('+30');
  });
});
