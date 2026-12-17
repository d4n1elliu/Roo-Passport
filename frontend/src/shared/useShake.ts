import { useAnimate, useReducedMotion } from 'motion/react';
import { useCallback } from 'react';

const SHAKE = { x: [0, -6, 6, -4, 4, 0] };
const SHAKE_SECONDS = 0.3;

/**
 * Shakes an element on demand without remounting it, so keyboard focus inside it stays where it is. People who
 * ask their device for less motion get no shake.
 */
export function useShake<Shaken extends Element>() {
  const [scope, animate] = useAnimate<Shaken>();
  const still = useReducedMotion();

  const shake = useCallback(() => {
    if (!still) void animate(scope.current, SHAKE, { duration: SHAKE_SECONDS });
  }, [animate, scope, still]);

  return [scope, shake] as const;
}
