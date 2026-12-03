import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { useReducedMotion } from 'framer-motion';
import { AlertTriangle, Clock, Loader2, Maximize2, Navigation, Route } from 'lucide-react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';

function MapFocusController({ places, geometry, selectedPlaceId, fitTrigger }) {
  const map = useMap();
  const shouldReduceMotion = useReducedMotion();

  // Smoothly move map focus to selected destination
  useEffect(() => {
    if (!selectedPlaceId) return;
    const target = places.find((p) => p._id === selectedPlaceId);
    if (!target?.coordinates?.lat || !target?.coordinates?.lng) return;

    map.flyTo(
      [target.coordinates.lat, target.coordinates.lng],
      Math.max(map.getZoom(), 13),
      { animate: !shouldReduceMotion, duration: shouldReduceMotion ? 0 : 0.85 }
    );
  }, [map, selectedPlaceId, places, shouldReduceMotion]);

  // Fit bounds when day changes or user clicks "Fit Route"
  useEffect(() => {
    if (selectedPlaceId) return;
    const points =
      Array.isArray(geometry) && geometry.length > 1
        ? geometry
        : places
            .filter((p) => p.coordinates?.lat && p.coordinates?.lng)
            .map((p) => [p.coordinates.lat, p.coordinates.lng]);

    if (points.length === 0) return;

    if (points.length === 1) {
      map.setView(points[0], 13, { animate: !shouldReduceMotion });
      return;
    }

    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, {
      padding: [48, 48],
      maxZoom: 14,
      animate: !shouldReduceMotion,
    });
  }, [map, places, geometry, selectedPlaceId, fitTrigger, shouldReduceMotion]);

  return null;
}

