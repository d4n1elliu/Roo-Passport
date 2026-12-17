import { motion } from 'motion/react';
import type { Passport } from '../../api/schemas/passport';
import { SPRITE } from '../../components/motion';
import { Card, Tag } from '../../components/ui';
import { Medal } from './Medal';

const WOBBLE = [0, -6, 6, 0];

export function BadgesCard({ badges }: Pick<Passport, 'badges'>) {
  return (
    <Card
      title="Badges"
      aside={
        <Tag>
          {badges.filter((badge) => badge.earned).length} of {badges.length} earned
        </Tag>
      }
    >
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(170px,100%),1fr))] gap-3 pr-1 pb-1">
        {badges.map((badge) => (
          <li key={badge.id} className="flex flex-col items-start border-2 border-ink bg-canvas p-3 shadow-block">
            <motion.div
              className="medal-display mb-2.5 self-stretch"
              data-earned={badge.earned}
              // Only an earned medal moves: it pops in, and wobbles under the pointer or a tap.
              {...(badge.earned && {
                initial: { scale: 0.6 },
                animate: { scale: 1 },
                whileHover: { rotate: WOBBLE },
                whileTap: { rotate: WOBBLE },
                transition: SPRITE,
              })}
            >
              <Medal badgeId={badge.id} />
            </motion.div>
            <h3 className="font-semibold">{badge.name}</h3>
            <p className="mt-1 mb-2.5 text-sm">{badge.how}</p>
            <span className="mt-auto">
              <Tag tone={badge.earned ? 'success' : 'pending'}>
                {badge.earned ? 'Earned' : `Locked · ${badge.progress.count}/${badge.progress.goal}`}
              </Tag>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
