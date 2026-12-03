import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Compass, Lock, X } from 'lucide-react';

export function PhaseNoticeModal({ isOpen, onClose, onJumpToSample }) {
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="phase-notice-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl bg-offwhite text-forest-950 p-6 sm:p-7 shadow-2xl border border-sand-200 space-y-5"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 w-9 h-9 rounded-full hover:bg-sand-200/70 flex items-center justify-center text-forest-900 cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-12 h-12 rounded-2xl bg-forest-800 text-sand-200 flex items-center justify-center">
          <Lock className="w-5 h-5" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest-700">
            Phase 1 Showcase
          </p>
          <h3 id="phase-notice-title" className="font-display text-3xl font-semibold">
            Account Login Arrives Next
          </h3>
          <p className="text-sm text-forest-900/75 leading-relaxed">
            Phase 1 focuses exclusively on the TripCraft landing experience and layered animation
            system. Real JWT authentication, user dashboards, and saved MongoDB itineraries will
            be built in the upcoming backend &amp; auth phases.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onJumpToSample?.();
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-forest-800 hover:bg-forest-700 text-offwhite px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            View Munnar Sample
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-sand-300 px-5 py-2.5 text-sm font-medium text-forest-900 hover:bg-sand-100 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
