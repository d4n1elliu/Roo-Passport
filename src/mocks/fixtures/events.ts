import type { Event } from '../../api/schemas/event';

/** Real Sydney events, each linking to its organiser's own page. Rosters and volunteers elsewhere are fictional. */
export const EVENTS: Event[] = [
  {
    id: 'hacks-of-kindness',
    name: 'Hacks of Kindness',
    kind: 'hackathon',
    startDate: '2026-12-05',
    endDate: '2026-12-05',
    startTime: '09:00',
    endTime: null,
    venue: 'UTS Central, Sydney',
    listingUrl: 'https://mlai.au/kindness',
  },
  {
    id: 'ai-engineer-sydney',
    name: 'AI Engineer Sydney 2026',
    kind: 'conference',
    startDate: '2026-12-07',
    endDate: '2026-12-08',
    startTime: null,
    endTime: null,
    venue: 'Hilton Sydney',
    listingUrl: 'https://webdirections.org/ai-engineer/',
  },
  {
    id: 'koalas-after-dark',
    name: 'Build AI × NeurIPS: Koalas After Dark',
    kind: 'meetup',
    startDate: '2026-12-10',
    endDate: '2026-12-10',
    startTime: '18:00',
    endTime: '22:00',
    venue: 'WILD LIFE Sydney Zoo, Darling Harbour',
    listingUrl: 'https://luma.com/hxduf68y',
  },
  {
    id: 'beyond-earth',
    name: 'Beyond Earth · Digital Space Hackathon',
    kind: 'hackathon',
    startDate: '2026-12-14',
    endDate: '2026-12-14',
    startTime: '08:30',
    endTime: '19:00',
    venue: 'UTS Tech Lab, Botany',
    listingUrl: 'https://events.humanitix.com/beyond-earth-digital-space-hackathon',
  },
];
