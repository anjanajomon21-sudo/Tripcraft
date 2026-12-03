import crypto from 'node:crypto';
import { AppError } from '../middleware/errorHandler.js';
import { Expense } from '../models/Expense.js';
import { Itinerary } from '../models/Itinerary.js';
import { Place } from '../models/Place.js';
import { SavedRoute } from '../models/SavedRoute.js';
import { Trip } from '../models/Trip.js';
import { generateItineraryWithAI, regenerateSingleDayWithAI } from '../services/aiService.js';
import { fetchGroundedPlaces, geocodeLocation } from '../services/geocodingService.js';
import { buildMunnarDemoTrip } from '../services/munnarDemoData.js';
import { generateWeatherPackingChecklist } from '../services/packingService.js';
import { generateReplanProposal } from '../services/replanService.js';
import { optimizeDayRoute } from '../services/routingService.js';
import { fetchDestinationWeather } from '../services/weatherService.js';
import {
  assembleTripBundle,
  recalculateAndSaveDayRoute,
  refreshTripHealthScore,
} from '../utils/tripHelpers.js';

async function assertTripOwner(tripId, userId) {
  const trip = await Trip.findById(tripId);
  if (!trip) throw new AppError('Trip not found.', 404);
  if (trip.userId.toString() !== userId.toString()) {
    throw new AppError('You do not have permission to access this trip.', 403);
  }
  return trip;
}

export async function listTrips(req, res, next) {
  try {
    const trips = await Trip.find({ userId: req.user._id }).sort({ updatedAt: -1 }).lean();
    res.json({ success: true, trips });
  } catch (error) {
    next(error);
  }
}

