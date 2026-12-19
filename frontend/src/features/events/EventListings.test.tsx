import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EVENTS_PATH } from '../../api/events';
import { API_BASE_URL } from '../../config';
import { EVENTS } from '../../mocks/fixtures/events';
import { server } from '../../mocks/server';
import { EventListings } from './EventListings';

const EVENTS_URL = `${API_BASE_URL}${EVENTS_PATH}`;

function renderListings() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <EventListings />
    </QueryClientProvider>,
  );
}

// Before every listed event, so the cards keep the order the API gives unless a test moves the date.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 1, 9));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('EventListings', () => {
  it('shows a loading message, then links each event to its organiser page in a new tab', async () => {
    renderListings();

    expect(screen.getByRole('status')).toHaveTextContent('Loading events');

    for (const event of EVENTS) {
      const link = await screen.findByRole('link', { name: `${event.name} (opens in a new tab)` });
      expect(link).toHaveAttribute('href', event.listingUrl);
      expect(link).toHaveAttribute('target', '_blank');
    }
  });

  it('shows the date, times and venue for an event', async () => {
    renderListings();

    expect(await screen.findByText(/^Thursday 10 December 2026 · 6:00\spm – 10:00\spm$/u)).toBeInTheDocument();
    expect(screen.getByText('WILD LIFE Sydney Zoo, Darling Harbour')).toBeInTheDocument();
    expect(screen.getByText('9–10 June 2027')).toBeInTheDocument();
  });

  it('puts events still to come first, then marks the ones that have ended as past, latest first', async () => {
    vi.setSystemTime(new Date(2026, 11, 14, 9));
    renderListings();
    await screen.findByRole('link', { name: /Hacks of Kindness/ });

    const cards = screen.getAllByRole('listitem').map((card) => ({
      name: within(card).getByRole('heading', { level: 3 }).textContent,
      past: within(card).queryByText('Past event') !== null,
    }));

    expect(cards).toEqual([
      { name: 'Beyond Earth · Digital Space Hackathon (opens in a new tab)', past: false },
      { name: 'AI Engineer Melbourne 2027 (opens in a new tab)', past: false },
      { name: 'Build AI × NeurIPS: Koalas After Dark (opens in a new tab)', past: true },
      { name: 'Hacks of Kindness (opens in a new tab)', past: true },
    ]);
  });

  it('shows each organiser cover as decoration, and the event name in its place if the image fails', async () => {
    renderListings();
    await screen.findByRole('link', { name: /Hacks of Kindness/ });

    const covers = document.querySelectorAll('img');
    expect(covers).toHaveLength(EVENTS.length);
    expect(covers[0]).toHaveAttribute('src', EVENTS[0]?.coverUrl);
    expect(covers[0]).toHaveAttribute('alt', '');

    const [first] = covers;
    if (!first) throw new Error('No cover image');
    fireEvent.error(first);
    expect(document.querySelectorAll('img')).toHaveLength(EVENTS.length - 1);
  });

  it('says so when no events are listed', async () => {
    server.use(http.get(EVENTS_URL, () => HttpResponse.json([])));
    renderListings();

    expect(await screen.findByText('No events are listed yet.')).toBeInTheDocument();
  });

  it('shows the error from the API with a way to try again', async () => {
    server.use(
      http.get(EVENTS_URL, () =>
        HttpResponse.json(
          { title: 'Service unavailable', status: 503, detail: 'Events are offline.' },
          { status: 503 },
        ),
      ),
    );
    renderListings();

    expect(await screen.findByRole('alert')).toHaveTextContent('Events are offline.');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
