import { motion } from 'framer-motion';

export function TripCraftLogo({
  variant = 'light',
  size = 'md',
  shared = true,
  className = '',
}) {
  const isLight = variant === 'light';
  const markSize = size === 'lg' ? 'w-14 h-14' : 'w-10 h-10';
  const textSize = size === 'lg' ? 'text-3xl sm:text-4xl' : 'text-xl';

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <motion.div
        layoutId={shared ? 'tripcraft-logo-mark' : undefined}
        transition={{ type: 'spring', stiffness: 160, damping: 24 }}
        className={`${markSize} rounded-2xl flex items-center justify-center shadow-lg ${
          isLight
            ? 'bg-sand-200/15 border border-sand-200/35 text-sand-100 backdrop-blur-md'
            : 'bg-forest-800 border border-forest-700 text-offwhite'
        }`}
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className={size === 'lg' ? 'w-7 h-7' : 'w-5 h-5'}
          aria-hidden="true"
        >
          <path
            d="M7 25C10.5 19 14 14 18 14C22 14 23 22 28.5 11"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="7" cy="25" r="2.4" fill="#D4B996" />
          <circle cx="28.5" cy="11" r="2.8" fill="#FAF8F4" stroke="#1B3B2B" strokeWidth="1.2" />
        </svg>
      </motion.div>

      <motion.div
        layoutId={shared ? 'tripcraft-logo-text' : undefined}
        transition={{ type: 'spring', stiffness: 160, damping: 24 }}
        className="flex flex-col leading-none"
      >
        <span
          className={`font-display font-semibold tracking-tight ${textSize} ${
            isLight ? 'text-offwhite' : 'text-forest-950'
          }`}
        >
          TripCraft
        </span>
        {size === 'lg' && (
          <span className="mt-1 text-[11px] uppercase tracking-[0.28em] text-sand-300 font-sans">
            Curated Journeys
          </span>
        )}
      </motion.div>
    </div>
  );
}
