import { regenerateSingleDayWithAI } from './aiService.js';
import { optimizeDayRoute } from './routingService.js';

export function detectDayConflicts({ itinerary, dayPlaces = [], dayRoute = null }) {
  const conflicts = [];
  const affectedPlaceIds = [];
  const weather = itinerary?.weatherAlert;

  // 1. Weather conflict: rain >= 55% affecting outdoor stops
  if ((weather?.precipitationProb || 0) >= 55) {
    const outdoorStops = dayPlaces.filter((p) => !p.isIndoorAlternative);
    if (outdoorStops.length > 0) {
      outdoorStops.forEach((p) => affectedPlaceIds.push(p._id));
      conflicts.push({
        type: 'weather',
        severity: 'high',
        title: `Weather Alert: ${weather.condition} (${weather.precipitationProb}% rain chance)`,
        detail: `${outdoorStops.length} outdoor stop(s) may be disrupted by rain.`,
        affectedNames: outdoorStops.map((p) => p.name),
      });
    }
  }

  // 2. Traffic / high transit duration conflict (> 140 min drive)
  if (dayRoute?.totalDurationMinutes && dayRoute.totalDurationMinutes > 140) {
    const lastStop = dayPlaces[dayPlaces.length - 1];
    if (lastStop?._id && !affectedPlaceIds.includes(lastStop._id)) {
      affectedPlaceIds.push(lastStop._id);
    }
    conflicts.push({
      type: 'traffic',
      severity: 'medium',
      title: `Heavy Road Transit (~${dayRoute.totalDurationMinutes} min driving)`,
      detail: `Day ${itinerary?.dayNumber || 1} has high road transit (${dayRoute.totalDistanceKm} km). Tightening the loop reduces fatigue.`,
      affectedNames: lastStop ? [lastStop.name] : [],
    });
  }

  // 3. Schedule conflict: total visit + transit exceeds 10 hours (600 min)
  const totalVisitMin = dayPlaces.reduce((s, p) => s + (p.visitDurationMinutes || 75), 0);
  const totalScheduleMin = totalVisitMin + (dayRoute?.totalDurationMinutes || 0);
  if (totalScheduleMin > 600) {
    const excessStops = dayPlaces.slice(-2);
    excessStops.forEach((p) => {
      if (p._id && !affectedPlaceIds.includes(p._id)) affectedPlaceIds.push(p._id);
    });
    conflicts.push({
      type: 'schedule',
      severity: 'medium',
      title: `Overpacked Day (${Math.round(totalScheduleMin / 60)}h total activity + transit)`,
      detail: 'Recommended daily ceiling is ~9–10 hours to leave meal and rest buffers.',
      affectedNames: excessStops.map((p) => p.name),
    });
  }

  return {
    hasConflicts: conflicts.length > 0,
    conflicts,
    affectedPlaceIds,
  };
}

export async function generateReplanProposal({
  trip,
  dayNumber,
  itinerary,
  dayPlaces,
  dayRoute,
  existingOtherPlaceNames = [],
  reason = 'auto',
}) {
  const analysis = detectDayConflicts({ itinerary, dayPlaces, dayRoute });
  const hasWeatherIssue =
    reason === 'weather' || analysis.conflicts.some((c) => c.type === 'weather');

  const regen = await regenerateSingleDayWithAI({
    trip,
    dayNumber,
    preferIndoor: hasWeatherIssue,
    weatherCondition: itinerary?.weatherAlert?.condition || 'Inclement Weather',
    existingOtherPlaceNames,
  });

  const taggedStops = (regen.day.stops || []).map((s, idx) => ({
    _id: `replan-${dayNumber}-${idx}-${Date.now()}`,
    dayNumber,
    order: idx,
    ...s,
  }));

  const proposedRoute = await optimizeDayRoute(taggedStops, {
    destinationHint: trip.destination,
  });

  return {
    dayNumber,
    analysis,
    proposedDay: {
      dayNumber,
      theme: regen.day.theme,
      clusterName: regen.day.clusterName || '',
      summary: regen.day.summary || '',
    },
    proposedPlaces: proposedRoute.orderedPlaces.map((p, idx) => ({
      ...p,
      dayNumber,
      order: idx,
    })),
    proposedRoute: {
      dayNumber,
      provider: proposedRoute.provider,
      isOptimized: true,
      totalDistanceKm: proposedRoute.totalDistanceKm,
      totalDurationMinutes: proposedRoute.totalDurationMinutes,
      originalDistanceKm: proposedRoute.originalDistanceKm,
      originalDurationMinutes: proposedRoute.originalDurationMinutes,
      distanceSavedKm: proposedRoute.distanceSavedKm,
      timeSavedMinutes: proposedRoute.timeSavedMinutes,
      roadDataUnavailable: proposedRoute.roadDataUnavailable,
      warning: proposedRoute.warning,
      geometry: proposedRoute.geometry,
      originalGeometry: proposedRoute.originalGeometry,
      segments: proposedRoute.segments,
    },
  };
}
