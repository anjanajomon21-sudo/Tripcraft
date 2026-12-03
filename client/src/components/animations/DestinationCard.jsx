import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { ArrowUpRight, Calendar, Sparkles } from 'lucide-react';

export function DestinationCard({ destination, onSelect, isSelected = false }) {
  const shouldReduceMotion = useReducedMotion();
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { stiffness: 220, damping: 24 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [6, -6]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-6, 6]), springConfig);

  function handleMouseMove(e) {
    if (shouldReduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(px);
    mouseY.set(py);
  }

  function handleMouseLeave() {
    mouseX.set(0);
    mouseY.set(0);
  }

  return (
    <motion.article
      layoutId={isSelected ? undefined : `destination-card-${destination.id}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => onSelect?.(destination)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect?.(destination);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Explore ${destination.name}, ${destination.region}`}
      style={
        shouldReduceMotion
          ? undefined
          : {
              rotateX,
              rotateY,
              transformPerspective: 1000,
            }
      }
      whileHover={shouldReduceMotion ? undefined : { y: -6 }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex flex-col overflow-hidden rounded-3xl bg-white border border-sand-200/80 shadow-sm hover:shadow-xl transition-shadow duration-500 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
    >
      {/* Image stage with hover zoom */}
      <div className="relative h-64 sm:h-72 overflow-hidden bg-forest-900">
        <motion.img
          layoutId={isSelected ? undefined : `destination-image-${destination.id}`}
          src={destination.image}
          alt={destination.imageAlt}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(15,36,25,0.22) 0%, rgba(15,36,25,0.05) 45%, rgba(15,36,25,0.78) 100%)',
          }}
        />

        {/* Top badges */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-950/65 backdrop-blur-md border border-white/20 px-3 py-1 text-xs font-medium text-offwhite">
            <Calendar className="w-3.5 h-3.5 text-sand-300" />
            {destination.bestTime}
          </span>

          {destination.isFeaturedDemo && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sand-300/95 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-forest-950 shadow-sm">
              <Sparkles className="w-3 h-3" />
              Sample Demo
            </span>
          )}
        </div>

        {/* Bottom title overlay */}
        <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-sand-200/90 font-medium">
              {destination.region}
            </p>
            <h3 className="font-display text-3xl font-semibold text-offwhite tracking-tight">
              {destination.name}
            </h3>
          </div>

          <span className="w-10 h-10 rounded-full bg-offwhite/90 text-forest-950 flex items-center justify-center shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:bg-sand-200">
            <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6 bg-offwhite/60">
        <p className="text-sm text-forest-900/80 leading-relaxed">
          {destination.tagline}
        </p>

        <div className="mt-5 pt-4 border-t border-sand-200/80 flex items-center justify-between text-xs text-forest-800">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-forest-950">{destination.idealDuration}</span>
            <span className="text-sand-500">•</span>
            <span>Sample ~{destination.sampleBudget}</span>
          </div>
          <span className="font-medium text-forest-700 group-hover:text-forest-950 transition-colors">
            Preview →
          </span>
        </div>
      </div>
    </motion.article>
  );
}
