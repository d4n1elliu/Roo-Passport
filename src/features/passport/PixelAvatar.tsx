/** The character as rows of pixels: H hair, S skin, J jacket, C cuffs, T trousers, D eyes and shoes. */
const SPRITE = [
  '...HHHH....',
  '..HHHHHHH..',
  '..HHSHSHH..',
  '..HSSSSSH..',
  '...SDSDS...',
  '...SSSSS...',
  '....SSS....',
  '.SSJJJJJSS.',
  '.SSJJJJJSS.',
  '..CJJJJJC..',
  '...JJJJJ...',
  '...TTTTT...',
  '..TTT.TTT..',
  '..TT...TT..',
  '..DDD.DDD..',
];

const DARK = '#161821';
const TROUSERS = '#24305d';
const CUFFS = '#f8ead7';

/** Hair, skin and jacket for each avatar style a volunteer can have. */
const PALETTES: Partial<Record<string, [hair: string, skin: string, jacket: string]>> = {
  coral: ['#2c1623', '#ba754f', '#f14b66'],
  teal: ['#172438', '#e5aa7a', '#00ffd7'],
  yellow: ['#292233', '#ca885b', '#fefc22'],
  blue: ['#8d4534', '#f3bd9b', '#80a4ff'],
  orange: ['#3d241a', '#aa6c46', '#ff8e5e'],
  pink: ['#3c284b', '#dea37d', '#fa95db'],
};
const DEFAULT_PALETTE = PALETTES.teal ?? ['#172438', '#e5aa7a', '#00ffd7'];

/**
 * A volunteer's pixel-art character. Everyone shares one figure and differs by colours. Decorative, so the
 * volunteer's name must sit beside it. A style this app has no colours for is drawn in teal.
 */
export function PixelAvatar({ avatar }: { avatar: string }) {
  const [hair, skin, jacket] = PALETTES[avatar] ?? DEFAULT_PALETTE;
  const colours: Partial<Record<string, string>> = { H: hair, S: skin, J: jacket, C: CUFFS, T: TROUSERS, D: DARK };

  return (
    <span aria-hidden="true" className="pixel-avatar">
      {Array.from(SPRITE.join('')).map((pixel, index) => (
        <i key={index} style={{ backgroundColor: colours[pixel] }} />
      ))}
    </span>
  );
}
