import { stagger, steps, type Transition, type Variants } from 'motion/react';

// Motion cannot blend a box shadow that names a CSS variable, so the ink colour is repeated here from index.css.
const INK = '#1a1a1a';

const shadow = (offset: number) => `${offset}px ${offset}px 0px ${INK}`;

/** Mint is repeated from index.css for the same reason as the ink. The tick box fills from white to it. */
export const MINT = '#7afbd9';
export const TICK_FILL = { off: '#ffffff', on: MINT } as const;

export const FLAT_SHADOW = shadow(0);
export const BLOCK_SHADOW = shadow(4);
/** A small control that should read as a box at rest, such as a footer link. */
export const RAISED_SHADOW = shadow(2);

const SNAP: Transition = { duration: 0.1, ease: 'easeOut' };

/** A flat control lifts off the page under the pointer and is pushed back in when pressed. */
export const PRESS = {
  whileHover: { x: -2, y: -2, boxShadow: shadow(3) },
  whileTap: { x: 1, y: 1, boxShadow: FLAT_SHADOW },
  transition: SNAP,
} as const;

/** For a box that holds its own button: it lifts under the pointer, and the button inside takes the press. */
export const HOVER_LIFT = { whileHover: PRESS.whileHover, transition: SNAP } as const;

/** A block that already casts a shadow lifts further, then sinks towards its shadow when pressed. */
export const LIFT = {
  whileHover: { x: -2, y: -2, boxShadow: shadow(6) },
  whileTap: { x: 2, y: 2, boxShadow: shadow(2) },
  transition: SNAP,
} as const;

const STAGGER_SECONDS = 0.06;

export const STACK: Variants = { hidden: {}, shown: { transition: { delayChildren: stagger(STAGGER_SECONDS) } } };

/** Each card in a stack drops into place. Outside a stack these do nothing, so the card is simply shown. */
export const DROP_IN: Variants = {
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.22, ease: 'easeOut' } },
};

/** For content that appears in place, such as a new level or the next step of a scenario. */
export const APPEAR = {
  initial: { opacity: 0, y: -10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.2, ease: 'easeOut' },
} as const;

export const FILL: Transition = { duration: 0.6, ease: 'easeOut' };

const SPRITE_FRAMES = 4;

/** Stepped like a sprite sheet, to match the pixel art. */
export const SPRITE: Transition = { duration: 0.4, ease: steps(SPRITE_FRAMES) };

/** A reward or a result pops in on the same stepped frames. */
export const POP = {
  initial: { scale: 0.6, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  transition: SPRITE,
} as const;
