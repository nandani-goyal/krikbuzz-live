import { motion, useReducedMotion } from 'framer-motion';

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
        <svg width={size} height={size} viewBox="0 0 100 100">
          <defs>
            <radialGradient id="ballGloss" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#fca5a5" />
              <stop offset="25%" stopColor="#dc2626" />
              <stop offset="75%" stopColor="#991b1b" />
              <stop offset="100%" stopColor="#450a0a" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="44" fill="url(#ballGloss)" />
          <ellipse cx="36" cy="30" rx="14" ry="8" fill="#ffffff" opacity="0.22" />
          <path
            d="M22 28 Q50 50 78 72"
            stroke="#f8fafc"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            fill="none"
          />
          <path
            d="M26 24 Q54 46 82 68"
            stroke="#f8fafc"
            strokeWidth="1.5"
            strokeDasharray="3 5"
            opacity="0.85"
            fill="none"
          />
        </svg>
      </motion.div>
      <div className="mt-1 h-2.5 w-14 rounded-full bg-black/55 blur-sm" />
    </div>
  );
}
