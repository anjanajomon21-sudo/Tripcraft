import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  IndianRupee,
  Loader2,
  Lock,
  MapPin,
  RefreshCw,
  Save,
  Share2,
  ShieldAlert,
  Sparkles,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { PageTransition, TripCraftLogo } from '../components/animations';
import { RouteMap } from '../components/map/RouteMap';
import { BudgetPanel } from '../components/trip/BudgetPanel';
import { ItineraryEditor } from '../components/trip/ItineraryEditor';
import { ReplanApprovalModal } from '../components/trip/ReplanApprovalModal';
import { TripToolsPanel } from '../components/trip/TripToolsPanel';
import { useAuth } from '../context/AuthContext';
import { tripService } from '../services/tripService';
import { calculateClientTripHealth } from '../utils/tripHealth';

export function TripWorkspacePage({ demoMode = false }) {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, serverHealth } = useAuth();

  const [bundle, setBundle] = useState(location.state?.bundle || null);
  const [loading, setLoading] = useState(!location.state?.bundle);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(location.state?.flash || '');
  const [activeDay, setActiveDay] = useState(1);
  const [activeTab, setActiveTab] = useState('itinerary'); // itinerary | budget | tools
  const [selectedPlaceId, setSelectedPlaceId] = useState(null);
  const [busyAction, setBusyAction] = useState('');
  const [nearbyAttractions, setNearbyAttractions] = useState([]);
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [loadingPacking, setLoadingPacking] = useState(false);
  const [replanProposal, setReplanProposal] = useState(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const isSavedTrip = Boolean(!demoMode && id);

  useEffect(() => {
    let active = true;
    async function load() {
      if (demoMode && location.state?.bundle) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const data = isSavedTrip
          ? await tripService.getTrip(id)
          : await tripService.getMunnarDemo();
        if (active) {
          setBundle(data);
          setActiveDay(data.itineraries?.[0]?.dayNumber || 1);
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not load trip.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, demoMode, isSavedTrip, location.state]);

  const trip = bundle?.trip;
  const itineraries = bundle?.itineraries || [];
  const places = bundle?.places || [];
  const expenses = bundle?.expenses || [];
  const routes = bundle?.routes || [];

  const activeItinerary = useMemo(
    () => itineraries.find((d) => d.dayNumber === activeDay) || itineraries[0],
    [itineraries, activeDay]
  );

  const activeDayPlaces = useMemo(
    () =>
      places
        .filter((p) => p.dayNumber === activeDay)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [places, activeDay]
  );

  const activeRoute = useMemo(
    () => routes.find((r) => r.dayNumber === activeDay) || null,
    [routes, activeDay]
  );

  function updateDemoBundle(updater) {
    setBundle((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      return {
        ...next,
        trip: {
          ...next.trip,
          healthScore: calculateClientTripHealth(next),
        },
      };
    });
  }

  async function handleReorderPlaces(newDayOrder) {
    const orderedIds = newDayOrder.map((p) => p._id);

    // Optimistic immediate UI update
    updateDemoBundle((prev) => ({
      ...prev,
      places: [
        ...prev.places.filter((p) => p.dayNumber !== activeDay),
        ...newDayOrder.map((p, idx) => ({ ...p, order: idx })),
      ],
    }));

    try {
      if (isSavedTrip) {
        const updated = await tripService.reorderDay(id, activeDay, orderedIds);
        setBundle(updated);
      } else {
        const routeRes = await tripService.optimizeRouteStateless(newDayOrder, {
          preserveOrder: true,
        });
        updateDemoBundle((prev) => ({
          ...prev,
          routes: prev.routes.map((r) =>
            r.dayNumber === activeDay ? { ...r, ...routeRes, isOptimized: false } : r
          ),
        }));
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleOptimizeDay() {
    setBusyAction('optimize');
    setError('');
    try {
      if (isSavedTrip) {
        const res = await tripService.optimizeRoutePersisted({
          tripId: id,
          dayNumber: activeDay,
        });
        if (res.bundle) setBundle(res.bundle);
      } else {
        const routeRes = await tripService.optimizeRouteStateless(activeDayPlaces, {
          destinationHint: trip.destination,
        });
        updateDemoBundle((prev) => ({
          ...prev,
          places: [
            ...prev.places.filter((p) => p.dayNumber !== activeDay),
            ...(routeRes.orderedPlaces || activeDayPlaces).map((p, idx) => ({
              ...p,
              order: idx,
            })),
          ],
          routes: prev.routes.map((r) =>
            r.dayNumber === activeDay ? { ...r, ...routeRes, isOptimized: true } : r
          ),
        }));
      }
    } catch (err) {
      setError(err.message || 'Route optimization failed.');
    } finally {
      setBusyAction('');
    }
  }

  async function handleRegenerateAll() {
    setBusyAction('regenerateAll');
    setError('');
    setSuccessMsg('');
    try {
      if (isSavedTrip) {
        const updated = await tripService.regenerateAll(id);
        setBundle(updated);
        setSuccessMsg('Entire itinerary regenerated and saved to MongoDB.');
      } else {
        const preview = await tripService.previewTrip({
          destination: trip.destination,
          startDate: trip.startDate,
          endDate: trip.endDate,
          daysCount: trip.daysCount,
          budget: trip.budget,
          travellers: trip.travellers,
          travelStyle: trip.travelStyle || 'Balanced',
          interests: trip.interests || [],
        });
        setBundle(preview);
        setSuccessMsg('Entire preview itinerary regenerated.');
      }
    } catch (err) {
      setError(err.message || 'Could not regenerate entire itinerary.');
    } finally {
      setBusyAction('');
    }
  }

  async function handleRegenerateDay({ preferIndoor = false, weatherCondition = '' }) {
    setBusyAction('regenerate');
    setError('');
    setSuccessMsg('');
    try {
      if (isSavedTrip) {
        const updated = await tripService.regenerateDay(id, activeDay, {
          preferIndoor,
          weatherCondition,
        });
        setBundle(updated);
        setSuccessMsg(`Day ${activeDay} regenerated while preserving all other days.`);
      } else {
        const existingOtherPlaceNames = places
          .filter((p) => p.dayNumber !== activeDay)
          .map((p) => p.name);
        const res = await tripService.previewRegenerateDay({
          trip,
          dayNumber: activeDay,
          preferIndoor,
          weatherCondition,
          existingOtherPlaceNames,
        });
        updateDemoBundle((prev) => ({
          ...prev,
          itineraries: prev.itineraries.map((it) =>
            it.dayNumber === activeDay ? { ...it, ...res.day } : it
          ),
          places: [
            ...prev.places.filter((p) => p.dayNumber !== activeDay),
            ...(res.places || []),
          ],
          routes: prev.routes.map((r) =>
            r.dayNumber === activeDay ? { ...r, ...res.route } : r
          ),
        }));
        setSuccessMsg(`Day ${activeDay} regenerated while preserving all other days.`);
      }
    } catch (err) {
      setError(err.message || 'Could not regenerate day.');
    } finally {
      setBusyAction('');
    }
  }

  async function handleUpdatePlace(placeId, updates) {
    setError('');
    try {
      if (isSavedTrip) {
        const updated = await tripService.updatePlace(id, placeId, updates);
        setBundle(updated);
        if (updates.name) setSuccessMsg(`Replaced stop with "${updates.name}".`);
      } else {
        const updatedDayPlaces = activeDayPlaces.map((p) =>
          p._id === placeId ? { ...p, ...updates } : p
        );
        updateDemoBundle((prev) => ({
          ...prev,
          places: [
            ...prev.places.filter((p) => p.dayNumber !== activeDay),
            ...updatedDayPlaces,
          ],
        }));
        if (updates.name) {
          const routeRes = await tripService.optimizeRouteStateless(updatedDayPlaces);
          updateDemoBundle((prev) => ({
            ...prev,
            routes: prev.routes.map((r) =>
              r.dayNumber === activeDay ? { ...r, ...routeRes } : r
            ),
          }));
          setSuccessMsg(`Replaced stop with "${updates.name}".`);
        }
      }
    } catch (err) {
      setError(err.message || 'Could not update attraction.');
    }
  }

  async function handleSaveItinerary() {
    setBusyAction('save');
    setError('');
    setSuccessMsg('');
    try {
      if (isSavedTrip) {
        const updated = await tripService.updateTrip(id, {
          title: trip.title,
          budget: trip.budget,
          travellers: trip.travellers,
          packingChecklist: trip.packingChecklist,
        });
        setBundle(updated);
        setSuccessMsg('All itinerary changes saved to MongoDB.');
      } else if (user && serverHealth.database === 'connected') {
        const created = await tripService.generateTrip({
          title: trip.title,
          destination: trip.destination,
          startDate: trip.startDate,
          endDate: trip.endDate,
          daysCount: trip.daysCount,
          budget: trip.budget,
          travellers: trip.travellers,
          travelStyle: trip.travelStyle || 'Balanced',
          interests: trip.interests || [],
        });
        navigate(`/trips/${created.trip._id}`, {
          state: { flash: 'Itinerary saved to your MongoDB account!' },
        });
      } else {
        navigate('/auth');
      }
    } catch (err) {
      setError(err.message || 'Failed to save itinerary.');
    } finally {
      setBusyAction('');
    }
  }

  async function handleAddPlace(placeInput) {
    setError('');
    try {
      if (isSavedTrip) {
        const updated = await tripService.addPlace(id, {
          dayNumber: activeDay,
          ...placeInput,
        });
        setBundle(updated);
      } else {
        const center = activeDayPlaces[0]?.coordinates || trip.coordinates;
        const newPlace = {
          _id: `demo-custom-${Date.now()}`,
          dayNumber: activeDay,
          order: activeDayPlaces.length,
          name: placeInput.name,
          category: placeInput.category || 'Sightseeing',
          description: placeInput.description || 'Added to your itinerary.',
          visitDurationMinutes: placeInput.visitDurationMinutes || 75,
          recommendedTime: '04:30 PM',
          estimatedCost: Number(placeInput.estimatedCost) || 0,
          coordinates: placeInput.coordinates || {
            lat: center.lat + 0.008,
            lng: center.lng + 0.008,
          },
        };
        const updatedDayPlaces = [...activeDayPlaces, newPlace];
        const routeRes = await tripService.optimizeRouteStateless(updatedDayPlaces);
        updateDemoBundle((prev) => ({
          ...prev,
          places: [
            ...prev.places.filter((p) => p.dayNumber !== activeDay),
            ...(routeRes.orderedPlaces || updatedDayPlaces).map((p, idx) => ({
              ...p,
              order: idx,
            })),
          ],
          routes: prev.routes.map((r) =>
            r.dayNumber === activeDay ? { ...r, ...routeRes } : r
          ),
        }));
      }
    } catch (err) {
      setError(err.message || 'Could not add place.');
    }
  }

  async function handleDeletePlace(placeId) {
    try {
      if (isSavedTrip) {
        const updated = await tripService.deletePlace(id, placeId);
        setBundle(updated);
      } else {
        const remainingDayPlaces = activeDayPlaces.filter((p) => p._id !== placeId);
        const routeRes = await tripService.optimizeRouteStateless(remainingDayPlaces);
        updateDemoBundle((prev) => ({
          ...prev,
          places: prev.places.filter((p) => p._id !== placeId),
          routes: prev.routes.map((r) =>
            r.dayNumber === activeDay ? { ...r, ...routeRes } : r
          ),
        }));
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddExpense(expInput) {
    try {
      if (isSavedTrip) {
        const updated = await tripService.addExpense(id, {
          dayNumber: activeDay,
          ...expInput,
        });
        setBundle(updated);
      } else {
        updateDemoBundle((prev) => ({
          ...prev,
          expenses: [
            { _id: `demo-exp-${Date.now()}`, dayNumber: activeDay, ...expInput },
            ...prev.expenses,
          ],
        }));
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteExpense(expenseId) {
    try {
      if (isSavedTrip) {
        const updated = await tripService.deleteExpense(id, expenseId);
        setBundle(updated);
      } else {
        updateDemoBundle((prev) => ({
          ...prev,
          expenses: prev.expenses.filter((e) => e._id !== expenseId),
        }));
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDiscoverNearby() {
    setLoadingNearby(true);
    setError('');
    try {
      // Compute route corridor midpoint across active day's stops
      const valid = activeDayPlaces.filter((p) => p.coordinates?.lat && p.coordinates?.lng);
      const center =
        valid.length > 0
          ? {
              lat: valid.reduce((s, p) => s + p.coordinates.lat, 0) / valid.length,
              lng: valid.reduce((s, p) => s + p.coordinates.lng, 0) / valid.length,
            }
          : trip.coordinates;

      const excludeNames = places.map((p) => p.name);
      const data = isSavedTrip
        ? await tripService.getNearby(id, center.lat, center.lng)
        : await tripService.getPublicNearby(center.lat, center.lng, excludeNames);
      setNearbyAttractions(data.attractions || []);
    } catch (err) {
      setError(err.message || 'Could not query nearby attractions.');
    } finally {
      setLoadingNearby(false);
    }
  }

  async function handleRequestReplan(reason = 'auto') {
    setBusyAction('replanPreview');
    setError('');
    try {
      if (isSavedTrip) {
        const res = await tripService.previewReplan(id, activeDay, reason);
        setReplanProposal(res.proposal);
      } else {
        const existingOtherPlaceNames = places
          .filter((p) => p.dayNumber !== activeDay)
          .map((p) => p.name);
        const res = await tripService.previewStatelessReplan({
          trip,
          dayNumber: activeDay,
          itinerary: activeItinerary,
          dayPlaces: activeDayPlaces,
          dayRoute: activeRoute
            ? {
                totalDistanceKm: activeRoute.totalDistanceKm,
                totalDurationMinutes: activeRoute.totalDurationMinutes,
                provider: activeRoute.provider,
              }
            : null,
          existingOtherPlaceNames,
          reason,
        });
        setReplanProposal(res.proposal);
      }
    } catch (err) {
      setError(err.message || 'Could not analyze conflicts for replanning.');
    } finally {
      setBusyAction('');
    }
  }

  async function handleApproveReplan(proposal) {
    setBusyAction('replanApply');
    setError('');
    try {
      if (isSavedTrip) {
        const updated = await tripService.applyReplan(id, proposal.dayNumber, {
          proposedDay: proposal.proposedDay,
          proposedPlaces: proposal.proposedPlaces,
        });
        setBundle(updated);
      } else {
        updateDemoBundle((prev) => ({
          ...prev,
          itineraries: prev.itineraries.map((it) =>
            it.dayNumber === proposal.dayNumber ? { ...it, ...proposal.proposedDay } : it
          ),
          places: [
            ...prev.places.filter((p) => p.dayNumber !== proposal.dayNumber),
            ...(proposal.proposedPlaces || []),
          ],
          routes: prev.routes.map((r) =>
            r.dayNumber === proposal.dayNumber ? { ...r, ...proposal.proposedRoute } : r
          ),
        }));
      }
      setSuccessMsg(`Approved and updated Day ${proposal.dayNumber} with recalculated route.`);
      setReplanProposal(null);
    } catch (err) {
      setError(err.message || 'Could not apply replan changes.');
    } finally {
      setBusyAction('');
    }
  }

  async function handleRegeneratePacking() {
    setLoadingPacking(true);
    setError('');
    try {
      if (isSavedTrip) {
        const updated = await tripService.regeneratePacking(id);
        setBundle(updated);
      } else {
        const res = await tripService.generateStatelessPacking({
          destination: trip.destination,
          coordinates: trip.coordinates,
          daysCount: trip.daysCount,
          interests: trip.interests || [],
          travelStyle: trip.travelStyle || 'Balanced',
        });
        updateDemoBundle((prev) => ({
          ...prev,
          trip: { ...prev.trip, packingChecklist: res.packingChecklist || [] },
        }));
      }
      setSuccessMsg('Packing checklist synced with destination weather forecast.');
    } catch (err) {
      setError(err.message || 'Could not refresh packing checklist.');
    } finally {
      setLoadingPacking(false);
    }
  }

  async function handleTogglePrivateShare() {
    if (!isSavedTrip) return;
    try {
      const updated = await tripService.updateTrip(id, { isPublic: !trip.isPublic });
      setBundle(updated);
      setSuccessMsg(
        updated.trip.isPublic
          ? 'Trip is now publicly shareable (read-only; expenses & personal info protected).'
          : 'Trip is now private.'
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleTogglePacking(idx) {
    const updatedList = (trip.packingChecklist || []).map((item, i) =>
      i === idx ? { ...item, packed: !item.packed } : item
    );
    updateDemoBundle((prev) => ({
      ...prev,
      trip: { ...prev.trip, packingChecklist: updatedList },
    }));
    if (isSavedTrip) {
      try {
        await tripService.updateTrip(id, { packingChecklist: updatedList });
      } catch (err) {
        setError(err.message);
      }
    }
  }

  async function handleAddPacking(label) {
    const updatedList = [
      ...(trip.packingChecklist || []),
      { label, category: 'Custom', packed: false },
    ];
    updateDemoBundle((prev) => ({
      ...prev,
      trip: { ...prev.trip, packingChecklist: updatedList },
    }));
    if (isSavedTrip) {
      try {
        await tripService.updateTrip(id, { packingChecklist: updatedList });
      } catch (err) {
        setError(err.message);
      }
    }
  }

  async function handleShareTrip() {
    if (!isSavedTrip) return;
    try {
      let currentSlug = trip.shareSlug;
      if (!trip.isPublic || !currentSlug) {
        const updated = await tripService.updateTrip(id, { isPublic: true });
        setBundle(updated);
        currentSlug = updated.trip.shareSlug;
      }
      const shareUrl = `${window.location.origin}/shared/${currentSlug}`;
      await navigator.clipboard?.writeText(shareUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 3000);
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-offwhite p-6 sm:p-10">
        <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
          <div className="h-14 rounded-2xl bg-white border border-sand-200" />
          <div className="h-44 rounded-3xl bg-forest-950/90" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <div className="h-36 rounded-3xl bg-white border border-sand-200" />
              <div className="h-28 rounded-2xl bg-white border border-sand-200" />
              <div className="h-28 rounded-2xl bg-white border border-sand-200" />
            </div>
            <div className="lg:col-span-6 h-[480px] rounded-3xl bg-sand-100 border border-sand-200" />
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
          <h1 className="font-display text-3xl font-semibold">Trip unavailable</h1>
          <p className="text-sm text-forest-800/80">{error || 'Could not load this itinerary.'}</p>
          <Link
            to="/"
            className="inline-block rounded-full bg-forest-800 text-offwhite px-6 py-2.5 text-sm font-semibold"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-offwhite text-forest-950">
        {/* Workspace Header */}
        <header className="sticky top-0 z-30 glass-panel border-b border-sand-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <Link to={user ? '/dashboard' : '/'}>
                <TripCraftLogo variant="dark" size="sm" shared={false} />
              </Link>
              <Link
                to={user ? '/dashboard' : '/'}
                className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-forest-800 hover:text-forest-950"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {user ? 'Dashboard' : 'Landing'}
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => handleRequestReplan('auto')}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-60 px-3.5 py-2 text-xs font-semibold text-amber-950 cursor-pointer"
              >
                {busyAction === 'replanPreview' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">Dynamic Replan</span>
              </button>

              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={handleRegenerateAll}
                className="inline-flex items-center gap-1.5 rounded-full border border-sand-300 bg-white hover:bg-sand-100 disabled:opacity-60 px-3.5 py-2 text-xs font-semibold text-forest-900 cursor-pointer"
              >
                {busyAction === 'regenerateAll' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">Regenerate All</span>
              </button>

              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={handleSaveItinerary}
                className="inline-flex items-center gap-1.5 rounded-full bg-forest-800 hover:bg-forest-700 disabled:opacity-60 text-offwhite px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {busyAction === 'save' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                {isSavedTrip ? 'Save Itinerary' : user ? 'Save to Account' : 'Sign In to Save'}
              </button>

              {isSavedTrip ? (
                <>
                  <button
                    type="button"
                    onClick={handleShareTrip}
                    className="inline-flex items-center gap-1.5 rounded-full border border-forest-800/20 bg-white hover:bg-sand-100 px-3.5 py-2 text-xs font-semibold text-forest-900 cursor-pointer"
                  >
                    {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Share2 className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">{copiedShare ? 'Copied!' : 'Share'}</span>
                  </button>
                  {trip?.isPublic && (
                    <button
                      type="button"
                      onClick={handleTogglePrivateShare}
                      title="Make trip private again"
                      className="inline-flex items-center gap-1 rounded-full border border-sand-300 bg-white hover:bg-sand-100 px-3 py-2 text-xs font-medium text-forest-800 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">Private</span>
                    </button>
                  )}
                </>
              ) : (
                <Link
                  to="/create"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-forest-800/25 bg-white hover:bg-sand-100 text-forest-900 px-3.5 py-2 text-xs font-semibold"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  New Plan
                </Link>
              )}
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          {/* Trip Summary Banner */}
          <div className="rounded-3xl bg-forest-950 text-offwhite p-6 sm:p-8 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-sand-200 text-forest-950 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
                  {trip.isDemo || !isSavedTrip ? 'Interactive Demo / Preview' : 'Saved MongoDB Trip'}
                </span>
                <span className="rounded-full bg-forest-900 border border-forest-700 px-3 py-0.5 text-[11px] text-sand-200">
                  {trip.aiSource === 'gemini'
                    ? 'Generated with Gemini AI'
                    : trip.aiSource === 'demo'
                    ? 'Munnar Sample Demonstration'
                    : 'Curated Fallback Mode'}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight">
                {trip.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-sand-200/85">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-sand-300" />
                  {trip.destination}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sand-300" />
                  {trip.daysCount} Days
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-sand-300" />
                  {trip.travellers} Travellers
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-sand-100">
                  <IndianRupee className="w-4 h-4 text-sand-300" />
                  Budget ₹{Number(trip.budget).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 bg-forest-900/85 border border-forest-700 rounded-2xl p-4 self-start lg:self-center">
              <div className="w-12 h-12 rounded-xl bg-sand-200 text-forest-950 flex items-center justify-center font-display text-2xl font-bold">
                {trip.healthScore?.score ?? 90}
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-sand-300">Trip Health Score</p>
                <p className="text-xs text-sand-100/85">Pacing, Budget &amp; Route Fit</p>
              </div>
            </div>
          </div>

          {successMsg && (
            <div
              role="status"
              className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-medium text-emerald-900 flex items-center justify-between gap-2"
            >
              <span>{successMsg}</span>
              <button
                type="button"
                onClick={() => setSuccessMsg('')}
                className="text-emerald-800 underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-xs font-medium text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Workspace Mode Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-sand-200 p-1.5 shadow-xs">
              {[
                { key: 'itinerary', label: 'Itinerary & Route Map', icon: MapPin },
                { key: 'budget', label: 'Budget Manager', icon: Wallet },
                { key: 'tools', label: 'Health, Nearby & Packing', icon: Wrench },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-forest-800 text-offwhite shadow-xs'
                        : 'text-forest-800 hover:bg-sand-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Day selector pills */}
            {activeTab === 'itinerary' && (
              <div className="flex flex-wrap items-center gap-2">
                {itineraries.map((day) => (
                  <button
                    key={day.dayNumber}
                    type="button"
                    onClick={() => {
                      setActiveDay(day.dayNumber);
                      setSelectedPlaceId(null);
                    }}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      activeDay === day.dayNumber
                        ? 'bg-sand-300 text-forest-950 shadow-xs'
                        : 'bg-white border border-sand-200 text-forest-800 hover:bg-sand-100'
                    }`}
                  >
                    Day {day.dayNumber}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Active Tab Content */}
          {activeTab === 'itinerary' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6">
                <ItineraryEditor
                  itinerary={activeItinerary}
                  places={activeDayPlaces}
                  route={activeRoute}
                  busyAction={busyAction}
                  selectedPlaceId={selectedPlaceId}
                  onSelectPlace={(p) => setSelectedPlaceId(p._id)}
                  onReorderPlaces={handleReorderPlaces}
                  onOptimizeDay={handleOptimizeDay}
                  onRegenerateDay={handleRegenerateDay}
                  onRequestReplan={handleRequestReplan}
                  onAddPlace={handleAddPlace}
                  onUpdatePlace={handleUpdatePlace}
                  onDeletePlace={handleDeletePlace}
                />
              </div>

              <div className="lg:col-span-6 lg:sticky lg:top-22 space-y-4">
                <RouteMap
                  center={trip.coordinates}
                  places={activeDayPlaces}
                  route={activeRoute}
                  selectedPlaceId={selectedPlaceId}
                  isRecalculating={busyAction === 'optimize' || busyAction === 'regenerate'}
                  onSelectPlace={(p) => setSelectedPlaceId(p._id)}
                  onClearSelection={() => setSelectedPlaceId(null)}
                />

                {activeRoute?.segments?.length > 0 && (
                  <div className="rounded-3xl bg-white border border-sand-200 p-4 sm:p-5 space-y-2.5 shadow-xs">
                    <p className="text-xs font-semibold uppercase tracking-wider text-forest-700 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5" />
                      Day {activeDay} Road Legs
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {activeRoute.segments.map((seg, idx) => (
                        <div
                          key={`${seg.fromName}-${seg.toName}-${idx}`}
                          className="rounded-xl bg-offwhite border border-sand-200/70 px-3 py-2 text-xs"
                        >
                          <p className="font-semibold text-forest-950 truncate">
                            {idx + 1}. {seg.fromName} → {seg.toName}
                          </p>
                          <p className="text-forest-800/75">
                            {seg.distanceKm} km · ~{seg.durationMinutes} min
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'budget' && (
            <BudgetPanel
              budget={trip.budget}
              places={places}
              expenses={expenses}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
              onApplyAffordableAlternative={(stop, alt) => {
                if (stop.dayNumber !== activeDay) setActiveDay(stop.dayNumber);
                handleUpdatePlace(stop._id, alt);
              }}
            />
          )}

          {activeTab === 'tools' && (
            <TripToolsPanel
              trip={trip}
              nearbyAttractions={nearbyAttractions}
              loadingNearby={loadingNearby}
              loadingPacking={loadingPacking}
              onDiscoverNearby={handleDiscoverNearby}
              onAddNearbyPlace={(spot) => {
                handleAddPlace({
                  name: spot.name,
                  category: spot.category,
                  estimatedCost: spot.estimatedCost,
                  visitDurationMinutes: spot.visitDurationMinutes,
                  coordinates: spot.coordinates,
                });
                setActiveTab('itinerary');
              }}
              onTogglePackingItem={handleTogglePacking}
              onAddPackingItem={handleAddPacking}
              onRegeneratePacking={handleRegeneratePacking}
            />
          )}
        </main>

        <AnimatePresence>
          {replanProposal && (
            <ReplanApprovalModal
              proposal={replanProposal}
              busy={busyAction === 'replanApply'}
              onApprove={handleApproveReplan}
              onReject={() => setReplanProposal(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}
