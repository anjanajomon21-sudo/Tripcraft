import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  CheckSquare,
  Compass,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Square,
} from 'lucide-react';
import { AnimatedCounter } from '../animations';

export function TripToolsPanel({
  trip,
  nearbyAttractions = [],
  loadingNearby = false,
  loadingPacking = false,
  readOnly = false,
  onDiscoverNearby,
  onAddNearbyPlace,
  onTogglePackingItem,
  onAddPackingItem,
  onRegeneratePacking,
}) {
  const [newPackingLabel, setNewPackingLabel] = useState('');
  const shouldReduceMotion = useReducedMotion();

  const health = trip?.healthScore || {
    score: 90,
    breakdown: {
      budgetBalance: 90,
      routeEfficiency: 92,
      travelTime: 90,
      activityDistribution: 90,
      scheduleConflicts: 95,
    },
    notes: [],
  };

  const breakdownMetrics = [
    { label: 'Budget Balance', value: health.breakdown?.budgetBalance ?? 90 },
    { label: 'Route Efficiency', value: health.breakdown?.routeEfficiency ?? 90 },
    { label: 'Travel Time', value: health.breakdown?.travelTime ?? 90 },
    { label: 'Activity Distribution', value: health.breakdown?.activityDistribution ?? 90 },
    { label: 'Schedule Conflicts', value: health.breakdown?.scheduleConflicts ?? 95 },
  ];

  const checklist = trip?.packingChecklist || [];
  const packedCount = checklist.filter((item) => item.packed).length;
  const ringRadius = 28;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const targetOffset = ringCircumference * (1 - Math.min(100, Math.max(0, health.score)) / 100);

  function handlePackingSubmit(e) {
    e.preventDefault();
    if (!newPackingLabel.trim()) return;
    onAddPackingItem?.(newPackingLabel.trim());
    setNewPackingLabel('');
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Trip Health Score with Animated Progress Indicators */}
      <div className="rounded-3xl bg-white border border-sand-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
              Trip Diagnostics
            </p>
            <h3 className="mt-1 font-display text-3xl font-semibold text-forest-950">
              Trip Health Score
            </h3>
          </div>

          {/* Animated Circular SVG Gauge */}
          <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
              <circle
                cx="36"
                cy="36"
                r={ringRadius}
                fill="none"
                stroke="#F3ECE0"
                strokeWidth="6"
              />
              <motion.circle
                cx="36"
                cy="36"
                r={ringRadius}
                fill="none"
                stroke="#1B3B2B"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                initial={
                  shouldReduceMotion
                    ? { strokeDashoffset: targetOffset }
                    : { strokeDashoffset: ringCircumference }
                }
                animate={{ strokeDashoffset: targetOffset }}
                transition={{ duration: shouldReduceMotion ? 0 : 1.0, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-bold leading-none text-forest-950">
                <AnimatedCounter to={health.score} duration={0.9} />
              </span>
              <span className="text-[10px] text-forest-800/70">/100</span>
            </div>
          </div>
        </div>

        {/* 5 Animated Factor Bars */}
        <div className="space-y-3">
          {breakdownMetrics.map((metric, idx) => (
            <div
              key={metric.label}
              className="rounded-2xl bg-offwhite border border-sand-200/80 px-4 py-3"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-forest-900">
                <span>{metric.label}</span>
                <span>{metric.value}%</span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-sand-200 overflow-hidden">
                <motion.div
                  initial={shouldReduceMotion ? { width: `${metric.value}%` } : { width: 0 }}
                  animate={{ width: `${metric.value}%` }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.75,
                    delay: shouldReduceMotion ? 0 : idx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`h-full rounded-full ${
                    metric.value >= 85
                      ? 'bg-forest-800'
                      : metric.value >= 70
                      ? 'bg-amber-500'
                      : 'bg-red-600'
                  }`}
                />
              </div>
            </div>
          ))}
        </div>

        {health.notes?.length > 0 && (
          <ul className="space-y-1.5 text-xs text-forest-900/80 pt-1">
            {health.notes.map((note) => (
              <li key={note} className="flex items-start gap-2">
                <Activity className="w-3.5 h-3.5 text-forest-700 shrink-0 mt-0.5" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 2. Weather & Destination Packing Assistant */}
      <div className="rounded-3xl bg-white border border-sand-200 p-6 shadow-sm space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
                Packing Assistant
              </p>
              <h3 className="mt-1 font-display text-3xl font-semibold text-forest-950">
                Packing Checklist
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-sand-100 px-3 py-1 text-xs font-semibold text-forest-900">
                {packedCount}/{checklist.length} packed
              </span>
              {!readOnly && (
                <button
                  type="button"
                  disabled={loadingPacking}
                  onClick={onRegeneratePacking}
                  title="Generate checklist from live destination weather"
                  className="inline-flex items-center gap-1 rounded-full border border-sand-300 bg-offwhite hover:bg-sand-100 px-3 py-1 text-xs font-semibold text-forest-900 cursor-pointer disabled:opacity-60"
                >
                  {loadingPacking ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3 h-3" />
                  )}
                  Weather-Smart Sync
                </button>
              )}
            </div>
          </div>

          {checklist.length === 0 ? (
            <div className="rounded-2xl bg-offwhite border border-sand-200 p-6 text-center text-xs text-forest-800/75">
              No packing items yet. Click <strong>Weather-Smart Sync</strong> or add items below.
            </div>
          ) : (
            <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {checklist.map((item, idx) => (
                <li key={item._id || `${item.label}-${idx}`}>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => onTogglePackingItem?.(idx)}
                    className="w-full flex items-center gap-3 rounded-xl bg-offwhite hover:bg-sand-100/70 border border-sand-200/70 px-3.5 py-2.5 text-left text-xs sm:text-sm transition-colors cursor-pointer disabled:cursor-default"
                  >
                    {item.packed ? (
                      <CheckSquare className="w-4 h-4 text-forest-700 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-forest-800/45 shrink-0" />
                    )}
                    <span
                      className={item.packed ? 'line-through text-forest-800/50' : 'text-forest-950'}
                    >
                      {item.label}
                    </span>
                    <span className="ml-auto text-[10px] uppercase tracking-wider text-sand-500">
                      {item.category}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {!readOnly && (
          <form onSubmit={handlePackingSubmit} className="flex gap-2 pt-2">
            <input
              type="text"
              aria-label="New packing checklist item"
              value={newPackingLabel}
              onChange={(e) => setNewPackingLabel(e.target.value)}
              placeholder="Add custom packing item..."
              className="flex-1 rounded-xl bg-offwhite border border-sand-200 px-3.5 py-2 text-xs focus:outline-none focus:border-forest-700"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-forest-800 hover:bg-forest-700 text-offwhite px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>
        )}
      </div>

      {/* 3. Nearby Route Discovery (OpenStreetMap Overpass) */}
      {!readOnly && (
        <div className="lg:col-span-2 rounded-3xl bg-white border border-sand-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
                Real-Place Nearby Discovery
              </p>
              <h3 className="mt-1 font-display text-3xl font-semibold text-forest-950">
                Attractions Near Your Active Route
              </h3>
            </div>
            <button
              type="button"
              disabled={loadingNearby}
              onClick={onDiscoverNearby}
              className="inline-flex items-center gap-2 rounded-full bg-forest-800 hover:bg-forest-700 disabled:opacity-60 text-offwhite px-5 py-2.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              {loadingNearby ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Compass className="w-4 h-4" />
              )}
              {nearbyAttractions.length > 0 ? 'Refresh Near Route' : 'Discover Along Route'}
            </button>
          </div>

          {nearbyAttractions.length === 0 ? (
            <p className="text-xs sm:text-sm text-forest-800/75">
              Click <strong>Discover Along Route</strong> to query live OpenStreetMap viewpoints,
              waterfalls, and cultural landmarks near your current day’s corridor (excluding places
              already on your itinerary).
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {nearbyAttractions.map((spot) => (
                <div
                  key={`${spot.name}-${spot.distanceKm}`}
                  className="rounded-2xl bg-offwhite border border-sand-200 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                      <MapPin className="w-3 h-3" />
                      {spot.distanceKm} km from route · {spot.category}
                    </span>
                    <p className="mt-1 font-semibold text-sm text-forest-950">{spot.name}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddNearbyPlace?.(spot)}
                    className="w-full rounded-full border border-forest-800/25 bg-white hover:bg-forest-800 hover:text-offwhite text-forest-900 py-2 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    + Add &amp; Recalculate Route
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
