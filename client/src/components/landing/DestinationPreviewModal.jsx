import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Calendar, Compass, IndianRupee, MapPin, Mountain, Sparkles, X } from 'lucide-react';

export function DestinationPreviewModal({ destination, onClose }) {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!destination) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [destination, onClose]);

  if (!destination) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/75 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dest-modal-title"
    >
      <motion.div
        layoutId={`destination-card-${destination.id}`}
        onClick={(e) => e.stopPropagation()}
        transition={{ duration: shouldReduceMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-offwhite text-forest-950 shadow-2xl border border-sand-200"
      >
        <div className="relative h-64 sm:h-80 overflow-hidden">
          <motion.img
            layoutId={`destination-image-${destination.id}`}
            src={destination.image}
            alt={destination.imageAlt}
            className="h-full w-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(15,36,25,0.25) 0%, rgba(15,36,25,0.82) 100%)',
            }}
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close destination preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-forest-950/70 text-offwhite hover:bg-forest-950 flex items-center justify-center backdrop-blur-md cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-5 left-6 right-6 text-offwhite">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="rounded-full bg-sand-200/90 text-forest-950 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
                Sample Preview
              </span>
              <span className="text-xs uppercase tracking-[0.2em] text-sand-200">
                {destination.region}
              </span>
            </div>
            <h3 id="dest-modal-title" className="font-display text-4xl sm:text-5xl font-semibold">
              {destination.name}
            </h3>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <p className="text-base text-forest-900/80 leading-relaxed">
            {destination.tagline}
          </p>

          {/* Key facts grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white border border-sand-200 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                <Calendar className="w-3.5 h-3.5" />
                Best Season
              </p>
              <p className="mt-1 text-sm font-semibold">{destination.bestTime}</p>
            </div>
            <div className="rounded-2xl bg-white border border-sand-200 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                <Compass className="w-3.5 h-3.5" />
                Ideal Stay
              </p>
              <p className="mt-1 text-sm font-semibold">{destination.idealDuration}</p>
            </div>
            <div className="rounded-2xl bg-white border border-sand-200 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                <IndianRupee className="w-3.5 h-3.5" />
                Sample Budget
              </p>
              <p className="mt-1 text-sm font-semibold">{destination.sampleBudget}</p>
            </div>
            <div className="rounded-2xl bg-white border border-sand-200 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                <Mountain className="w-3.5 h-3.5" />
                Elevation
              </p>
              <p className="mt-1 text-sm font-semibold">{destination.elevation}</p>
            </div>
          </div>

          {/* Highlights */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700 mb-3">
              Curated Highlights
            </h4>
            <ul className="space-y-2">
              {destination.highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="flex items-center gap-2.5 text-sm text-forest-950 bg-white rounded-xl px-4 py-2.5 border border-sand-200/80"
                >
                  <Sparkles className="w-4 h-4 text-sand-500 shrink-0" />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Sample Munnar 3-Day Summary if available */}
          {destination.sampleItinerary && (
            <div className="rounded-2xl bg-forest-950 text-offwhite p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-sand-300">
                  Munnar 3-Day Sample Demonstration
                </span>
                <span className="text-xs text-sand-200/80">
                  2 Travellers · ₹15,000
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {destination.sampleItinerary.map((day) => (
                  <div
                    key={day.day}
                    className="rounded-xl bg-forest-900 border border-forest-800 p-3"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-sand-300">
                      Day {day.day}
                    </p>
                    <p className="mt-1 text-sm font-semibold">{day.title}</p>
                    <p className="mt-1 text-xs text-sand-200/75">
                      {day.stops.length} stops · {day.estimatedCost}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-sand-200">
            <span className="inline-flex items-center gap-1.5 text-xs text-forest-800/70">
              <MapPin className="w-3.5 h-3.5" />
              {destination.coordinates} · Phase 1 Sample Data
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-forest-800 hover:bg-forest-700 text-offwhite px-5 py-2 text-sm font-semibold transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
