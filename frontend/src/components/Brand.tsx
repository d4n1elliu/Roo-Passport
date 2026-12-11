const NAME = 'Roo Passport';
const TAGLINE = 'MLAI volunteer demo';
/** The MLAI mascot from their press kit (mlai.au/press-kit/mascot-teal.png), scaled down. */
const MASCOT = '/mlai-mascot.png';

/** The app's name and mascot: a compact row for the sidebar, or a larger centred block to open a page. */
export function Brand({ stacked = false }: { stacked?: boolean }) {
  if (stacked) {
    return (
      <div className="grid justify-items-center gap-3 text-center">
        <img src={MASCOT} alt="" width={112} height={128} fetchPriority="high" className="h-32 w-28" />
        <div>
          <p className="font-display text-4xl leading-tight font-bold tracking-[-0.02em] uppercase sm:text-5xl">
            {NAME}
          </p>
          <p className="mt-1 text-base text-muted">{TAGLINE}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      <img src={MASCOT} alt="" width={35} height={40} className="h-10 w-auto shrink-0" />
      <div className="leading-tight">
        <div className="text-base font-bold tracking-tight">{NAME}</div>
        <div className="text-xs text-muted">{TAGLINE}</div>
      </div>
    </div>
  );
}
