import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Compass,
  IndianRupee,
  Loader2,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import { PageTransition, TripCraftLogo } from '../components/animations';
import { useAuth } from '../context/AuthContext';
import { tripService } from '../services/tripService';

const INTEREST_OPTIONS = [
  'Nature',
  'Adventure',
  'Food',
  'History',
  'Shopping',
  'Beaches',
  'Culture',
  'Photography',
];

const TRAVEL_STYLES = [
  {
    value: 'Budget',
    label: 'Budget',
    hint: 'Free overlooks, local eateries & high-value picks',
  },
  {
    value: 'Balanced',
    label: 'Balanced',
    hint: 'Mix of signature landmarks, local cuisine & comfort',
  },
  {
    value: 'Luxury',
    label: 'Luxury',
    hint: 'Curated private experiences, fine dining & resorts',
  },
];

function addDaysToIso(isoDate, deltaDays) {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setDate(d.getDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function CreateTripPage() {
  const [searchParams] = useSearchParams();
  const { user, serverHealth } = useAuth();
  const navigate = useNavigate();

  const initialDays = Math.min(Math.max(Number(searchParams.get('days')) || 3, 1), 10);
  const initialStart = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  const initialEnd = addDaysToIso(initialStart, initialDays - 1);

  const [destination, setDestination] = useState(
    searchParams.get('destination') || 'Munnar, Kerala'
  );
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);
  const [daysCount, setDaysCount] = useState(initialDays);
  const [budget, setBudget] = useState(Number(searchParams.get('budget')) || 15000);
  const [travellers, setTravellers] = useState(Number(searchParams.get('travellers')) || 2);
  const [travelStyle, setTravelStyle] = useState('Balanced');
  const [interests, setInterests] = useState(['Nature', 'Adventure', 'Food']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const canSaveToDb = Boolean(user && serverHealth.database === 'connected');

  function handleStartDateChange(newStart) {
    setStartDate(newStart);
    setEndDate(addDaysToIso(newStart, daysCount - 1));
  }

  function handleEndDateChange(newEnd) {
    setEndDate(newEnd);
    const s = new Date(startDate);
    const e = new Date(newEnd);
    if (!Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime()) && e >= s) {
      const diffDays = Math.round((e - s) / 86400000) + 1;
      setDaysCount(Math.min(Math.max(diffDays, 1), 14));
    }
  }

  function handleDaysCountChange(newDays) {
    const clamped = Math.min(Math.max(Number(newDays) || 1, 1), 14);
    setDaysCount(clamped);
    setEndDate(addDaysToIso(startDate, clamped - 1));
  }

  function toggleInterest(label) {
    setInterests((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (new Date(endDate) < new Date(startDate)) {
      setError('End date cannot be earlier than start date.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        destination,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        daysCount: Number(daysCount),
        budget: Number(budget),
        travellers: Number(travellers),
        travelStyle,
        interests,
      };

      if (canSaveToDb) {
        const data = await tripService.generateTrip(payload);
        navigate(`/trips/${data.trip._id}`, {
          state: { flash: 'Smart AI itinerary generated and saved to MongoDB!' },
        });
      } else {
        const previewData = await tripService.previewTrip(payload);
        navigate('/demo/preview', { state: { bundle: previewData } });
      }
    } catch (err) {
      setError(err.message || 'Could not generate trip itinerary.');
      setLoading(false);
    }
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-offwhite text-forest-950">
        <header className="sticky top-0 z-30 glass-panel border-b border-sand-200/80">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <Link to={user ? '/dashboard' : '/'}>
              <TripCraftLogo variant="dark" size="sm" shared={false} />
            </Link>
            <Link
              to={user ? '/dashboard' : '/'}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-800 hover:text-forest-950"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Link>
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-forest-100 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-forest-800">
              <Sparkles className="w-3.5 h-3.5" />
              Smart AI Trip Generator
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight">
              Design Your Journey
            </h1>
            <p className="text-sm sm:text-base text-forest-900/75">
              Enter your destination, dates, budget, travellers, travel style, and interests.
              TripCraft grounds every stop in real place data and builds an optimized daily timeline.
            </p>
          </div>

          {!canSaveToDb && (
            <div className="rounded-2xl bg-sand-100 border border-sand-300 p-4 text-xs text-forest-900 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-sand-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Interactive Preview Mode</p>
                <p className="mt-0.5 text-forest-800/80">
                  Generating a grounded itinerary with real coordinates, weather, and OSRM routing.
                  Sign in with MongoDB configured to save directly to your account.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-2xl bg-red-50 border border-red-200 p-4 text-xs font-medium text-red-800 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="rounded-3xl bg-white border border-sand-200/90 p-6 sm:p-8 shadow-sm space-y-6"
          >
            {/* Destination */}
            <label className="block space-y-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest-800">
                <MapPin className="w-3.5 h-3.5" />
                Destination
              </span>
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Munnar, Kerala or Goa, India"
                className="w-full rounded-2xl bg-offwhite border border-sand-200 px-4 py-3 text-sm font-medium focus:outline-none focus:border-forest-700"
              />
            </label>

            {/* Quick presets */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-forest-800/70">Presets:</span>
              <button
                type="button"
                onClick={() => {
                  setDestination('Munnar, Kerala');
                  handleDaysCountChange(3);
                  setBudget(15000);
                  setTravellers(2);
                  setTravelStyle('Balanced');
                  setInterests(['Nature', 'Adventure', 'Food']);
                }}
                className="rounded-full bg-sand-100 hover:bg-sand-200 border border-sand-300 px-3 py-1 font-semibold text-forest-900 cursor-pointer"
              >
                Munnar 3-Day Demo (₹15,000)
              </button>
              <button
                type="button"
                onClick={() => {
                  setDestination('Goa, India');
                  handleDaysCountChange(4);
                  setBudget(22000);
                  setTravellers(2);
                  setTravelStyle('Balanced');
                  setInterests(['Beaches', 'Food', 'Culture', 'Photography']);
                }}
                className="rounded-full bg-offwhite hover:bg-sand-100 border border-sand-200 px-3 py-1 font-medium text-forest-800 cursor-pointer"
              >
                Goa 4-Day
              </button>
              <button
                type="button"
                onClick={() => {
                  setDestination('Jaipur, Rajasthan');
                  handleDaysCountChange(3);
                  setBudget(18000);
                  setTravellers(2);
                  setTravelStyle('Luxury');
                  setInterests(['History', 'Culture', 'Shopping', 'Photography']);
                }}
                className="rounded-full bg-offwhite hover:bg-sand-100 border border-sand-200 px-3 py-1 font-medium text-forest-800 cursor-pointer"
              >
                Jaipur Heritage
              </button>
            </div>

            {/* Dates, Days, Travellers, Budget */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="block space-y-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest-800">
                  <Calendar className="w-3.5 h-3.5" />
                  Start Date
                </span>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="w-full rounded-2xl bg-offwhite border border-sand-200 px-3.5 py-3 text-sm focus:outline-none focus:border-forest-700"
                />
              </label>

              <label className="block space-y-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest-800">
                  <Calendar className="w-3.5 h-3.5" />
                  End Date
                </span>
                <input
                  type="date"
                  required
                  min={startDate}
                  value={endDate}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                  className="w-full rounded-2xl bg-offwhite border border-sand-200 px-3.5 py-3 text-sm focus:outline-none focus:border-forest-700"
                />
              </label>

              <label className="block space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
                  Days (1–14)
                </span>
                <input
                  type="number"
                  min={1}
                  max={14}
                  required
                  value={daysCount}
                  onChange={(e) => handleDaysCountChange(e.target.value)}
                  className="w-full rounded-2xl bg-offwhite border border-sand-200 px-3.5 py-3 text-sm focus:outline-none focus:border-forest-700"
                />
              </label>

              <label className="block space-y-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest-800">
                  <Users className="w-3.5 h-3.5" />
                  Travellers
                </span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={travellers}
                  onChange={(e) => setTravellers(Number(e.target.value))}
                  className="w-full rounded-2xl bg-offwhite border border-sand-200 px-3.5 py-3 text-sm focus:outline-none focus:border-forest-700"
                />
              </label>

              <label className="block space-y-2 sm:col-span-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest-800">
                  <IndianRupee className="w-3.5 h-3.5" />
                  Total Budget (₹)
                </span>
                <input
                  type="number"
                  min={500}
                  step={500}
                  required
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value))}
                  className="w-full rounded-2xl bg-offwhite border border-sand-200 px-3.5 py-3 text-sm focus:outline-none focus:border-forest-700"
                />
              </label>
            </div>

            {/* Travel Style */}
            <div className="space-y-2.5">
              <span className="block text-xs font-semibold uppercase tracking-wider text-forest-800">
                Travel Style
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {TRAVEL_STYLES.map((style) => {
                  const active = travelStyle === style.value;
                  return (
                    <button
                      key={style.value}
                      type="button"
                      onClick={() => setTravelStyle(style.value)}
                      className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-forest-800 border-forest-800 text-offwhite shadow-sm'
                          : 'bg-offwhite border-sand-200 text-forest-950 hover:bg-sand-100'
                      }`}
                    >
                      <p className="text-sm font-semibold">{style.label}</p>
                      <p
                        className={`mt-1 text-[11px] leading-snug ${
                          active ? 'text-sand-200' : 'text-forest-800/70'
                        }`}
                      >
                        {style.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interests */}
            <div className="space-y-2.5">
              <span className="block text-xs font-semibold uppercase tracking-wider text-forest-800">
                Interests
              </span>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((tag) => {
                  const active = interests.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleInterest(tag)}
                      className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-forest-800 text-offwhite shadow-sm'
                          : 'bg-offwhite text-forest-900 border border-sand-200 hover:bg-sand-100'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={loading ? undefined : { scale: 1.01 }}
              whileTap={loading ? undefined : { scale: 0.99 }}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-forest-800 hover:bg-forest-700 disabled:opacity-70 text-offwhite py-4 text-sm font-semibold shadow-md transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Grounding Real Places &amp; Optimizing Road Routes...
                </>
              ) : (
                <>
                  <Compass className="w-4 h-4" />
                  Generate Smart Itinerary
                </>
              )}
            </motion.button>
          </form>
        </main>
      </div>
    </PageTransition>
  );
}
