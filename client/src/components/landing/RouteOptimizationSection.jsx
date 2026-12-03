import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Navigation, Route, Sparkles, Timer } from 'lucide-react';
import {
  AnimatedCounter,
  ParallaxSection,
  RevealOnScroll,
  SmoothScrollSection,
} from '../animations';
import { SAMPLE_ROUTE_STOPS } from '../../data/sampleDestinations';

const OPTIMIZED_PATH = 'M 16 66 C 24 58, 28 48, 34 44 C 42 36, 48 33, 56 30 C 66 36, 68 44, 74 48 C 80 38, 83 30, 86 22';
const NAIVE_PATH = 'M 16 66 L 74 48 L 34 44 L 86 22 L 56 30';

export function RouteOptimizationSection() {
  const [mode, setMode] = useState('optimized');
  const [activeStopId, setActiveStopId] = useState(3);
  const shouldReduceMotion = useReducedMotion();

  const isOptimized = mode === 'optimized';
  const activeStop =
    SAMPLE_ROUTE_STOPS.find((stop) => stop.id === activeStopId) ||
    SAMPLE_ROUTE_STOPS[0];

  return (
    <SmoothScrollSection
      id="route-optimizer"
      ariaLabelledBy="route-optimizer-heading"
      className="relative py-20 sm:py-28 bg-forest-950 text-offwhite overflow-hidden"
    >
      {/* Subtle misty background parallax */}
      <ParallaxSection
        speed={40}
        className="pointer-events-none absolute inset-0 opacity-15"
      >
        <img
          src="/images/parallax-mist.jpg"
          alt=""
          aria-hidden="true"
          className="h-[120%] w-full object-cover"
        />
      </ParallaxSection>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left column: Copy + Metrics */}
          <div className="lg:col-span-5 space-y-6">
            <RevealOnScroll direction="up">
              <div className="inline-flex items-center gap-2 rounded-full bg-forest-900 border border-sand-300/30 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-sand-200">
                <Route className="w-3.5 h-3.5 text-sand-300" />
                Route Optimization Showcase
              </div>

              <h2
                id="route-optimizer-heading"
                className="mt-4 font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08]"
              >
                Zero backtracking across winding mountain roads.
              </h2>

              <p className="mt-4 text-base text-sand-100/80 leading-relaxed">
                TripCraft converts every stop into real coordinates, evaluates road travel times,
                and sequences your day along one flowing corridor—saving hours in transit.
              </p>
            </RevealOnScroll>

            {/* Count-up stats */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-2">
              <div className="rounded-2xl bg-forest-900/80 border border-forest-700/70 p-4">
                <p className="font-display text-3xl sm:text-4xl font-semibold text-sand-200">
                  <AnimatedCounter to={isOptimized ? 34 : 0} suffix="%" />
                </p>
                <p className="mt-1 text-xs text-sand-100/75">Less Driving</p>
              </div>
              <div className="rounded-2xl bg-forest-900/80 border border-forest-700/70 p-4">
                <p className="font-display text-3xl sm:text-4xl font-semibold text-sand-200">
                  <AnimatedCounter to={isOptimized ? 50 : 76} suffix=" km" />
                </p>
                <p className="mt-1 text-xs text-sand-100/75">Corridor Loop</p>
              </div>
              <div className="rounded-2xl bg-forest-900/80 border border-forest-700/70 p-4">
                <p className="font-display text-3xl sm:text-4xl font-semibold text-sand-200">
                  <AnimatedCounter to={isOptimized ? 100 : 152} suffix="m" />
                </p>
                <p className="mt-1 text-xs text-sand-100/75">Total Drive</p>
              </div>
            </div>

            {/* Interactive Route Toggle */}
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMode('optimized')}
                className={`rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  isOptimized
                    ? 'bg-sand-200 text-forest-950 shadow-md'
                    : 'bg-forest-900 text-sand-100/80 border border-forest-700 hover:bg-forest-800'
                }`}
              >
                Optimized Order
              </button>
              <button
                type="button"
                onClick={() => setMode('naive')}
                className={`rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  !isOptimized
                    ? 'bg-sand-200 text-forest-950 shadow-md'
                    : 'bg-forest-900 text-sand-100/80 border border-forest-700 hover:bg-forest-800'
                }`}
              >
                Unoptimized (Backtracking)
              </button>
            </div>
          </div>

          {/* Right column: Animated Interactive Route Canvas */}
          <div className="lg:col-span-7">
            <RevealOnScroll direction="right">
              <div className="relative rounded-3xl bg-forest-900/85 border border-sand-200/20 p-5 sm:p-7 shadow-2xl backdrop-blur-md">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-sand-300">
                      Sample Munnar Day 2 Corridor
                    </p>
                    <p className="text-sm font-medium text-offwhite">
                      {isOptimized
                        ? 'Flowing West → East High-Range Sequence'
                        : 'Zig-zag Unsorted Stop Sequence (+26 km detour)'}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-950/90 border border-sand-300/25 px-3 py-1 text-xs text-sand-200">
                    <Sparkles className="w-3.5 h-3.5 text-sand-300" />
                    Sample Visualization
                  </span>
                </div>

                {/* Topographic interactive route map */}
                <div className="relative h-72 sm:h-80 w-full rounded-2xl bg-forest-950/90 border border-forest-800 overflow-hidden">
                  {/* Subtle grid lines */}
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(212,185,150,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,185,150,0.22) 1px, transparent 1px)',
                      backgroundSize: '36px 36px',
                    }}
                  />

                  <svg
                    viewBox="0 0 100 85"
                    preserveAspectRatio="none"
                    className="absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    {/* Faint terrain contours */}
                    <path
                      d="M -5 70 Q 35 45, 70 62 T 105 40"
                      fill="none"
                      stroke="rgba(212,185,150,0.12)"
                      strokeWidth="0.6"
                    />
                    <path
                      d="M -5 30 Q 30 12, 65 24 T 105 14"
                      fill="none"
                      stroke="rgba(212,185,150,0.12)"
                      strokeWidth="0.6"
                    />

                    {/* Animated route line */}
                    <motion.path
                      key={mode}
                      d={isOptimized ? OPTIMIZED_PATH : NAIVE_PATH}
                      fill="none"
                      stroke={isOptimized ? '#D4B996' : '#E07A5F'}
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeDasharray={isOptimized ? '0' : '2.2 2.2'}
                      initial={shouldReduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
                      whileInView={{ pathLength: 1 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: shouldReduceMotion ? 0 : 1.4, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </svg>

                  {/* Interactive Route Markers */}
                  {SAMPLE_ROUTE_STOPS.map((stop, idx) => {
                    const selected = stop.id === activeStopId;
                    return (
                      <motion.button
                        key={stop.id}
                        type="button"
                        onClick={() => setActiveStopId(stop.id)}
                        initial={shouldReduceMotion ? { scale: 1 } : { scale: 0, opacity: 0 }}
                        whileInView={{ scale: 1, opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{
                          delay: shouldReduceMotion ? 0 : 0.15 + idx * 0.1,
                          type: 'spring',
                          stiffness: 260,
                          damping: 20,
                        }}
                        style={{ left: `${stop.x}%`, top: `${stop.y}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus:outline-none"
                        aria-label={`Inspect stop ${stop.name}`}
                      >
                        <span
                          className={`relative flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold transition-transform ${
                            selected
                              ? 'bg-sand-200 text-forest-950 scale-115 shadow-lg ring-4 ring-sand-200/30'
                              : 'bg-forest-800 text-offwhite border border-sand-300/60 group-hover:scale-110'
                          }`}
                        >
                          {stop.id}
                        </span>
                        <span className="hidden sm:block mt-1.5 whitespace-nowrap rounded-full bg-forest-950/90 border border-forest-700 px-2.5 py-0.5 text-[10px] font-medium text-sand-100 shadow">
                          {stop.name}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Selected marker detail strip */}
                <div className="mt-4 rounded-2xl bg-forest-950/75 border border-forest-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-sand-200/15 text-sand-200 flex items-center justify-center">
                      <Navigation className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-sand-300">
                        {activeStop.tag} · {activeStop.time}
                      </p>
                      <p className="text-sm font-semibold text-offwhite">
                        {activeStop.name}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs text-sand-200/85">
                    <Timer className="w-3.5 h-3.5 text-sand-300" />
                    {activeStop.note}
                  </span>
                </div>
              </div>
            </RevealOnScroll>
          </div>
        </div>
      </div>
    </SmoothScrollSection>
  );
}
