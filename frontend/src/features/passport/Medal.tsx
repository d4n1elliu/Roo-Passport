const EMBLEM_SIDE = 9;

/** Each badge's mark as rows of pixels, drawn on the medal's coin. '#' is a filled pixel. */
const EMBLEMS: Partial<Record<string, string[]>> = {
  'first-shift': [
    '.........',
    '..#####..',
    '..#...#..',
    '..#.#.#..',
    '..#.#.#..',
    '..#...#..',
    '..#####..',
    '.....#...',
    '.........',
  ],
  'reliable-volunteer': [
    '.........',
    '.......#.',
    '......##.',
    '.....##..',
    '.#..##...',
    '.####....',
    '..##.....',
    '.........',
    '.........',
  ],
  'newcomer-mentor': [
    '.........',
    '.##...##.',
    '.##...##.',
    '.........',
    '####.####',
    '####.####',
    '.###.###.',
    '.........',
    '.........',
  ],
  'event-hero': [
    '....#....',
    '....#....',
    '...###...',
    '#########',
    '.#######.',
    '..#####..',
    '..##.##..',
    '.##...##.',
    '.........',
  ],
  'briefing-ace': [
    '.........',
    '...###...',
    '..##.##..',
    '..#...#..',
    '..#####..',
    '..#...#..',
    '..#...#..',
    '.........',
    '.........',
  ],
};

/**
 * A badge as a pixel-art medal: a ribbon, a coin and the badge's mark. Decorative, so the badge's name must sit
 * beside it. A badge this app has no artwork for gets a plain coin.
 */
export function Medal({ badgeId, size = 'large' }: { badgeId: string; size?: 'large' | 'small' }) {
  const pixels = Array.from((EMBLEMS[badgeId] ?? []).join(''));

  return (
    <span aria-hidden="true" className="medal" data-badge={badgeId} data-size={size}>
      <span className="medal__coin">
        <span className="medal__emblem" style={{ gridTemplateColumns: `repeat(${EMBLEM_SIDE}, 1fr)` }}>
          {pixels.map((pixel, index) => (
            <i key={index} className={pixel === '#' ? 'medal__pixel' : undefined} />
          ))}
        </span>
      </span>
    </span>
  );
}
