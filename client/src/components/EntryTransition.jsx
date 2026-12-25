import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { StadiumBackdrop } from './StadiumBackdrop.jsx';

export function EntryTransition({ onComplete }) {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const duration = shouldReduceMotion ? 350 : 1800;
    const timer = setTimeout(onComplete, duration);

    function handleKey(e) {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        onComplete();
      }
    }

    window.addEventListener('keydown', handleKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [onComplete, shouldReduceMotion]);

  if (shouldReduceMotion) {
    return (
      <motion.div
        role="button"
        tabIndex={0}
        aria-label="Skip intro"
        onClick={onComplete}
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
        className="fixed inset-0 z-50 bg-[#050b18]"
      />
    );
  }

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label="Entering match centre, click or press any key to skip"
      onClick={onComplete}
      initial={{ opacity: 1, rotateY: 0 }}
      animate={{ opacity: [1, 1, 0], rotateY: [0, 0, -85] }}
      transition={{ duration: 1.8, times: [0, 0.65, 1], ease: 'easeInOut' }}
      style={{ transformPerspective: 1200, transformOrigin: 'left center' }}
      className="fixed inset-0 z-50 overflow-hidden bg-[#050b18]"
    >
      <StadiumBackdrop />

      {/* Faint trail */}
      <motion.div
        initial={{ opacity: 0, x: '35vw', y: '35vh', scale: 0.6 }}
        animate={{ opacity: [0, 0.35, 0], x: '-35vw', y: '-35vh', scale: 1.1 }}
        transition={{ duration: 1.0, ease: 'easeOut' }}
        className="absolute left-1/2 top-1/2 h-4 w-32 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-full bg-gradient-to-r from-red-500/40 to-transparent blur-sm"
      />

      {/* Rolling red cricket ball */}
      <motion.div
        initial={{ x: '42vw', y: '42vh', rotate: 0, opacity: 1 }}
        animate={{ x: '-42vw', y: '-42vh', rotate: -720, opacity: [1, 1, 0] }}
        transition={{ duration: 1.05, ease: 'easeInOut' }}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#dc2626" />
          <path
            d="M10 14 Q24 24 38 34"
            stroke="#fecaca"
            strokeWidth="2"
            strokeDasharray="3 3"
            fill="none"
          />
        </svg>
      </motion.div>

      <p className="absolute bottom-6 inset-x-0 text-center text-xs text-slate-400">
        Click or press any key to skip
      </p>
    </motion.div>
  );
}
