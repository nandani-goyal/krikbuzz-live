import { motion, useReducedMotion } from 'framer-motion';
import { CricketBallIcon } from './Icons3D.jsx';

export function CricketBallSvg({ size = 84 }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="relative inline-flex flex-col items-center" aria-hidden="true">
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : { y: [0, -8, 0], rotate: [0, 12, -8, 0] }
        }
        transition={
          shouldReduceMotion
            ? undefined
            : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
        }
      >
        <CricketBallIcon size={size} />
      </motion.div>
      <div className="mt-1 h-2.5 w-14 rounded-full bg-black/55 blur-sm" />
    </div>
  );
}
