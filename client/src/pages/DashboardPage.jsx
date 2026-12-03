import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  Calendar,
  Compass,
  IndianRupee,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { PageTransition, TripCraftLogo } from '../components/animations';
import { useAuth } from '../context/AuthContext';
import { tripService } from '../services/tripService';

export function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(location.state?.flash || '');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBudget, setEditBudget] = useState('');

  async function loadTrips() {
    setLoading(true);
    setError('');
    try {
      const data = await tripService.listTrips();
      setTrips(data.trips || []);
    } catch (err) {
      setError(err.message || 'Could not load trips.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTrips();
  }, []);

  async function handleSeedDemo() {
    setSeeding(true);
    setError('');
    try {
      const data = await tripService.seedMunnarDemo();
      navigate(`/trips/${data.trip._id}`);
    } catch (err) {
      setError(err.message || 'Failed to create Munnar demo trip.');
      setSeeding(false);
    }
  }

  async function handleDeleteTrip(id) {
    setError('');
    setSuccessMsg('');
    try {
      await tripService.deleteTrip(id);
      setTrips((prev) => prev.filter((t) => t._id !== id));
      setSuccessMsg('Trip deleted successfully.');
    } catch (err) {
      setError(err.message || 'Failed to delete trip.');
    }
  }

  async function handleSaveEdit(tripId) {
    setError('');
    setSuccessMsg('');
    try {
      const updated = await tripService.updateTrip(tripId, {
        title: editTitle.trim(),
        budget: Number(editBudget) || 500,
      });
      setTrips((prev) => prev.map((t) => (t._id === tripId ? updated.trip : t)));
      setEditingId(null);
      setSuccessMsg('Trip details updated in MongoDB.');
    } catch (err) {
      setError(err.message || 'Failed to update trip.');
    }
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-offwhite text-forest-950">
        {/* Top bar */}
        <header className="sticky top-0 z-30 glass-panel border-b border-sand-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <Link to="/">
              <TripCraftLogo variant="dark" size="sm" shared={false} />
            </Link>

            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-xs font-medium text-forest-800">
                Signed in as <strong>{user?.name}</strong>
              </span>
              <Link
                to="/create"
                className="inline-flex items-center gap-1.5 rounded-full bg-forest-800 hover:bg-forest-700 text-offwhite px-4 py-2 text-xs sm:text-sm font-semibold transition-colors"
              >
                <Plus className="w-4 h-4" />
                New Trip
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-sand-300 px-3.5 py-2 text-xs font-medium text-forest-900 hover:bg-sand-100 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest-700">
                Your Travel Workspace
              </p>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold tracking-tight">
                Saved Journeys
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSeedDemo}
                disabled={seeding}
                className="inline-flex items-center gap-2 rounded-full border border-forest-800/25 bg-white hover:bg-sand-100 text-forest-900 px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4 text-sand-500" />
                {seeding ? 'Loading Munnar Demo...' : 'Add Munnar 3-Day Demo'}
              </button>
              <Link
                to="/create"
                className="inline-flex items-center gap-2 rounded-full bg-forest-800 hover:bg-forest-700 text-offwhite px-5 py-2.5 text-xs sm:text-sm font-semibold shadow-sm transition-colors"
              >
                <Compass className="w-4 h-4" />
                Plan Custom Trip
              </Link>
            </div>
          </div>

          {successMsg && (
            <div
              role="status"
              className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-900"
            >
              {successMsg}
            </div>
          )}

          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-800">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-60 rounded-3xl bg-white border border-sand-200 p-6 animate-pulse space-y-4"
                >
                  <div className="h-5 w-1/3 bg-sand-200 rounded-full" />
                  <div className="h-8 w-2/3 bg-sand-200 rounded-xl" />
                  <div className="h-4 w-full bg-sand-100 rounded-full" />
                </div>
              ))}
            </div>
          ) : trips.length === 0 ? (
            <div className="rounded-3xl bg-white border border-sand-200 p-10 sm:p-14 text-center space-y-4 shadow-sm">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-forest-100 text-forest-800 flex items-center justify-center">
                <Compass className="w-7 h-7" />
              </div>
              <h2 className="font-display text-3xl font-semibold">No saved trips yet</h2>
              <p className="text-sm text-forest-900/70 max-w-md mx-auto leading-relaxed">
                Generate a custom AI itinerary or load the 3-day Munnar, Kerala demonstration
                trip (₹15,000 · 2 Travellers) directly into your account.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <Link
                  to="/create"
                  className="rounded-full bg-forest-800 hover:bg-forest-700 text-offwhite px-6 py-3 text-sm font-semibold transition-colors"
                >
                  Create Your First Trip
                </Link>
                <button
                  type="button"
                  onClick={handleSeedDemo}
                  disabled={seeding}
                  className="rounded-full border border-sand-300 bg-offwhite hover:bg-sand-100 text-forest-900 px-6 py-3 text-sm font-semibold transition-colors cursor-pointer"
                >
                  {seeding ? 'Loading...' : 'Load Munnar Demo'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {trips.map((trip) => (
                <motion.article
                  key={trip._id}
                  whileHover={{ y: -4 }}
                  className="rounded-3xl bg-white border border-sand-200/90 p-6 shadow-sm hover:shadow-xl transition-shadow flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-100 px-3 py-1 text-xs font-semibold text-forest-800">
                        <MapPin className="w-3.5 h-3.5" />
                        {trip.destination}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-sand-100 px-2.5 py-1 text-xs font-semibold text-forest-900">
                        <Activity className="w-3.5 h-3.5 text-forest-700" />
                        {trip.healthScore?.score ?? 88}/100
                      </span>
                    </div>

                    {editingId === trip._id ? (
                      <div className="space-y-2.5 pt-1">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          aria-label="Edit trip title"
                          className="w-full rounded-xl bg-offwhite border border-sand-300 px-3 py-2 text-sm font-semibold focus:outline-none focus:border-forest-700"
                        />
                        <input
                          type="number"
                          min={500}
                          value={editBudget}
                          onChange={(e) => setEditBudget(e.target.value)}
                          aria-label="Edit trip budget"
                          className="w-full rounded-xl bg-offwhite border border-sand-300 px-3 py-2 text-xs focus:outline-none focus:border-forest-700"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(trip._id)}
                            className="rounded-full bg-forest-800 text-offwhite px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-full border border-sand-300 px-3.5 py-1.5 text-xs text-forest-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h2 className="font-display text-2xl font-semibold text-forest-950">
                          {trip.title}
                        </h2>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-forest-800/80">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {trip.daysCount} Days
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" />
                            {trip.travellers} Travellers
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-forest-900">
                            <IndianRupee className="w-3.5 h-3.5" />
                            {Number(trip.budget).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="pt-4 border-t border-sand-200/80 flex items-center justify-between gap-2">
                    <Link
                      to={`/trips/${trip._id}`}
                      className="flex-1 text-center rounded-full bg-forest-800 hover:bg-forest-700 text-offwhite py-2.5 text-xs font-semibold transition-colors"
                    >
                      Open Planner &amp; Map
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(trip._id);
                        setEditTitle(trip.title);
                        setEditBudget(String(trip.budget));
                      }}
                      aria-label={`Edit ${trip.title}`}
                      className="p-2.5 rounded-full border border-sand-200 text-forest-800/70 hover:text-forest-950 hover:bg-sand-100 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTrip(trip._id)}
                      aria-label={`Delete ${trip.title}`}
                      className="p-2.5 rounded-full border border-sand-200 text-forest-800/70 hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </main>
      </div>
    </PageTransition>
  );
}
