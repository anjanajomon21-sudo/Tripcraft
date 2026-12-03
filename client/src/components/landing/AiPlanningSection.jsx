import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Clock, Compass, IndianRupee, Sparkles, Utensils, Mountain, Trees } from 'lucide-react';
import {
  FloatingPanel,
  ParallaxSection,
  RevealOnScroll,
  SmoothScrollSection,
} from '../animations';
import { SAMPLE_DESTINATIONS } from '../../data/sampleDestinations';

const TYPE_ICONS = {
  Nature: Trees,
  Adventure: Mountain,
  Food: Utensils,
};

export function AiPlanningSection() {
  const munnar = SAMPLE_DESTINATIONS[0];
  const [activeDay, setActiveDay] = useState(1);
  const shouldReduceMotion = useReducedMotion();

  const currentDay =
    munnar.sampleItinerary.find((item) => item.day === activeDay) ||
    munnar.sampleItinerary[0];

  return (
    <SmoothScrollSection
      id="ai-planner"
      ariaLabelledBy="ai-planner-heading"
      className="py-20 sm:py-28 bg-cream/65 border-y border-sand-200/70 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left: Layered parallax image composition */}
          <div className="lg:col-span-5 relative">
            <RevealOnScroll direction="left">
              <div className="relative h-[440px] sm:h-[520px] rounded-3xl">
                <ParallaxSection
                  speed={36}
                  className="h-full w-full rounded-3xl shadow-2xl border border-sand-200"
                >
                  <img
                    src="/images/munnar.jpg"
                    alt="Lockhart tea plantations in Munnar, Kerala"
                    className="h-[560px] w-full object-cover"
                  />
                </ParallaxSection>

                {/* Secondary overlapping foreground layer */}
                <ParallaxSection
                  speed={-24}
                  className="hidden sm:block absolute -bottom-6 -right-6 w-48 h-56 rounded-3xl shadow-2xl border-4 border-offwhite"
                >
                  <img
                    src="/images/parallax-mist.jpg"
                    alt="Misty Western Ghats mountain ridges"
                    className="h-64 w-full object-cover"
                  />
                </ParallaxSection>

                {/* Floating glass telemetry card */}
                <FloatingPanel
                  variant="light"
                  floatDistance={6}
                  duration={6.5}
                  className="absolute top-5 left-5 right-5 sm:right-auto sm:w-72 p-4 shadow-xl"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest-700">
                        Sample Demo Trip
                      </p>
                      <p className="font-display text-xl font-semibold text-forest-950">
                        Munnar, Kerala
                      </p>
                    </div>
                    <span className="rounded-full bg-forest-800 text-offwhite px-3 py-1 text-xs font-semibold">
                      3 Days
                    </span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-sand-200 flex items-center justify-between text-xs text-forest-900">
                    <span>2 Travellers</span>
                    <span className="font-semibold text-forest-800">Budget: ₹15,000</span>
                  </div>
                </FloatingPanel>
              </div>
            </RevealOnScroll>
          </div>

          {/* Right: AI planning introduction & interactive Munnar day preview */}
          <div className="lg:col-span-7 space-y-7">
            <RevealOnScroll direction="up">
              <div className="inline-flex items-center gap-2 rounded-full bg-forest-100 border border-forest-600/20 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-forest-800">
                <Sparkles className="w-3.5 h-3.5 text-forest-700" />
                AI Travel Planning · Sample Preview
              </div>

              <h2
                id="ai-planner-heading"
                className="mt-4 font-display text-4xl sm:text-5xl font-semibold text-forest-950 tracking-tight leading-[1.08]"
              >
                Day-wise itineraries shaped around real places, pace &amp; budget.
              </h2>

              <p className="mt-4 text-base sm:text-lg text-forest-900/75 leading-relaxed">
                Rather than dumping a generic checklist, TripCraft clusters nearby sights into
                calm, realistic days with visit durations, dining stops, and cost awareness.
                Explore our clearly labeled <strong>Munnar 3-Day Sample Demonstration</strong> below.
              </p>
            </RevealOnScroll>

            {/* Interactive Sample Itinerary Card */}
            <RevealOnScroll direction="up" delay={0.12}>
              <div className="rounded-3xl bg-white border border-sand-200/90 shadow-lg p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-sand-200/80">
                  <div className="flex flex-wrap items-center gap-2">
                    {munnar.sampleItinerary.map((dayItem) => {
                      const isActive = dayItem.day === activeDay;
                      return (
                        <button
                          key={dayItem.day}
                          type="button"
                          onClick={() => setActiveDay(dayItem.day)}
                          className={`relative rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                            isActive
                              ? 'text-offwhite'
                              : 'text-forest-800 hover:bg-sand-100'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="ai-day-pill"
                              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                              className="absolute inset-0 rounded-full bg-forest-800"
                            />
                          )}
                          <span className="relative z-10">Day {dayItem.day}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-forest-800">
                    <span className="inline-flex items-center gap-1 rounded-full bg-sand-100 px-3 py-1 font-medium">
                      <Compass className="w-3.5 h-3.5 text-forest-700" />
                      {currentDay.cluster}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-forest-100 px-3 py-1 font-semibold text-forest-900">
                      <IndianRupee className="w-3.5 h-3.5" />
                      {currentDay.estimatedCost.replace('₹', '')} est.
                    </span>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentDay.day}
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="pt-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-2xl font-semibold text-forest-950">
                        {currentDay.title}
                      </h3>
                      <span className="text-xs font-medium text-forest-700">
                        {currentDay.distanceKm} km total · ~{currentDay.driveMinutes} min drive
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {currentDay.stops.map((stop) => {
                        const Icon = TYPE_ICONS[stop.type] || Compass;
                        return (
                          <div
                            key={`${currentDay.day}-${stop.name}`}
                            className="flex items-start gap-3 rounded-2xl bg-offwhite border border-sand-200/70 p-3.5"
                          >
                            <div className="w-9 h-9 rounded-xl bg-forest-800/10 text-forest-800 flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-sand-500">
                                {stop.time}
                              </p>
                              <p className="text-sm font-semibold text-forest-950 truncate">
                                {stop.name}
                              </p>
                              <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-forest-800/70">
                                <Clock className="w-3 h-3" />
                                {stop.duration} · {stop.type}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <p className="text-[11px] text-forest-800/65 pt-1">
                      Note: Curated Phase 1 sample data for Munnar (Nature, Adventure, Food). Live Gemini AI generation is scheduled for upcoming phases.
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </RevealOnScroll>
          </div>
        </div>
      </div>
    </SmoothScrollSection>
  );
}
