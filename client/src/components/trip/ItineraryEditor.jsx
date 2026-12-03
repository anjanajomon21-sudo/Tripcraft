import { useState } from 'react';
import { AnimatePresence, motion, Reorder } from 'framer-motion';
import {
  ArrowLeftRight,
  Clock,
  CloudRain,
  GripVertical,
  IndianRupee,
  Loader2,
  MapPin,
  Minus,
  Navigation,
  Plus,
  RefreshCw,
  Route,
  Sun,
  Trash2,
} from 'lucide-react';

export function ItineraryEditor({
  itinerary,
  places,
  route,
  readOnly = false,
  busyAction = '',
  selectedPlaceId,
  onSelectPlace,
  onReorderPlaces,
  onOptimizeDay,
  onRegenerateDay,
  onRequestReplan,
  onAddPlace,
  onUpdatePlace,
  onDeletePlace,
}) {
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Sightseeing');
  const [newCost, setNewCost] = useState('200');
  const [newDuration, setNewDuration] = useState('75');
  const [showAddForm, setShowAddForm] = useState(false);

  const weather = itinerary?.weatherAlert;
  const isRainy = (weather?.precipitationProb || 0) >= 55;

  function handleAddSubmit(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddPlace?.({
      name: newName.trim(),
      category: newCategory,
      estimatedCost: Number(newCost) || 0,
      visitDurationMinutes: Number(newDuration) || 75,
    });
    setNewName('');
    setNewCost('200');
    setNewDuration('75');
    setShowAddForm(false);
  }

  return (
    <div className="space-y-5">
      {/* Day Header & Weather Alert */}
      <div className="rounded-3xl bg-white border border-sand-200 p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
              Day {itinerary?.dayNumber || 1} · {itinerary?.clusterName || 'Curated Loop'}
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-forest-950">
              {itinerary?.theme || 'Day Schedule'}
            </h2>
            {itinerary?.summary && (
              <p className="mt-1 text-xs sm:text-sm text-forest-900/70">{itinerary.summary}</p>
            )}
          </div>

          {!readOnly && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => onOptimizeDay?.()}
                className="inline-flex items-center gap-1.5 rounded-full bg-forest-800 hover:bg-forest-700 disabled:opacity-60 text-offwhite px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
              >
                {busyAction === 'optimize' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Route className="w-3.5 h-3.5" />
                )}
                Optimize Route
              </button>
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => onRegenerateDay?.({ preferIndoor: false })}
                className="inline-flex items-center gap-1.5 rounded-full border border-sand-300 bg-offwhite hover:bg-sand-100 disabled:opacity-60 text-forest-900 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
              >
                {busyAction === 'regenerate' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                Regenerate Day
              </button>
            </div>
          )}
        </div>

        {/* Route summary metrics */}
        {route && (
          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-sand-200/80 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-100 px-3 py-1 font-semibold text-forest-900">
              <Navigation className="w-3.5 h-3.5 text-forest-700" />
              {route.roadDataUnavailable
                ? 'Road distance unavailable'
                : `${route.totalDistanceKm ?? 0} km road loop`}
            </span>
            {!route.roadDataUnavailable && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-3 py-1 font-medium text-forest-900">
                <Clock className="w-3.5 h-3.5 text-forest-700" />
                ~{route.totalDurationMinutes ?? 0} min drive
              </span>
            )}
            {route.distanceSavedKm > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-semibold text-emerald-800">
                Saved {route.distanceSavedKm} km
              </span>
            )}
            <span className="text-[11px] text-forest-800/65 ml-auto">
              {route.provider === 'osrm'
                ? 'OSRM Road Network'
                : route.provider === 'openrouteservice'
                ? 'OpenRouteService'
                : 'Routing Unavailable'}
            </span>
          </div>
        )}

        {/* Dynamic Weather Banner & Replanning */}
        {weather?.condition && (
          <div
            className={`rounded-2xl p-3.5 border flex flex-wrap items-center justify-between gap-3 ${
              isRainy
                ? 'bg-amber-50/90 border-amber-200 text-amber-950'
                : 'bg-offwhite border-sand-200 text-forest-900'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {isRainy ? (
                <CloudRain className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              ) : (
                <Sun className="w-4 h-4 text-sand-500 shrink-0 mt-0.5" />
              )}
              <div className="text-xs space-y-0.5">
                <p className="font-semibold">
                  Forecast: {weather.condition} · {weather.tempMax}°C ({weather.precipitationProb}% rain)
                </p>
                <p className="opacity-80">{weather.recommendation}</p>
              </div>
            </div>

            {!readOnly && (
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() =>
                  onRequestReplan
                    ? onRequestReplan('weather')
                    : onRegenerateDay?.({
                        preferIndoor: true,
                        weatherCondition: weather.condition,
                      })
                }
                className="rounded-full bg-white hover:bg-sand-100 border border-sand-300 px-3.5 py-1.5 text-xs font-semibold text-forest-950 transition-colors cursor-pointer disabled:opacity-60"
              >
                {busyAction === 'replanPreview' ? 'Checking...' : 'Dynamic Replan (Preview)'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Animated Vertical Timeline */}
      {busyAction === 'regenerate' || busyAction === 'regenerateAll' ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-white border border-sand-200 p-4 animate-pulse flex gap-4"
            >
              <div className="w-20 h-24 rounded-xl bg-sand-200 shrink-0" />
              <div className="flex-1 space-y-2.5">
                <div className="h-4 w-1/3 bg-sand-200 rounded-full" />
                <div className="h-5 w-2/3 bg-sand-200 rounded-lg" />
                <div className="h-3 w-full bg-sand-100 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : places.length === 0 ? (
        <div className="rounded-3xl bg-white border border-sand-200 p-8 text-center text-sm text-forest-800/75">
          No attractions scheduled for Day {itinerary?.dayNumber || 1}. Add a destination below or
          click <strong>Regenerate Day</strong>.
        </div>
      ) : readOnly ? (
        <div className="relative pl-6 space-y-4 before:absolute before:left-[11px] before:top-4 before:bottom-4 before:w-[2px] before:bg-sand-300/70">
          {places.map((place, idx) => (
            <TimelineStopCard
              key={place._id || `${place.name}-${idx}`}
              place={place}
              index={idx}
              readOnly
              selected={selectedPlaceId === place._id}
              onSelect={() => onSelectPlace?.(place)}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-[11px] font-medium text-forest-800/70 px-1">
            Animated timeline · Drag stops to reorder, adjust visit duration, or replace any stop.
          </p>
          <div className="relative pl-6 before:absolute before:left-[11px] before:top-5 before:bottom-5 before:w-[2px] before:bg-sand-300/80">
            <Reorder.Group
              axis="y"
              values={places}
              onReorder={(newOrder) => onReorderPlaces?.(newOrder)}
              className="space-y-4"
            >
              {places.map((place, idx) => (
                <Reorder.Item key={place._id} value={place} className="list-none">
                  <TimelineStopCard
                    place={place}
                    index={idx}
                    selected={selectedPlaceId === place._id}
                    onSelect={() => onSelectPlace?.(place)}
                    onUpdatePlace={(updates) => onUpdatePlace?.(place._id, updates)}
                    onDelete={() => onDeletePlace?.(place._id)}
                  />
                </Reorder.Item>
              ))}
            </Reorder.Group>
          </div>
        </div>
      )}

      {/* Add Destination */}
      {!readOnly && (
        <div className="rounded-3xl bg-white border border-sand-200 p-4 sm:p-5">
          {!showAddForm ? (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-dashed border-sand-400 py-3 text-xs font-semibold text-forest-800 hover:bg-sand-50 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Destination to Day {itinerary?.dayNumber || 1}
            </button>
          ) : (
            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  required
                  aria-label="New destination name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Attraction or restaurant name (geocoded)"
                  className="sm:col-span-5 rounded-xl bg-offwhite border border-sand-200 px-3.5 py-2.5 text-xs focus:outline-none focus:border-forest-700"
                />
                <select
                  aria-label="Destination category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="sm:col-span-3 rounded-xl bg-offwhite border border-sand-200 px-3 py-2.5 text-xs focus:outline-none"
                >
                  <option value="Sightseeing">Sightseeing</option>
                  <option value="Nature">Nature</option>
                  <option value="Adventure">Adventure</option>
                  <option value="Food">Food</option>
                  <option value="History">History</option>
                  <option value="Shopping">Shopping</option>
                  <option value="Beaches">Beaches</option>
                  <option value="Culture">Culture</option>
                  <option value="Photography">Photography</option>
                </select>
                <input
                  type="number"
                  min={15}
                  step={15}
                  aria-label="Visit duration in minutes"
                  value={newDuration}
                  onChange={(e) => setNewDuration(e.target.value)}
                  placeholder="Min"
                  title="Visit duration (minutes)"
                  className="sm:col-span-2 rounded-xl bg-offwhite border border-sand-200 px-3 py-2.5 text-xs focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  aria-label="Estimated cost in rupees"
                  value={newCost}
                  onChange={(e) => setNewCost(e.target.value)}
                  placeholder="Est. ₹"
                  className="sm:col-span-2 rounded-xl bg-offwhite border border-sand-200 px-3 py-2.5 text-xs focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-full px-4 py-1.5 text-xs font-medium text-forest-800 hover:bg-sand-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-forest-800 hover:bg-forest-700 text-offwhite px-4 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Add &amp; Recalculate Route
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

function TimelineStopCard({
  place,
  index,
  readOnly,
  selected,
  onSelect,
  onUpdatePlace,
  onDelete,
}) {
  const [replacing, setReplacing] = useState(false);
  const [replacementName, setReplacementName] = useState('');

  const imgSrc = place.imageUrl || '/images/hero-mountains.jpg';
  const coordsLabel =
    place.coordinates?.lat && place.coordinates?.lng
      ? `${Number(place.coordinates.lat).toFixed(4)}, ${Number(place.coordinates.lng).toFixed(4)}`
      : null;

  function handleReplaceSubmit(e) {
    e.preventDefault();
    if (!replacementName.trim()) return;
    onUpdatePlace?.({ name: replacementName.trim() });
    setReplacementName('');
    setReplacing(false);
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
      className="relative"
    >
      {/* Timeline Node Dot */}
      <span
        className={`absolute -left-6 top-5 w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ring-4 ring-offwhite transition-colors ${
          selected ? 'bg-sand-300 text-forest-950' : 'bg-forest-800 text-offwhite'
        }`}
      >
        {index + 1}
      </span>

      <div
        onClick={onSelect}
        className={`rounded-2xl bg-white border p-3.5 sm:p-4 transition-all cursor-pointer space-y-3 ${
          selected
            ? 'border-forest-700 ring-2 ring-forest-700/15 shadow-md'
            : 'border-sand-200/90 hover:border-sand-300 shadow-xs'
        }`}
      >
        <div className="flex items-start gap-3">
          {!readOnly && (
            <div
              className="mt-1 text-forest-800/40 hover:text-forest-900 cursor-grab active:cursor-grabbing shrink-0"
              title="Drag to reorder"
            >
              <GripVertical className="w-4 h-4" />
            </div>
          )}

          {/* Attraction Image */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-forest-900 shrink-0 border border-sand-200">
            <img
              src={imgSrc}
              alt={place.name}
              loading="lazy"
              onError={(e) => {
                e.currentTarget.src = '/images/hero-mountains.jpg';
              }}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-sand-500">
                {place.recommendedTime} · {place.category}
              </span>
              {place.isIndoorAlternative && (
                <span className="rounded-full bg-forest-100 px-2 py-0.5 text-[10px] font-semibold text-forest-800">
                  Indoor-Friendly
                </span>
              )}
            </div>

            <h3 className="font-semibold text-sm sm:text-base text-forest-950">{place.name}</h3>
            {place.description && (
              <p className="text-xs text-forest-900/70 leading-relaxed line-clamp-2">
                {place.description}
              </p>
            )}

            <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-forest-800/80">
              {/* Inline Visit Duration Control */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 rounded-full bg-offwhite border border-sand-200 px-2 py-0.5"
              >
                <Clock className="w-3 h-3 text-forest-700" />
                {!readOnly && (
                  <button
                    type="button"
                    aria-label="Decrease visit duration"
                    onClick={() =>
                      onUpdatePlace?.({
                        visitDurationMinutes: Math.max(15, (place.visitDurationMinutes || 75) - 15),
                      })
                    }
                    className="p-0.5 hover:text-forest-950 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                )}
                <span className="font-medium text-forest-950">{place.visitDurationMinutes} min</span>
                {!readOnly && (
                  <button
                    type="button"
                    aria-label="Increase visit duration"
                    onClick={() =>
                      onUpdatePlace?.({
                        visitDurationMinutes: Math.min(480, (place.visitDurationMinutes || 75) + 15),
                      })
                    }
                    className="p-0.5 hover:text-forest-950 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                )}
              </div>

              <span className="inline-flex items-center gap-0.5 font-medium text-forest-900">
                <IndianRupee className="w-3 h-3" />
                {place.estimatedCost || 0} est.
              </span>

              {coordsLabel && (
                <span className="inline-flex items-center gap-1 text-[11px] text-forest-800/65">
                  <MapPin className="w-3 h-3" />
                  {coordsLabel}
                </span>
              )}
            </div>
          </div>

          {!readOnly && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex flex-col gap-1 shrink-0"
            >
              <button
                type="button"
                onClick={() => setReplacing((prev) => !prev)}
                title="Replace destination"
                aria-label={`Replace ${place.name}`}
                className="p-1.5 rounded-full text-forest-800/60 hover:text-forest-950 hover:bg-sand-100 transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete?.()}
                title="Remove destination"
                aria-label={`Remove ${place.name}`}
                className="p-1.5 rounded-full text-forest-800/45 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Inline Replace Destination Form */}
        <AnimatePresence>
          {replacing && !readOnly && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleReplaceSubmit}
              className="pt-2 border-t border-sand-200/80 flex flex-wrap gap-2 overflow-hidden"
            >
              <input
                type="text"
                required
                value={replacementName}
                onChange={(e) => setReplacementName(e.target.value)}
                placeholder={`Replace "${place.name}" with...`}
                className="flex-1 min-w-[180px] rounded-xl bg-offwhite border border-sand-200 px-3 py-1.5 text-xs focus:outline-none focus:border-forest-700"
              />
              <button
                type="submit"
                className="rounded-full bg-forest-800 hover:bg-forest-700 text-offwhite px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => setReplacing(false)}
                className="rounded-full px-3 py-1.5 text-xs text-forest-800 hover:bg-sand-100 cursor-pointer"
              >
                Cancel
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
