import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, Compass, RotateCcw, Sparkles } from 'lucide-react';
import {
  AnimatedHero,
  CinematicPreloader,
  DestinationCard,
  PageTransition,
  RevealOnScroll,
  SmoothScrollSection,
  StaggerContainer,
  StaggerItem,
} from '../components/animations';
import { FloatingNavbar } from '../components/layout/FloatingNavbar';
import { Footer } from '../components/layout/Footer';
import { FloatingSearchPanel } from '../components/landing/FloatingSearchPanel';
import { AiPlanningSection } from '../components/landing/AiPlanningSection';
import { RouteOptimizationSection } from '../components/landing/RouteOptimizationSection';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { DestinationPreviewModal } from '../components/landing/DestinationPreviewModal';
import { useAuth } from '../context/AuthContext';
import { SAMPLE_DESTINATIONS } from '../data/sampleDestinations';

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showPreloader, setShowPreloader] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedDestination, setSelectedDestination] = useState(null);
  const shouldReduceMotion = useReducedMotion();

  const filteredDestinations = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return SAMPLE_DESTINATIONS;
    return SAMPLE_DESTINATIONS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.region.toLowerCase().includes(q) ||
        d.tagline.toLowerCase().includes(q)
    );
  }, [searchFilter]);

  function scrollToSection(id) {
    const el = document.querySelector(id);
    if (el) {
      el.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
    }
  }

  function handleSearchPreview({ query, days, travellers, budget }) {
    const cleanDays = parseInt(days, 10) || 3;
    const cleanTravellers = parseInt(travellers, 10) || 2;
    const cleanBudget = Number(String(budget).replace(/[^0-9]/g, '')) || 15000;
    navigate(
      `/create?destination=${encodeURIComponent(query || 'Munnar')}&days=${cleanDays}&travellers=${cleanTravellers}&budget=${cleanBudget}`
    );
  }

  return (
    <LayoutGroup>
      <div className="min-h-screen bg-offwhite text-forest-950 overflow-x-clip">
        <AnimatePresence>
          {showPreloader && (
            <CinematicPreloader onComplete={() => setShowPreloader(false)} />
          )}
        </AnimatePresence>

        <FloatingNavbar
          showLogo={!showPreloader}
          loginLabel={user ? 'Dashboard' : 'Login'}
          onLoginClick={() => navigate(user ? '/dashboard' : '/auth')}
          onPlanTripClick={() => navigate('/create')}
        />

        <PageTransition>
          <main>
            {/* 1. Cinematic Hero */}
            <AnimatedHero
              id="hero"
              imageSrc="/images/hero-mountains.jpg"
              imageAlt="Sunrise over misty mountain ridges in Kolukkumalai, Munnar"
            >
              <div className="max-w-4xl space-y-6">
                <motion.div
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: showPreloader ? 1.55 : 0.1, duration: 0.65 }}
                  className="inline-flex items-center gap-2 rounded-full bg-forest-950/55 backdrop-blur-md border border-sand-200/30 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-sand-200"
                >
                  <Sparkles className="w-3.5 h-3.5 text-sand-300" />
                  AI Travel Planner &amp; Route Optimizer
                </motion.div>

                <motion.h1
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 26 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: showPreloader ? 1.7 : 0.2,
                    duration: 0.8,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="font-display text-5xl sm:text-6xl lg:text-7xl font-semibold text-offwhite tracking-tight leading-[1.03]"
                >
                  Your Journey, Perfectly Planned.
                </motion.h1>

                <motion.p
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: showPreloader ? 1.85 : 0.3,
                    duration: 0.75,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="text-lg sm:text-xl text-sand-100/90 max-w-2xl leading-relaxed"
                >
                  Discover places. Optimize journeys. Create memories.
                </motion.p>

                <motion.div
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: showPreloader ? 1.98 : 0.4,
                    duration: 0.7,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="flex flex-wrap items-center gap-3.5 pt-1"
                >
                  <motion.button
                    type="button"
                    whileHover={shouldReduceMotion ? undefined : { scale: 1.04, y: -2 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    onClick={() => scrollToSection('#explore')}
                    className="inline-flex items-center gap-2.5 rounded-full bg-sand-200 hover:bg-sand-100 text-forest-950 px-7 py-3.5 text-sm font-semibold shadow-xl transition-colors cursor-pointer"
                  >
                    <Compass className="w-4 h-4" />
                    Explore Destinations
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    onClick={() => navigate('/demo/munnar')}
                    className="inline-flex items-center gap-2 rounded-full bg-forest-950/60 hover:bg-forest-950/80 border border-sand-200/35 backdrop-blur-md text-offwhite px-6 py-3.5 text-sm font-medium transition-colors cursor-pointer"
                  >
                    Open Munnar 3-Day Demo
                    <ArrowDown className="w-4 h-4 -rotate-90" />
                  </motion.button>
                </motion.div>
              </div>

              {/* Floating Destination Search Panel */}
              <motion.div
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: showPreloader ? 2.1 : 0.48,
                  duration: 0.8,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-10 sm:mt-14"
              >
                <FloatingSearchPanel onPreviewSearch={handleSearchPreview} />
              </motion.div>
            </AnimatedHero>

            {/* 2. Popular Destinations */}
            <SmoothScrollSection
              id="explore"
              ariaLabelledBy="explore-heading"
              className="py-20 sm:py-28 bg-offwhite"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                  <RevealOnScroll direction="up" className="max-w-2xl">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-forest-700">
                      Curated Horizons · Sample Collection
                    </p>
                    <h2
                      id="explore-heading"
                      className="mt-3 font-display text-4xl sm:text-5xl font-semibold text-forest-950 tracking-tight"
                    >
                      Popular destinations crafted for slow, intelligent exploration.
                    </h2>
                  </RevealOnScroll>

                  {searchFilter && (
                    <div className="flex items-center gap-3 self-start md:self-end">
                      <span className="text-xs font-medium text-forest-800 bg-sand-100 border border-sand-200 rounded-full px-3.5 py-1.5">
                        Filtered by &ldquo;{searchFilter}&rdquo;
                      </span>
                      <button
                        type="button"
                        onClick={() => setSearchFilter('')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-forest-800/20 px-3.5 py-1.5 text-xs font-semibold text-forest-900 hover:bg-sand-100 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                      </button>
                    </div>
                  )}
                </div>

                {filteredDestinations.length > 0 ? (
                  <StaggerContainer
                    staggerDelay={0.09}
                    className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
                  >
                    {filteredDestinations.map((destination) => (
                      <StaggerItem key={destination.id}>
                        <DestinationCard
                          destination={destination}
                          isSelected={selectedDestination?.id === destination.id}
                          onSelect={setSelectedDestination}
                        />
                      </StaggerItem>
                    ))}
                  </StaggerContainer>
                ) : (
                  <div className="mt-12 rounded-3xl bg-white border border-sand-200 p-10 text-center space-y-3">
                    <p className="font-display text-2xl font-semibold text-forest-950">
                      No sample destination matched &ldquo;{searchFilter}&rdquo;
                    </p>
                    <p className="text-sm text-forest-800/75">
                      Phase 1 showcases 6 curated destinations: Munnar, Wayanad, Goa, Manali,
                      Kashmir, and Bali.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchFilter('')}
                      className="mt-2 inline-flex items-center gap-2 rounded-full bg-forest-800 text-offwhite px-5 py-2.5 text-xs font-semibold hover:bg-forest-700 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Show All Destinations
                    </button>
                  </div>
                )}
              </div>
            </SmoothScrollSection>

            {/* 3. AI Travel Planning Introduction & Munnar Demo */}
            <AiPlanningSection />

            {/* 4. Route Optimization Showcase */}
            <RouteOptimizationSection />

            {/* 5. How It Works */}
            <HowItWorksSection onExploreClick={() => scrollToSection('#explore')} />
          </main>
        </PageTransition>

        <Footer />

        {/* Shared-element Destination Preview Modal */}
        <AnimatePresence>
          {selectedDestination && (
            <DestinationPreviewModal
              destination={selectedDestination}
              onClose={() => setSelectedDestination(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
}
