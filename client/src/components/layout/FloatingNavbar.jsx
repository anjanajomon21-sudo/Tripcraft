import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Compass, LogIn, Menu, X } from 'lucide-react';
import { TripCraftLogo } from '../animations';

const NAV_LINKS = [
  { label: 'Home', href: '#hero' },
  { label: 'Explore', href: '#explore' },
  { label: 'How It Works', href: '#how-it-works' },
];

export function FloatingNavbar({
  showLogo = true,
  loginLabel = 'Login',
  onLoginClick,
  onPlanTripClick,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 48);
    }
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  function handleAnchorClick(e, href) {
    e.preventDefault();
    setMobileOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
    }
  }

  return (
    <header className="fixed top-4 inset-x-0 z-40 px-4 sm:px-6 lg:px-8 pointer-events-none">
      <nav
        aria-label="Primary navigation"
        className={`pointer-events-auto mx-auto max-w-7xl rounded-full px-4 sm:px-6 py-2.5 transition-all duration-500 flex items-center justify-between gap-4 ${
          scrolled
            ? 'glass-panel shadow-lg border border-sand-200/90 text-forest-950'
            : 'glass-panel-dark shadow-2xl text-offwhite'
        }`}
      >
        {/* Logo slot (shared layoutId from CinematicPreloader) */}
        <a
          href="#hero"
          onClick={(e) => handleAnchorClick(e, '#hero')}
          className="min-w-[140px] flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-sand-300 rounded-xl"
        >
          {showLogo ? (
            <TripCraftLogo variant={scrolled ? 'dark' : 'light'} size="sm" shared />
          ) : (
            <span className="h-10" aria-hidden="true" />
          )}
        </a>

        {/* Desktop links */}
        <ul className="hidden md:flex items-center gap-7 text-sm font-medium">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                onClick={(e) => handleAnchorClick(e, link.href)}
                className={`relative py-1 transition-colors ${
                  scrolled
                    ? 'text-forest-900/80 hover:text-forest-950'
                    : 'text-offwhite/85 hover:text-sand-200'
                }`}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        {/* Desktop actions */}
        <div className="hidden md:flex items-center gap-3">
          <motion.button
            type="button"
            whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            onClick={onLoginClick}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
              scrolled
                ? 'text-forest-900 hover:bg-sand-200/60'
                : 'text-offwhite/90 hover:bg-white/10'
            }`}
          >
            <LogIn className="w-4 h-4" />
            {loginLabel}
          </motion.button>

          <motion.button
            type="button"
            whileHover={shouldReduceMotion ? undefined : { scale: 1.04, y: -1 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            onClick={onPlanTripClick}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-sm transition-colors cursor-pointer ${
              scrolled
                ? 'bg-forest-800 text-offwhite hover:bg-forest-700'
                : 'bg-sand-200 text-forest-950 hover:bg-sand-100'
            }`}
          >
            <Compass className="w-4 h-4" />
            Plan My Trip
          </motion.button>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className={`md:hidden p-2 rounded-full transition-colors cursor-pointer ${
            scrolled ? 'hover:bg-sand-200/70 text-forest-950' : 'hover:bg-white/10 text-offwhite'
          }`}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {/* Mobile navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto md:hidden mt-3 mx-auto max-w-7xl rounded-3xl glass-panel border border-sand-200 shadow-2xl p-5 text-forest-950 space-y-4"
          >
            <ul className="space-y-2">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => handleAnchorClick(e, link.href)}
                    className="block rounded-2xl px-4 py-2.5 text-base font-medium text-forest-900 hover:bg-sand-200/60 transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>

            <div className="pt-3 border-t border-sand-200 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLoginClick?.();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full border border-forest-800/20 px-4 py-2.5 text-sm font-medium text-forest-900 hover:bg-sand-100 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                {loginLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onPlanTripClick?.();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-forest-800 px-5 py-2.5 text-sm font-semibold text-offwhite hover:bg-forest-700 cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                Plan My Trip
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