function createNumberedIcon(index, isSelected) {
  const size = isSelected ? 36 : 30;
  return L.divIcon({
    className: 'tripcraft-marker-wrapper',
    html: `<div class="tripcraft-marker-enter" style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
      ${
        isSelected
          ? `<span class="tripcraft-marker-ring" style="position:absolute;inset:-4px;border-radius:9999px;background:rgba(212,185,150,0.55);"></span>`
          : ''
      }
      <div style="
        position:relative;
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${isSelected ? '#D4B996' : '#1B3B2B'};
        color:${isSelected ? '#0F2419' : '#FAF8F4'};
        border:2.5px solid #FAF8F4;
        box-shadow:0 6px 14px rgba(15,36,25,0.35);
        display:flex;
        align-items:center;
        justify-content:center;
        font-weight:700;
        font-size:12px;
        font-family:'Plus Jakarta Sans',sans-serif;
      ">${index + 1}</div>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function RouteMap({
  center = { lat: 10.0889, lng: 77.0595 },
  places = [],
  route = null,
  selectedPlaceId = null,
  isRecalculating = false,
  onSelectPlace,
  onClearSelection,
  className = 'h-[450px] lg:h-[560px]',
}) {
  const shouldReduceMotion = useReducedMotion();
  const [viewMode, setViewMode] = useState('optimized'); // optimized | original | compare
  const [animatedCount, setAnimatedCount] = useState(0);
  const [visibleMarkers, setVisibleMarkers] = useState(0);
  const [fitTrigger, setFitTrigger] = useState(0);

  const optimizedLine = useMemo(() => {
    if (Array.isArray(route?.geometry) && route.geometry.length > 1) {
      return route.geometry;
    }
    return [];
  }, [route]);

  const originalLine = useMemo(() => {
    if (Array.isArray(route?.originalGeometry) && route.originalGeometry.length > 1) {
      return route.originalGeometry;
    }
    return [];
  }, [route]);

  // Progressive road polyline drawing animation
  useEffect(() => {
    const activeLine = viewMode === 'original' ? originalLine : optimizedLine;
    if (activeLine.length <= 1) {
      setAnimatedCount(0);
      return;
    }
    if (shouldReduceMotion) {
      setAnimatedCount(activeLine.length);
      return;
    }

    let frameId;
    const totalPoints = activeLine.length;
    const startTime = performance.now();
    const durationMs = Math.min(1100, Math.max(450, totalPoints * 4));

    function step(now) {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextCount = Math.max(2, Math.round(eased * totalPoints));
      setAnimatedCount(nextCount);
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    }

    setAnimatedCount(2);
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [optimizedLine, originalLine, viewMode, shouldReduceMotion]);

  // Sequential marker reveal animation
  useEffect(() => {
    if (places.length === 0) {
      setVisibleMarkers(0);
      return;
    }
    if (shouldReduceMotion) {
      setVisibleMarkers(places.length);
      return;
    }

    setVisibleMarkers(0);
    const timers = places.map((_, idx) =>
      window.setTimeout(() => {
        setVisibleMarkers((prev) => Math.max(prev, idx + 1));
      }, 95 * (idx + 1))
    );

    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [places, shouldReduceMotion]);

  const drawnOptimizedLine = useMemo(() => {
    if (viewMode === 'original') return [];
    if (viewMode === 'compare') return optimizedLine;
    return optimizedLine.slice(0, animatedCount);
  }, [optimizedLine, animatedCount, viewMode]);

  const drawnOriginalLine = useMemo(() => {
    if (viewMode === 'optimized') return [];
    if (viewMode === 'compare') return originalLine;
    return originalLine.slice(0, animatedCount);
  }, [originalLine, animatedCount, viewMode]);

  const hasOriginalComparison =
    route?.originalDistanceKm !== null &&
    route?.originalDistanceKm !== undefined &&
    originalLine.length > 1;

  return (
    <div className="space-y-3">
      {/* Route Comparison & Mode Bar */}
      <div className="rounded-2xl bg-white border border-sand-200 p-3 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
        <div className="inline-flex items-center gap-1 rounded-full bg-offwhite border border-sand-200 p-1">
          {[
            { id: 'optimized', label: 'Optimized' },
            { id: 'original', label: 'Original' },
            { id: 'compare', label: 'Compare Both' },
          ].map((tab) => {
            const disabled = tab.id !== 'optimized' && !hasOriginalComparison;
            return (
              <button
                key={tab.id}
                type="button"
                disabled={disabled}
                onClick={() => setViewMode(tab.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  viewMode === tab.id
                    ? 'bg-forest-800 text-offwhite'
                    : 'text-forest-800 hover:bg-sand-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {route?.roadDataUnavailable ? (
            <span className="inline-flex items-center gap-1 text-amber-800 font-medium">
              <AlertTriangle className="w-3.5 h-3.5" />
              Road data unavailable
            </span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1 font-semibold text-forest-950">
                <Navigation className="w-3.5 h-3.5 text-forest-700" />
                {viewMode === 'original'
                  ? `${route?.originalDistanceKm ?? 0} km`
                  : `${route?.totalDistanceKm ?? 0} km`}
              </span>
              <span className="inline-flex items-center gap-1 text-forest-800/80">
                <Clock className="w-3.5 h-3.5" />
                {viewMode === 'original'
                  ? `${route?.originalDurationMinutes ?? 0} min`
                  : `${route?.totalDurationMinutes ?? 0} min`}
              </span>
              {route?.distanceSavedKm > 0 && (
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-semibold text-emerald-800">
                  -{route.distanceSavedKm} km saved
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Compare breakdown banner */}
      {viewMode === 'compare' && hasOriginalComparison && (
        <div className="rounded-2xl bg-forest-950 text-offwhite px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-1 rounded-full bg-[#E07A5F]" />
              Original: {route.originalDistanceKm} km · {route.originalDurationMinutes} min
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-1 rounded-full bg-sand-300" />
              Optimized: {route.totalDistanceKm} km · {route.totalDurationMinutes} min
            </span>
          </div>
          {route.distanceSavedKm > 0 && (
            <span className="font-semibold text-sand-200">
              Saved {route.distanceSavedKm} km ({route.timeSavedMinutes || 0} min)
            </span>
          )}
        </div>
      )}

      {route?.warning && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{route.warning}</span>
        </div>
      )}

      {/* Map Canvas */}
      <div
        className={`relative w-full overflow-hidden rounded-3xl border border-sand-200 shadow-sm ${className}`}
      >
        {/* Recalculating overlay */}
        {isRecalculating && (
          <div className="absolute inset-0 z-20 bg-forest-950/25 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
            <div className="rounded-full bg-offwhite/95 border border-sand-200 px-4 py-2 shadow-lg inline-flex items-center gap-2 text-xs font-semibold text-forest-950">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-forest-800" />
              Recalculating road route...
            </div>
          </div>
        )}

        {/* Fit Route button */}
        <button
          type="button"
          onClick={() => {
            onClearSelection?.();
            setFitTrigger((n) => n + 1);
          }}
          title="Fit all stops on map"
          className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-offwhite/95 hover:bg-white border border-sand-200 px-3 py-1.5 text-xs font-semibold text-forest-950 shadow-md cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          Fit Route
        </button>

        <MapContainer
          center={[center.lat, center.lng]}
          zoom={12}
          scrollWheelZoom
          className="h-full w-full z-10"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapFocusController
            places={places}
            geometry={optimizedLine.length > 1 ? optimizedLine : originalLine}
            selectedPlaceId={selectedPlaceId}
            fitTrigger={fitTrigger}
          />

          {/* Original Route Line (dashed terracotta) */}
          {drawnOriginalLine.length > 1 && (
            <Polyline
              positions={drawnOriginalLine}
              pathOptions={{
                color: '#E07A5F',
                weight: 3.5,
                opacity: 0.85,
                dashArray: '8 7',
              }}
            />
          )}

          {/* Optimized Route Outer Warm Sand Casing */}
          {drawnOptimizedLine.length > 1 && (
            <Polyline
              positions={drawnOptimizedLine}
              pathOptions={{
                color: '#D4B996',
                weight: 7,
                opacity: 0.72,
              }}
            />
          )}

          {/* Optimized Route Inner Forest Line */}
          {drawnOptimizedLine.length > 1 && (
            <Polyline
              positions={drawnOptimizedLine}
              pathOptions={{
                color: '#1B3B2B',
                weight: 3.5,
                opacity: 0.96,
                dashArray: route?.isOptimized === false ? '8 6' : undefined,
              }}
            />
          )}

          {places.slice(0, visibleMarkers).map((place, idx) => {
            if (!place.coordinates?.lat || !place.coordinates?.lng) return null;
            const isSelected = selectedPlaceId === place._id;
            return (
              <Marker
                key={place._id || `${place.name}-${idx}`}
                position={[place.coordinates.lat, place.coordinates.lng]}
                icon={createNumberedIcon(idx, isSelected)}
                eventHandlers={{
                  click: () => onSelectPlace?.(place),
                }}
              >
                <Popup>
                  <div className="space-y-1 min-w-[175px]">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                      <Route className="w-3 h-3" />
                      Stop {idx + 1} · {place.estimatedArrivalTime || place.recommendedTime}
                    </p>
                    <p className="font-semibold text-sm text-stone-900">{place.name}</p>
                    {place.description && (
                      <p className="text-[11px] text-stone-600 line-clamp-2">{place.description}</p>
                    )}
                    <p className="text-xs text-stone-700 font-medium pt-0.5">
                      {place.visitDurationMinutes} min · ₹{place.estimatedCost || 0} est.
                    </p>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
