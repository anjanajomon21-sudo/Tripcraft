import { Expense } from '../models/Expense.js';
import { Itinerary } from '../models/Itinerary.js';
import { Place } from '../models/Place.js';
import { SavedRoute } from '../models/SavedRoute.js';
import { Trip } from '../models/Trip.js';
import { computeTripHealth } from '../services/healthScoreService.js';
import { optimizeDayRoute } from '../services/routingService.js';

export async function assembleTripBundle(tripId) {
  const [trip, itineraries, places, expenses, routes] = await Promise.all([
    Trip.findById(tripId).lean(),
    Itinerary.find({ tripId }).sort({ dayNumber: 1 }).lean(),
    Place.find({ tripId }).sort({ dayNumber: 1, order: 1 }).lean(),
    Expense.find({ tripId }).sort({ createdAt: -1 }).lean(),
    SavedRoute.find({ tripId }).sort({ dayNumber: 1 }).lean(),
  ]);

  if (!trip) return null;

  return {
    trip,
    itineraries,
    places,
    expenses,
    routes,
  };
}

export async function recalculateAndSaveDayRoute(tripId, dayNumber) {
  const dayPlaces = await Place.find({ tripId, dayNumber }).sort({ order: 1 }).lean();
  const result = await optimizeDayRoute(dayPlaces);

  // Update place order in DB to match optimized sequence
  await Promise.all(
    result.orderedPlaces.map((p, idx) =>
      Place.updateOne({ _id: p._id }, { $set: { order: idx } })
    )
  );

  const savedRoute = await SavedRoute.findOneAndUpdate(
    { tripId, dayNumber },
    {
      tripId,
      dayNumber,
      provider: result.provider,
      isOptimized: true,
      orderedPlaceIds: result.orderedPlaces.map((p) => p._id),
      totalDistanceKm: result.totalDistanceKm,
      totalDurationMinutes: result.totalDurationMinutes,
      originalDistanceKm: result.originalDistanceKm,
      originalDurationMinutes: result.originalDurationMinutes,
      distanceSavedKm: result.distanceSavedKm,
      timeSavedMinutes: result.timeSavedMinutes,
      roadDataUnavailable: result.roadDataUnavailable,
      warning: result.warning || '',
      geometry: result.geometry,
      originalGeometry: result.originalGeometry,
      segments: result.segments,
    },
    { upsert: true, new: true }
  );

  return savedRoute;
}

export async function refreshTripHealthScore(tripId) {
  const bundle = await assembleTripBundle(tripId);
  if (!bundle) return null;
  const healthScore = computeTripHealth(bundle);
  await Trip.updateOne({ _id: tripId }, { $set: { healthScore } });
  return healthScore;
}
