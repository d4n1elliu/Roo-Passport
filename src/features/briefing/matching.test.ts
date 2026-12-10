import { describe, expect, it } from 'vitest';
import type { BriefingGame } from '../../api/schemas/briefing';
import { clear, isComplete, place, wrongSlots } from './matching';

const GAME: BriefingGame = {
  slots: [
    { id: 'arrive', prompt: 'When should you arrive?', answer: 'arrive' },
    { id: 'place', prompt: 'Where do you meet?', answer: 'place' },
  ],
  cards: [
    { id: 'arrive', value: '17:15', isTime: true },
    { id: 'place', value: 'Front desk', isTime: false },
    { id: 'decoy', value: 'Main hall', isTime: false },
  ],
};

describe('place', () => {
  it('puts a card on an empty question', () => {
    expect(place({}, 'arrive', 'arrive')).toEqual({ arrive: 'arrive' });
  });

  it('moves a card that was on another question', () => {
    expect(place({ arrive: 'decoy' }, 'place', 'decoy')).toEqual({ place: 'decoy' });
  });

  it('replaces the card already on the question', () => {
    expect(place({ place: 'decoy' }, 'place', 'place')).toEqual({ place: 'place' });
  });
});

describe('clear', () => {
  it('takes the card off one question and leaves the rest', () => {
    expect(clear({ arrive: 'arrive', place: 'decoy' }, 'place')).toEqual({ arrive: 'arrive' });
  });
});

describe('wrongSlots', () => {
  it('names the questions holding the wrong card', () => {
    expect(wrongSlots(GAME, { arrive: 'arrive', place: 'decoy' })).toEqual(['place']);
  });

  it('does not count a question that has no card yet', () => {
    expect(wrongSlots(GAME, { arrive: 'arrive' })).toEqual([]);
  });
});

describe('isComplete', () => {
  it('is true only when every question holds a card', () => {
    expect(isComplete(GAME, { arrive: 'arrive' })).toBe(false);
    expect(isComplete(GAME, { arrive: 'arrive', place: 'decoy' })).toBe(true);
  });
});
