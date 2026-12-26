import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { StadiumBackdrop } from './StadiumBackdrop.jsx';
import { CricketBallSvg } from './CricketBallSvg.jsx';

export function EntryTransition({ onComplete }) {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const duration = shouldReduceMotion ? 200 : 1400;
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
      <div
        role="button"
        tabIndex={0}
        aria-label="Skip intro"
        onClick={onComplete}
        className="fixed inset-0 z-50 bg-[#050b18]/90"
      />
    );
  }

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label="Entering match centre, click or press any key to skip"
      onClick={onComplete}
      initial={{ opacity: 1 }}
      animate={{ opacity: [1, 1, 0] }}
      transition={{ duration: 1.4, times: [0, 0.7, 1], ease: 'easeInOut' }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#050b18]"
    >
      <StadiumBackdrop />

      <motion.div
        initial={{ y: -80, scale: 1, opacity: 1 }}
        animate={{ y: 0, scale: [1, 2.6, 3.2], opacity: [1, 1, 0] }}
        transition={{ duration: 1.3, times: [0, 0.7, 1], ease: 'easeInOut' }}
        className="relative z-10"
      >
        <CricketBallSvg size={92} />
      </motion.div>

      <p className="absolute bottom-6 inset-x-0 text-center text-xs text-slate-400">
        Click or press any key to skip
      </p>
    </motion.div>
  );
}
