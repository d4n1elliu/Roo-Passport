import type { Event } from '../../api/schemas/event';

/**
 * Real events, each linking to its organiser's own page. The cover images are the organisers' own and are
 * loaded from their sites, not copied here. Rosters and volunteers elsewhere are fictional.
 */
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
    coverUrl:
      'https://images.lumacdn.com/cdn-cgi/image/format=auto,fit=scale-down,quality=75,width=960/uploads/x8/ca2c5681-3439-47e7-909f-8f011d862886.jpg',
    coverBackground: '#00ffd7',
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
    coverUrl:
      'https://images.lumacdn.com/cdn-cgi/image/format=auto,fit=scale-down,quality=75,width=960/uploads/k6/cd84f977-060b-4d0b-9b37-005566c6bfd4.png',
    coverBackground: '#191d36',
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
    coverUrl: 'https://images.humanitix.com/i/5f3db76f-be13-42db-be2d-d1a89bbe5071.png@responsive-1600.webp',
    coverBackground: null,
  },
  {
    id: 'ai-engineer-melbourne',
    name: 'AI Engineer Melbourne 2027',
    kind: 'conference',
    startDate: '2027-06-09',
    endDate: '2027-06-10',
    startTime: null,
    endTime: null,
    venue: 'Federation Square, Melbourne',
    listingUrl: 'https://webdirections.org/ai-engineer/',
    coverUrl: 'https://webdirections.org/ai-engineer/images/aie-melbourne-2027-social.png?v=3d4c7c0e',
    coverBackground: '#000000',
  },
];