export async function generateTrip(req, res, next) {
  try {
    const {
      destination,
      startDate,
      endDate,
      daysCount = 3,
      budget = 15000,
      travellers = 2,
      interests = ['Nature', 'Food'],
      travelStyle = 'Balanced',
      title,
    } = req.body;

    if (!destination || !destination.trim()) {
      throw new AppError('Destination is required.', 400);
    }

    const parsedDays = Math.min(Math.max(Number(daysCount) || 3, 1), 10);
    const start = startDate ? new Date(startDate) : new Date();
    const end = endDate
      ? new Date(endDate)
      : new Date(start.getTime() + (parsedDays - 1) * 86400000);

    const geo = await geocodeLocation(destination);
    const destCoords = geo
      ? { lat: geo.lat, lng: geo.lng }
      : { lat: 10.0889, lng: 77.0595 };

    const [aiPlan, weatherForecast] = await Promise.all([
      generateItineraryWithAI({
        destination: destination.trim(),
        destCoords,
        daysCount: parsedDays,
        budget: Number(budget) || 15000,
        travellers: Number(travellers) || 2,
        interests: Array.isArray(interests) ? interests : [],
        travelStyle,
      }),
      fetchDestinationWeather(destCoords.lat, destCoords.lng, parsedDays),
    ]);

    const weatherChecklist = generateWeatherPackingChecklist({
      destination: destination.trim(),
      weatherForecast,
      interests: Array.isArray(interests) ? interests : [],
      travelStyle,
    });

    const trip = await Trip.create({
      userId: req.user._id,
      title: title?.trim() || `${destination.trim()} ${parsedDays}-Day Journey`,
      destination: destination.trim(),
      country: geo?.country || '',
      coordinates: destCoords,
      startDate: start,
      endDate: end,
      daysCount: parsedDays,
      budget: Number(budget) || 15000,
      travellers: Number(travellers) || 2,
      interests: Array.isArray(interests) ? interests : [],
      travelStyle,
      aiSource: aiPlan.aiSource,
      packingChecklist:
        aiPlan.packingChecklist?.length > 0 ? aiPlan.packingChecklist : weatherChecklist,
    });

    for (const day of aiPlan.days) {
      const dayWeather = weatherForecast.find((w) => w.dayNumber === day.dayNumber);
      const dayDate = new Date(start.getTime() + (day.dayNumber - 1) * 86400000);

      await Itinerary.create({
        tripId: trip._id,
        dayNumber: day.dayNumber,
        date: dayDate,
        theme: day.theme,
        clusterName: day.clusterName || '',
        summary: day.summary || '',
        weatherAlert: dayWeather
          ? {
              condition: dayWeather.condition,
              tempMax: dayWeather.tempMax,
              precipitationProb: dayWeather.precipitationProb,
              recommendation: dayWeather.recommendation,
            }
          : undefined,
      });

      await Place.insertMany(
        (day.stops || []).map((stop, idx) => ({
          tripId: trip._id,
          dayNumber: day.dayNumber,
          order: idx,
          name: stop.name,
          category: stop.category || 'Sightseeing',
          description: stop.description || '',
          imageUrl: stop.imageUrl || '',
          visitDurationMinutes: stop.visitDurationMinutes || 90,
          recommendedTime: stop.recommendedTime || '10:00 AM',
          estimatedCost: stop.estimatedCost || 0,
          nearbyCluster: stop.nearbyCluster || '',
          isIndoorAlternative: Boolean(stop.isIndoorAlternative),
          coordinates: stop.coordinates,
        }))
      );

      await recalculateAndSaveDayRoute(trip._id, day.dayNumber);
    }

    await refreshTripHealthScore(trip._id);
    const bundle = await assembleTripBundle(trip._id);

    res.status(201).json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function seedMunnarDemo(req, res, next) {
  try {
    const demo = buildMunnarDemoTrip();
    const weatherForecast = await fetchDestinationWeather(
      demo.coordinates.lat,
      demo.coordinates.lng,
      demo.daysCount
    );

    const trip = await Trip.create({
      userId: req.user._id,
      title: demo.title,
      destination: demo.destination,
      country: demo.country,
      coordinates: demo.coordinates,
      startDate: demo.startDate,
      endDate: demo.endDate,
      daysCount: demo.daysCount,
      budget: demo.budget,
      travellers: demo.travellers,
      interests: demo.interests,
      aiSource: 'demo',
      isDemo: true,
      packingChecklist: demo.packingChecklist,
    });

    for (const day of demo.days) {
      const dayWeather = weatherForecast.find((w) => w.dayNumber === day.dayNumber);
      const dayDate = new Date(demo.startDate.getTime() + (day.dayNumber - 1) * 86400000);

      await Itinerary.create({
        tripId: trip._id,
        dayNumber: day.dayNumber,
        date: dayDate,
        theme: day.theme,
        clusterName: day.clusterName,
        summary: day.summary,
        weatherAlert: dayWeather
          ? {
              condition: dayWeather.condition,
              tempMax: dayWeather.tempMax,
              precipitationProb: dayWeather.precipitationProb,
              recommendation: dayWeather.recommendation,
            }
          : undefined,
      });

      await Place.insertMany(
        day.stops.map((stop, idx) => ({
          tripId: trip._id,
          dayNumber: day.dayNumber,
          order: idx,
          ...stop,
        }))
      );

      await recalculateAndSaveDayRoute(trip._id, day.dayNumber);
    }

    await Expense.insertMany(
      demo.expenses.map((exp) => ({
        tripId: trip._id,
        ...exp,
      }))
    );

    await refreshTripHealthScore(trip._id);
    const bundle = await assembleTripBundle(trip._id);
    res.status(201).json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function getTripById(req, res, next) {
  try {
    await assertTripOwner(req.params.id, req.user._id);
    const bundle = await assembleTripBundle(req.params.id);
    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function updateTrip(req, res, next) {
  try {
    const trip = await assertTripOwner(req.params.id, req.user._id);
    const { title, budget, travellers, packingChecklist, isPublic, travelStyle } = req.body;

    if (typeof title === 'string' && title.trim()) trip.title = title.trim();
    if (budget !== undefined) trip.budget = Math.max(500, Number(budget) || trip.budget);
    if (travellers !== undefined) trip.travellers = Math.max(1, Number(travellers) || trip.travellers);
    if (travelStyle) trip.travelStyle = travelStyle;
    if (Array.isArray(packingChecklist)) trip.packingChecklist = packingChecklist;

    if (typeof isPublic === 'boolean') {
      trip.isPublic = isPublic;
      if (isPublic && !trip.shareSlug) {
        trip.shareSlug = crypto.randomBytes(5).toString('hex');
      }
    }

    await trip.save();
    await refreshTripHealthScore(trip._id);
    const bundle = await assembleTripBundle(trip._id);

    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function deleteTrip(req, res, next) {
  try {
    await assertTripOwner(req.params.id, req.user._id);
    await Promise.all([
      Trip.deleteOne({ _id: req.params.id }),
      Itinerary.deleteMany({ tripId: req.params.id }),
      Place.deleteMany({ tripId: req.params.id }),
      Expense.deleteMany({ tripId: req.params.id }),
      SavedRoute.deleteMany({ tripId: req.params.id }),
    ]);
    res.json({ success: true, message: 'Trip deleted successfully.' });
  } catch (error) {
    next(error);
  }
}

export async function regenerateEntireItinerary(req, res, next) {
  try {
    const trip = await assertTripOwner(req.params.id, req.user._id);
    const [aiPlan, weatherForecast] = await Promise.all([
      generateItineraryWithAI({
        destination: trip.destination,
        destCoords: trip.coordinates,
        daysCount: trip.daysCount,
        budget: trip.budget,
        travellers: trip.travellers,
        interests: trip.interests || [],
        travelStyle: trip.travelStyle || 'Balanced',
      }),
      fetchDestinationWeather(trip.coordinates.lat, trip.coordinates.lng, trip.daysCount),
    ]);

    await Promise.all([
      Itinerary.deleteMany({ tripId: trip._id }),
      Place.deleteMany({ tripId: trip._id }),
      SavedRoute.deleteMany({ tripId: trip._id }),
    ]);

    trip.aiSource = aiPlan.aiSource;
    await trip.save();

    for (const day of aiPlan.days) {
      const dayWeather = weatherForecast.find((w) => w.dayNumber === day.dayNumber);
      const dayDate = new Date(
        new Date(trip.startDate).getTime() + (day.dayNumber - 1) * 86400000
      );

      await Itinerary.create({
        tripId: trip._id,
        dayNumber: day.dayNumber,
        date: dayDate,
        theme: day.theme,
        clusterName: day.clusterName || '',
        summary: day.summary || '',
        weatherAlert: dayWeather
          ? {
              condition: dayWeather.condition,
              tempMax: dayWeather.tempMax,
              precipitationProb: dayWeather.precipitationProb,
              recommendation: dayWeather.recommendation,
            }
          : undefined,
      });

      await Place.insertMany(
        (day.stops || []).map((stop, idx) => ({
          tripId: trip._id,
          dayNumber: day.dayNumber,
          order: idx,
          ...stop,
        }))
      );

      await recalculateAndSaveDayRoute(trip._id, day.dayNumber);
    }

    await refreshTripHealthScore(trip._id);
    const bundle = await assembleTripBundle(trip._id);
    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function regenerateDay(req, res, next) {
  try {
    const trip = await assertTripOwner(req.params.id, req.user._id);
    const dayNumber = Number(req.params.dayNumber);
    const { preferIndoor = false, weatherCondition = '' } = req.body || {};

    const otherPlaces = await Place.find({
      tripId: trip._id,
      dayNumber: { $ne: dayNumber },
    })
      .select('name')
      .lean();

    const result = await regenerateSingleDayWithAI({
      trip,
      dayNumber,
      preferIndoor: Boolean(preferIndoor),
      weatherCondition,
      existingOtherPlaceNames: otherPlaces.map((p) => p.name),
    });

    await Itinerary.findOneAndUpdate(
      { tripId: trip._id, dayNumber },
      {
        theme: result.day.theme,
        clusterName: result.day.clusterName || '',
        summary: result.day.summary || '',
      },
      { upsert: true }
    );

    await Place.deleteMany({ tripId: trip._id, dayNumber });
    await Place.insertMany(
      (result.day.stops || []).map((stop, idx) => ({
        tripId: trip._id,
        dayNumber,
        order: idx,
        ...stop,
      }))
    );

    await recalculateAndSaveDayRoute(trip._id, dayNumber);
    await refreshTripHealthScore(trip._id);

    const bundle = await assembleTripBundle(trip._id);
    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function optimizeDay(req, res, next) {
  try {
    await assertTripOwner(req.params.id, req.user._id);
    const dayNumber = Number(req.params.dayNumber);

    await recalculateAndSaveDayRoute(req.params.id, dayNumber);
    await refreshTripHealthScore(req.params.id);

    const bundle = await assembleTripBundle(req.params.id);
    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function reorderDayPlaces(req, res, next) {
  try {
    await assertTripOwner(req.params.id, req.user._id);
    const dayNumber = Number(req.params.dayNumber);
    const { orderedPlaceIds } = req.body;

    if (!Array.isArray(orderedPlaceIds) || orderedPlaceIds.length === 0) {
      throw new AppError('orderedPlaceIds array is required.', 400);
    }

    await Promise.all(
      orderedPlaceIds.map((placeId, idx) =>
        Place.updateOne(
          { _id: placeId, tripId: req.params.id, dayNumber },
          { $set: { order: idx } }
        )
      )
    );

    const places = await Place.find({ tripId: req.params.id, dayNumber })
      .sort({ order: 1 })
      .lean();

    // Compute road route along the user's exact dragged order
    const routeStats = await optimizeDayRoute(places, { preserveOrder: true });
    await SavedRoute.findOneAndUpdate(
      { tripId: req.params.id, dayNumber },
      {
        tripId: req.params.id,
        dayNumber,
        provider: routeStats.provider,
        isOptimized: false,
        orderedPlaceIds: places.map((p) => p._id),
        totalDistanceKm: routeStats.totalDistanceKm,
        totalDurationMinutes: routeStats.totalDurationMinutes,
        originalDistanceKm: routeStats.originalDistanceKm,
        originalDurationMinutes: routeStats.originalDurationMinutes,
        distanceSavedKm: routeStats.distanceSavedKm,
        timeSavedMinutes: routeStats.timeSavedMinutes,
        roadDataUnavailable: routeStats.roadDataUnavailable,
        warning: routeStats.warning || '',
        geometry: routeStats.geometry,
        originalGeometry: routeStats.originalGeometry,
        segments: routeStats.segments,
      },
      { upsert: true }
    );

    await refreshTripHealthScore(req.params.id);
    const bundle = await assembleTripBundle(req.params.id);
    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function addPlaceToDay(req, res, next) {
  try {
    await assertTripOwner(req.params.id, req.user._id);
    const {
      dayNumber = 1,
      name,
      category = 'Sightseeing',
      description = '',
      visitDurationMinutes = 75,
      recommendedTime = '02:00 PM',
      estimatedCost = 0,
      coordinates,
    } = req.body;

    if (!name || !name.trim()) throw new AppError('Place name is required.', 400);

    const trip = await Trip.findById(req.params.id).lean();
    let finalCoords = coordinates;
    if (!finalCoords?.lat || !finalCoords?.lng) {
      const geo = await geocodeLocation(`${name}, ${trip.destination}`, trip.coordinates);
      finalCoords = geo ? { lat: geo.lat, lng: geo.lng } : trip.coordinates;
    }

    const existingCount = await Place.countDocuments({
      tripId: req.params.id,
      dayNumber: Number(dayNumber),
    });

    await Place.create({
      tripId: req.params.id,
      dayNumber: Number(dayNumber),
      order: existingCount,
      name: name.trim(),
      category,
      description,
      visitDurationMinutes: Number(visitDurationMinutes) || 75,
      recommendedTime,
      estimatedCost: Number(estimatedCost) || 0,
      coordinates: finalCoords,
    });

    await recalculateAndSaveDayRoute(req.params.id, Number(dayNumber));
    await refreshTripHealthScore(req.params.id);

    const bundle = await assembleTripBundle(req.params.id);
    res.status(201).json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function updatePlace(req, res, next) {
  try {
    const trip = await assertTripOwner(req.params.id, req.user._id);
    const place = await Place.findOne({
      _id: req.params.placeId,
      tripId: req.params.id,
    });
    if (!place) throw new AppError('Place not found.', 404);

    const {
      name,
      category,
      description,
      visitDurationMinutes,
      recommendedTime,
      estimatedCost,
      imageUrl,
      coordinates,
    } = req.body || {};

    const nameChanged = typeof name === 'string' && name.trim() && name.trim() !== place.name;
    if (nameChanged) {
      place.name = name.trim();
      if (coordinates?.lat && coordinates?.lng) {
        place.coordinates = coordinates;
      } else {
        const geo = await geocodeLocation(`${place.name}, ${trip.destination}`, trip.coordinates);
        if (geo) place.coordinates = { lat: geo.lat, lng: geo.lng };
      }
    }

    if (category) place.category = category;
    if (typeof description === 'string') place.description = description;
    if (typeof imageUrl === 'string') place.imageUrl = imageUrl;
    if (recommendedTime) place.recommendedTime = recommendedTime;
    if (visitDurationMinutes !== undefined) {
      place.visitDurationMinutes = Math.min(Math.max(Number(visitDurationMinutes) || 60, 15), 480);
    }
    if (estimatedCost !== undefined) {
      place.estimatedCost = Math.max(0, Number(estimatedCost) || 0);
    }

    await place.save();
    if (nameChanged) {
      await recalculateAndSaveDayRoute(req.params.id, place.dayNumber);
    }
    await refreshTripHealthScore(req.params.id);

    const bundle = await assembleTripBundle(req.params.id);
    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function deletePlace(req, res, next) {
  try {
    await assertTripOwner(req.params.id, req.user._id);
    const place = await Place.findOneAndDelete({
      _id: req.params.placeId,
      tripId: req.params.id,
    });
    if (!place) throw new AppError('Place not found.', 404);

    await recalculateAndSaveDayRoute(req.params.id, place.dayNumber);
    await refreshTripHealthScore(req.params.id);

    const bundle = await assembleTripBundle(req.params.id);
    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function addExpense(req, res, next) {
  try {
    await assertTripOwner(req.params.id, req.user._id);
    const { dayNumber = 1, title, category = 'Activities', amount, notes = '' } = req.body;

    if (!title || amount === undefined) {
      throw new AppError('Expense title and amount are required.', 400);
    }

    await Expense.create({
      tripId: req.params.id,
      dayNumber: Number(dayNumber) || 1,
      title: title.trim(),
      category,
      amount: Math.max(0, Number(amount) || 0),
      notes,
    });

    await refreshTripHealthScore(req.params.id);
    const bundle = await assembleTripBundle(req.params.id);
    res.status(201).json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function deleteExpense(req, res, next) {
  try {
    await assertTripOwner(req.params.id, req.user._id);
    const exp = await Expense.findOneAndDelete({
      _id: req.params.expenseId,
      tripId: req.params.id,
    });
    if (!exp) throw new AppError('Expense not found.', 404);

    await refreshTripHealthScore(req.params.id);
    const bundle = await assembleTripBundle(req.params.id);
    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function getTripNearbyAttractions(req, res, next) {
  try {
    const trip = await assertTripOwner(req.params.id, req.user._id);
    const lat = Number(req.query.lat) || trip.coordinates.lat;
    const lng = Number(req.query.lng) || trip.coordinates.lng;
    const [attractions, existingPlaces] = await Promise.all([
      fetchGroundedPlaces(lat, lng),
      Place.find({ tripId: trip._id }).select('name').lean(),
    ]);
    const existingSet = new Set(existingPlaces.map((p) => p.name.toLowerCase().trim()));
    const filtered = attractions.filter((a) => !existingSet.has(a.name.toLowerCase().trim()));
    res.json({ success: true, attractions: filtered });
  } catch (error) {
    next(error);
  }
}

export async function previewDynamicReplan(req, res, next) {
  try {
    const trip = await assertTripOwner(req.params.id, req.user._id);
    const dayNumber = Number(req.params.dayNumber);
    const { reason = 'auto' } = req.body || {};

    const [itinerary, dayPlaces, otherPlaces, dayRoute] = await Promise.all([
      Itinerary.findOne({ tripId: trip._id, dayNumber }).lean(),
      Place.find({ tripId: trip._id, dayNumber }).sort({ order: 1 }).lean(),
      Place.find({ tripId: trip._id, dayNumber: { $ne: dayNumber } }).select('name').lean(),
      SavedRoute.findOne({ tripId: trip._id, dayNumber }).lean(),
    ]);

    const proposal = await generateReplanProposal({
      trip,
      dayNumber,
      itinerary,
      dayPlaces,
      dayRoute,
      existingOtherPlaceNames: otherPlaces.map((p) => p.name),
      reason,
    });

    res.json({ success: true, proposal });
  } catch (error) {
    next(error);
  }
}

export async function applyDynamicReplan(req, res, next) {
  try {
    const trip = await assertTripOwner(req.params.id, req.user._id);
    const dayNumber = Number(req.params.dayNumber);
    const { proposedDay, proposedPlaces } = req.body || {};

    if (!proposedDay || !Array.isArray(proposedPlaces)) {
      throw new AppError('proposedDay and proposedPlaces are required.', 400);
    }

    await Itinerary.findOneAndUpdate(
      { tripId: trip._id, dayNumber },
      {
        theme: proposedDay.theme || `Day ${dayNumber}`,
        clusterName: proposedDay.clusterName || '',
        summary: proposedDay.summary || '',
      },
      { upsert: true }
    );

    await Place.deleteMany({ tripId: trip._id, dayNumber });
    await Place.insertMany(
      proposedPlaces.map((stop, idx) => ({
        tripId: trip._id,
        dayNumber,
        order: idx,
        name: stop.name,
        category: stop.category || 'Culture',
        description: stop.description || '',
        imageUrl: stop.imageUrl || '',
        visitDurationMinutes: stop.visitDurationMinutes || 75,
        recommendedTime: stop.recommendedTime || '09:30 AM',
        estimatedCost: stop.estimatedCost || 0,
        nearbyCluster: stop.nearbyCluster || '',
        isIndoorAlternative: Boolean(stop.isIndoorAlternative),
        coordinates: stop.coordinates,
      }))
    );

    await recalculateAndSaveDayRoute(trip._id, dayNumber);
    await refreshTripHealthScore(trip._id);

    const bundle = await assembleTripBundle(trip._id);
    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function regeneratePackingList(req, res, next) {
  try {
    const trip = await assertTripOwner(req.params.id, req.user._id);
    const forecast = await fetchDestinationWeather(
      trip.coordinates.lat,
      trip.coordinates.lng,
      trip.daysCount
    );
    const generated = generateWeatherPackingChecklist({
      destination: trip.destination,
      weatherForecast: forecast,
      interests: trip.interests || [],
      travelStyle: trip.travelStyle || 'Balanced',
    });

    trip.packingChecklist = generated;
    await trip.save();

    const bundle = await assembleTripBundle(trip._id);
    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function getTripWeather(req, res, next) {
  try {
    const trip = await assertTripOwner(req.params.id, req.user._id);
    const forecast = await fetchDestinationWeather(
      trip.coordinates.lat,
      trip.coordinates.lng,
      trip.daysCount
    );
    res.json({ success: true, forecast });
  } catch (error) {
    next(error);
  }
}
