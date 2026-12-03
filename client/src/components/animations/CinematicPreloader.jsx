import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { TripCraftLogo } from './TripCraftLogo';

export function CinematicPreloader({ onComplete, durationMs = 1750 }) {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const delay = shouldReduceMotion ? 250 : durationMs;
    const timer = window.setTimeout(() => {
      onComplete?.();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [durationMs, onComplete, shouldReduceMotion]);

  return (
    <motion.div
      key="cinematic-preloader"
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        transition: { duration: shouldReduceMotion ? 0.2 : 0.65, ease: [0.22, 1, 0.36, 1] },
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-forest-950 text-offwhite px-6 overflow-hidden"
      role="status"
      aria-label="Loading TripCraft"
    >
      {/* Ambient radial light */}
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(212, 185, 150, 0.2), rgba(15, 36, 25, 0) 62%)',
        }}
      />

      {/* Animated topographic route trace */}
      <svg
        className="pointer-events-none absolute w-[420px] max-w-[90vw] opacity-25"
        viewBox="0 0 420 140"
        fill="none"
        aria-hidden="true"
      >
        <motion.path
          d="M12 110 C 90 35, 155 125, 225 65 C 295 10, 345 90, 408 26"
          stroke="#D4B996"
          strokeWidth="1.5"
          strokeDasharray="4 6"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: shouldReduceMotion ? 0.1 : 1.35, ease: 'easeInOut' }}
        />
      </svg>

      <motion.div
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.9, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center gap-6"
      >
        <TripCraftLogo variant="light" size="lg" shared />

        <div className="w-44 h-[2px] bg-forest-800 rounded-full overflow-hidden">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: shouldReduceMotion ? 0.15 : (durationMs - 200) / 1000,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ originX: 0 }}
            className="h-full bg-gradient-to-r from-sand-400 via-sand-200 to-offwhite"
          />
        </div>
      </motion.div>

      <button
        type="button"
        onClick={() => onComplete?.()}
        className="relative z-10 mt-10 text-xs uppercase tracking-[0.22em] text-sand-300/75 hover:text-offwhite transition-colors cursor-pointer"
      >
        Skip Intro
      </button>
    </motion.div>
  );
}
