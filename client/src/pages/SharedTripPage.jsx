import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, Calendar, IndianRupee, MapPin, Users } from 'lucide-react';
import { PageTransition, TripCraftLogo } from '../components/animations';
import { RouteMap } from '../components/map/RouteMap';
import { ItineraryEditor } from '../components/trip/ItineraryEditor';
import { tripService } from '../services/tripService';

export function SharedTripPage() {
  const { shareSlug } = useParams();
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeDay, setActiveDay] = useState(1);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await tripService.getSharedTrip(shareSlug);
        if (active) {
          setBundle(data);
          setActiveDay(data.itineraries?.[0]?.dayNumber || 1);
        }
      } catch (err) {
        if (active) setError(err.message || 'Shared trip not found.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [shareSlug]);

  const trip = bundle?.trip;
  const itineraries = bundle?.itineraries || [];
  const places = bundle?.places || [];
  const routes = bundle?.routes || [];

  const activeItinerary = useMemo(
    () => itineraries.find((d) => d.dayNumber === activeDay) || itineraries[0],
    [itineraries, activeDay]
  );
  const activeDayPlaces = useMemo(
    () => places.filter((p) => p.dayNumber === activeDay).sort((a, b) => a.order - b.order),
    [places, activeDay]
  );
  const activeRoute = useMemo(
    () => routes.find((r) => r.dayNumber === activeDay) || null,
    [routes, activeDay]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-offwhite p-6 sm:p-10">
        <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
          <div className="h-14 rounded-2xl bg-white border border-sand-200" />
          <div className="h-40 rounded-3xl bg-forest-950/90" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-3">
              <div className="h-32 rounded-2xl bg-white border border-sand-200" />
              <div className="h-32 rounded-2xl bg-white border border-sand-200" />
            </div>
            <div className="lg:col-span-6 h-[420px] rounded-3xl bg-sand-100 border border-sand-200" />
          </div>
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-screen bg-offwhite flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-red-700 mx-auto" />
          <h1 className="font-display text-3xl font-semibold">Itinerary Not Found</h1>
          <p className="text-sm text-forest-800/75">{error}</p>
          <Link
            to="/"
            className="inline-block rounded-full bg-forest-800 text-offwhite px-6 py-2.5 text-sm font-semibold"
          >
            Explore TripCraft
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-offwhite text-forest-950">
        <header className="glass-panel border-b border-sand-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <Link to="/">
              <TripCraftLogo variant="dark" size="sm" shared={false} />
            </Link>
            <Link
              to="/create"
              className="rounded-full bg-forest-800 text-offwhite px-4 py-2 text-xs font-semibold"
            >
              Plan Your Own Trip
            </Link>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="rounded-3xl bg-forest-950 text-offwhite p-6 sm:p-8 space-y-3">
            <span className="rounded-full bg-sand-200 text-forest-950 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              Shared Read-Only Itinerary
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold">{trip.title}</h1>
            <div className="flex flex-wrap gap-4 text-xs sm:text-sm text-sand-200">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {trip.destination}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {trip.daysCount} Days
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                {trip.travellers} Travellers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <IndianRupee className="w-4 h-4" />
                ₹{Number(trip.budget).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {itineraries.map((day) => (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => setActiveDay(day.dayNumber)}
                className={`rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
                  activeDay === day.dayNumber
                    ? 'bg-forest-800 text-offwhite'
                    : 'bg-white border border-sand-200 text-forest-900'
                }`}
              >
                Day {day.dayNumber}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6">
              <ItineraryEditor
                itinerary={activeItinerary}
                places={activeDayPlaces}
                route={activeRoute}
                readOnly
              />
            </div>
            <div className="lg:col-span-6">
              <RouteMap
                center={trip.coordinates}
                places={activeDayPlaces}
                route={activeRoute}
              />
            </div>
          </div>
        </main>
      </div>
    </PageTransition>
  );
}
