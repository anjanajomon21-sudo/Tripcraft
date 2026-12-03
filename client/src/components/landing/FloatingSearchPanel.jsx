import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Calendar, IndianRupee, MapPin, Search, Sparkles, Users } from 'lucide-react';
import { FloatingPanel } from '../animations';
import { SAMPLE_DESTINATIONS } from '../../data/sampleDestinations';

export function FloatingSearchPanel({ onPreviewSearch }) {
  const shouldReduceMotion = useReducedMotion();
  const [query, setQuery] = useState('Munnar');
  const [days, setDays] = useState('3 Days');
  const [travellers, setTravellers] = useState('2 Travellers');
  const [budget, setBudget] = useState('₹15,000');

  function handleSubmit(e) {
    e.preventDefault();
    onPreviewSearch?.({
      query: query.trim(),
      days,
      travellers,
      budget,
    });
  }

  return (
    <FloatingPanel
      variant="light"
      floatDistance={5}
      duration={7}
      className="p-4 sm:p-5 lg:p-6 border border-white/55 text-forest-950 max-w-5xl w-full"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-forest-800">
          <Sparkles className="w-3.5 h-3.5 text-sand-500" />
          Destination Discovery Bar
        </div>
        <span className="rounded-full bg-sand-200/80 px-2.5 py-0.5 text-[11px] font-medium text-forest-900">
          AI + Route Optimizer
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
      >
        {/* Destination */}
        <label className="lg:col-span-4 flex flex-col gap-1.5 rounded-2xl bg-white/80 px-3.5 py-2.5 border border-sand-200/80 focus-within:border-forest-700 transition-colors">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
            <MapPin className="w-3.5 h-3.5" />
            Destination
          </span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Munnar, Wayanad, Goa..."
            className="bg-transparent text-sm font-medium text-forest-950 placeholder:text-forest-800/45 focus:outline-none"
          />
        </label>

        {/* Duration */}
        <label className="lg:col-span-2 flex flex-col gap-1.5 rounded-2xl bg-white/80 px-3.5 py-2.5 border border-sand-200/80 focus-within:border-forest-700 transition-colors">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
            <Calendar className="w-3.5 h-3.5" />
            Duration
          </span>
          <select
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className="bg-transparent text-sm font-medium text-forest-950 focus:outline-none cursor-pointer"
          >
            <option value="3 Days">3 Days</option>
            <option value="4 Days">4 Days</option>
            <option value="5 Days">5 Days</option>
          </select>
        </label>

        {/* Travellers */}
        <label className="lg:col-span-2 flex flex-col gap-1.5 rounded-2xl bg-white/80 px-3.5 py-2.5 border border-sand-200/80 focus-within:border-forest-700 transition-colors">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
            <Users className="w-3.5 h-3.5" />
            Travellers
          </span>
          <select
            value={travellers}
            onChange={(e) => setTravellers(e.target.value)}
            className="bg-transparent text-sm font-medium text-forest-950 focus:outline-none cursor-pointer"
          >
            <option value="1 Traveller">1 Traveller</option>
            <option value="2 Travellers">2 Travellers</option>
            <option value="4 Travellers">4 Travellers</option>
          </select>
        </label>

        {/* Budget */}
        <label className="lg:col-span-2 flex flex-col gap-1.5 rounded-2xl bg-white/80 px-3.5 py-2.5 border border-sand-200/80 focus-within:border-forest-700 transition-colors">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
            <IndianRupee className="w-3.5 h-3.5" />
            Budget
          </span>
          <select
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="bg-transparent text-sm font-medium text-forest-950 focus:outline-none cursor-pointer"
          >
            <option value="₹15,000">₹15,000</option>
            <option value="₹25,000">₹25,000</option>
            <option value="₹45,000">₹45,000</option>
          </select>
        </label>

        {/* Submit */}
        <div className="sm:col-span-2 lg:col-span-2">
          <motion.button
            type="submit"
            whileHover={shouldReduceMotion ? undefined : { scale: 1.03, y: -1 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            className="w-full h-[54px] inline-flex items-center justify-center gap-2 rounded-2xl bg-forest-800 hover:bg-forest-700 text-offwhite text-sm font-semibold shadow-md transition-colors cursor-pointer px-4"
          >
            <Search className="w-4 h-4" />
            Plan Trip
          </motion.button>
        </div>
      </form>

      {/* Quick destination pills */}
      <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-forest-800/70 font-medium mr-1">Popular:</span>
        {SAMPLE_DESTINATIONS.map((dest) => (
          <button
            key={dest.id}
            type="button"
            onClick={() => {
              setQuery(dest.name);
              setDays(dest.idealDuration);
              setBudget(dest.sampleBudget);
              onPreviewSearch?.({
                query: dest.name,
                days: dest.idealDuration,
                travellers: `${dest.sampleTravellers} Travellers`,
                budget: dest.sampleBudget,
              });
            }}
            className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
              query.toLowerCase() === dest.name.toLowerCase()
                ? 'bg-forest-800 text-offwhite'
                : 'bg-white/70 text-forest-900 hover:bg-sand-200/80 border border-sand-200'
            }`}
          >
            {dest.name}
          </button>
        ))}
      </div>
    </FloatingPanel>
  );
}
