import type { ReactNode } from 'react';
import { PixelAvatar } from './PixelAvatar';

export function PassportArcade({
  name,
  avatar,
  shiftsDone,
  action,
}: {
  name: string;
  avatar: string;
  shiftsDone: number;
  action?: ReactNode;
}) {
  return (
    <section
      aria-label="Volunteer"
      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-[clamp(0.85rem,3vw,2rem)] border-2 border-ink bg-arcade p-[clamp(0.8rem,2vw,1.4rem)] text-white shadow-[5px_5px_0_var(--color-ink)]"
    >
      <div className="arcade-portrait">
        <PixelAvatar avatar={avatar} />
      </div>
      <div className="min-w-0">
        <h2 className="font-display text-[clamp(1.35rem,4vw,2.85rem)] leading-[1.05] font-bold wrap-anywhere text-arcade-yellow uppercase">
          {name}
        </h2>
        <p className="mt-1.5 text-[#eeeeff]">{shiftsDone > 0 ? 'Returning volunteer' : 'Newcomer'}</p>
        {action && <div className="mt-3">{action}</div>}
      </div>
    </section>
  );
}
