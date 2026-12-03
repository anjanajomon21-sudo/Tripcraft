import { Compass, MapPin } from 'lucide-react';
import { TripCraftLogo } from '../animations';

export function Footer() {
  return (
    <footer className="bg-forest-950 text-offwhite border-t border-forest-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-forest-800/80">
          <div className="md:col-span-5 space-y-4">
            <TripCraftLogo variant="light" size="sm" shared={false} />
            <p className="text-sm text-sand-200/80 max-w-sm leading-relaxed">
              Your Journey, Perfectly Planned. Combining layered editorial travel discovery with
              real-world route optimization.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-forest-900 border border-forest-700/70 px-3.5 py-1.5 text-xs text-sand-200">
              <Compass className="w-3.5 h-3.5 text-sand-300" />
              Phase 1 Showcase — Curated Sample Previews
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.2em] text-sand-300">
              Navigate
            </h3>
            <ul className="space-y-2.5 text-sm text-offwhite/80">
              <li>
                <a href="#hero" className="hover:text-sand-200 transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="#explore" className="hover:text-sand-200 transition-colors">
                  Explore Destinations
                </a>
              </li>
              <li>
                <a href="#ai-planner" className="hover:text-sand-200 transition-colors">
                  AI Itinerary Preview
                </a>
              </li>
              <li>
                <a href="#route-optimizer" className="hover:text-sand-200 transition-colors">
                  Route Optimizer
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-sand-200 transition-colors">
                  How It Works
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.2em] text-sand-300">
              Featured Sample Route
            </h3>
            <div className="rounded-2xl bg-forest-900/70 border border-forest-800 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-offwhite">
                <MapPin className="w-4 h-4 text-sand-300" />
                Munnar, Kerala — 3-Day Demo
              </div>
              <p className="text-xs text-sand-200/75 leading-relaxed">
                2 Travellers · ₹15,000 Sample Budget · Nature, Adventure &amp; Food.
                Itineraries and distances shown in Phase 1 are clearly labeled sample previews.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-sand-200/65">
          <p>© {new Date().getFullYear()} TripCraft. Crafted for thoughtful journeys.</p>
          <p>Forest Green, Off-White &amp; Warm Sand Editorial System</p>
        </div>
      </div>
    </footer>
  );
}
