import mongoose from 'mongoose';
import { AppError } from '../middleware/errorHandler.js';
import { Trip } from '../models/Trip.js';
import { generateItineraryWithAI, regenerateSingleDayWithAI } from '../services/aiService.js';
import { fetchGroundedPlaces, geocodeLocation } from '../services/geocodingService.js';
import { computeTripHealth } from '../services/healthScoreService.js';
import { buildMunnarDemoTrip } from '../services/munnarDemoData.js';
import { generateWeatherPackingChecklist } from '../services/packingService.js';
import { generateReplanProposal } from '../services/replanService.js';
import { optimizeDayRoute } from '../services/routingService.js';
import { fetchDestinationWeather } from '../services/weatherService.js';
import { assembleTripBundle } from '../utils/tripHelpers.js';

function formatStatelessBundle(rawTrip, weatherForecast, routesByDay) {
  const tripId = 'demo-munnar';
  const itineraries = rawTrip.days.map((d) => {
    const dayWeather = weatherForecast.find((w) => w.dayNumber === d.dayNumber);
    return {
      _id: `demo-itin-${d.dayNumber}`,
      tripId,
      dayNumber: d.dayNumber,
      theme: d.theme,
      clusterName: d.clusterName,
      summary: d.summary,
      weatherAlert: dayWeather
        ? {
            condition: dayWeather.condition,
            tempMax: dayWeather.tempMax,
            precipitationProb: dayWeather.precipitationProb,
            recommendation: dayWeather.recommendation,
          }
        : undefined,
    };
  });

  const places = [];
  rawTrip.days.forEach((d) => {
    const routeForDay = routesByDay[d.dayNumber];
    const ordered = routeForDay ? routeForDay.orderedPlaces : d.stops;
    ordered.forEach((s, idx) => {
      places.push({
        _id: s._id || `demo-place-${d.dayNumber}-${idx}`,
        tripId,
        dayNumber: d.dayNumber,
        order: idx,
        ...s,
      });
    });
  });

  const routes = rawTrip.days.map((d) => {
    const r = routesByDay[d.dayNumber];
    return {
      _id: `demo-route-${d.dayNumber}`,
      tripId,
      dayNumber: d.dayNumber,
      provider: r?.provider || 'unavailable',
      isOptimized: true,
      totalDistanceKm: r?.totalDistanceKm ?? null,
      totalDurationMinutes: r?.totalDurationMinutes ?? null,
      originalDistanceKm: r?.originalDistanceKm ?? null,
      originalDurationMinutes: r?.originalDurationMinutes ?? null,
      distanceSavedKm: r?.distanceSavedKm || 0,
      timeSavedMinutes: r?.timeSavedMinutes || 0,
      roadDataUnavailable: Boolean(r?.roadDataUnavailable),
      warning: r?.warning || '',
      geometry: r?.geometry || [],
      originalGeometry: r?.originalGeometry || [],
      segments: r?.segments || [],
    };
  });

  const expenses = (rawTrip.expenses || []).map((e, idx) => ({
    _id: `demo-exp-${idx}`,
    tripId,
    ...e,
  }));

  const trip = {
    _id: tripId,
    title: rawTrip.title,
    destination: rawTrip.destination,
    country: rawTrip.country || '',
    coordinates: rawTrip.coordinates,
    startDate: rawTrip.startDate,
    endDate: rawTrip.endDate,
    daysCount: rawTrip.daysCount,
    budget: rawTrip.budget,
    travellers: rawTrip.travellers,
    interests: rawTrip.interests,
    travelStyle: rawTrip.travelStyle || 'Balanced',
    aiSource: rawTrip.aiSource || 'demo',
    isDemo: Boolean(rawTrip.isDemo),
    packingChecklist: rawTrip.packingChecklist || [],
  };

  trip.healthScore = computeTripHealth({ trip, itineraries, places, expenses, routes });

  return { trip, itineraries, places, expenses, routes };
}

export async function getMunnarDemo(_req, res, next) {
  try {
    const demo = buildMunnarDemoTrip();
    const weatherForecast = await fetchDestinationWeather(
      demo.coordinates.lat,
      demo.coordinates.lng,
      demo.daysCount
    );

    const routesByDay = {};
    for (const day of demo.days) {
      const taggedStops = day.stops.map((s, idx) => ({
        _id: `demo-place-${day.dayNumber}-${idx}`,
        ...s,
      }));
      routesByDay[day.dayNumber] = await optimizeDayRoute(taggedStops);
    }

    const bundle = formatStatelessBundle(demo, weatherForecast, routesByDay);
    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function previewGeneratedTrip(req, res, next) {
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

    const routesByDay = {};
    for (const day of aiPlan.days) {
      const taggedStops = (day.stops || []).map((s, idx) => ({
        _id: `preview-place-${day.dayNumber}-${idx}`,
        ...s,
      }));
      routesByDay[day.dayNumber] = await optimizeDayRoute(taggedStops);
    }

    const rawTrip = {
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
      isDemo: true,
      packingChecklist: aiPlan.packingChecklist || [],
      days: aiPlan.days,
      expenses: [],
    };

    const bundle = formatStatelessBundle(rawTrip, weatherForecast, routesByDay);
    res.json({ success: true, ...bundle });
  } catch (error) {
    next(error);
  }
}

export async function previewRegenerateDay(req, res, next) {
  try {
    const {
      trip,
      dayNumber,
      preferIndoor = false,
      weatherCondition = '',
      existingOtherPlaceNames = [],
    } = req.body;
    if (!trip || !dayNumber) {
      throw new AppError('Trip context and dayNumber are required.', 400);
    }

    const result = await regenerateSingleDayWithAI({
      trip,
      dayNumber: Number(dayNumber),
      preferIndoor: Boolean(preferIndoor),
      weatherCondition,
      existingOtherPlaceNames,
    });

    const taggedStops = (result.day.stops || []).map((s, idx) => ({
      _id: `preview-place-${dayNumber}-${idx}-${Date.now()}`,
      ...s,
    }));
    const route = await optimizeDayRoute(taggedStops);

    res.json({
      success: true,
      day: {
        dayNumber: Number(dayNumber),
        theme: result.day.theme,
        clusterName: result.day.clusterName,
        summary: result.day.summary,
      },
      places: route.orderedPlaces.map((p, idx) => ({
        ...p,
        dayNumber: Number(dayNumber),
        order: idx,
      })),
      route: {
        dayNumber: Number(dayNumber),
        provider: route.provider,
        isOptimized: true,
        totalDistanceKm: route.totalDistanceKm,
        totalDurationMinutes: route.totalDurationMinutes,
        distanceSavedKm: route.distanceSavedKm,
        geometry: route.geometry,
        segments: route.segments,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function optimizeStatelessRoute(req, res, next) {
  try {
    const { places = [] } = req.body;
    const result = await optimizeDayRoute(places);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function getPublicNearby(req, res, next) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new AppError('Valid lat and lng query parameters are required.', 400);
    }
    const excludeParam = String(req.query.exclude || '');
    const excludeSet = new Set(
      excludeParam
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    );
    const attractions = await fetchGroundedPlaces(lat, lng);
    const filtered = attractions.filter((a) => !excludeSet.has(a.name.toLowerCase().trim()));
    res.json({ success: true, attractions: filtered });
  } catch (error) {
    next(error);
  }
}

export async function previewStatelessReplan(req, res, next) {
  try {
    const {
      trip,
      dayNumber,
      itinerary,
      dayPlaces = [],
      dayRoute = null,
      existingOtherPlaceNames = [],
      reason = 'auto',
    } = req.body || {};

    if (!trip || !dayNumber) {
      throw new AppError('trip and dayNumber are required.', 400);
    }

    const proposal = await generateReplanProposal({
      trip,
      dayNumber: Number(dayNumber),
      itinerary,
      dayPlaces,
      dayRoute,
      existingOtherPlaceNames,
      reason,
    });

    res.json({ success: true, proposal });
  } catch (error) {
    next(error);
  }
}

export async function generateStatelessPacking(req, res, next) {
  try {
    const {
      destination = '',
      coordinates = { lat: 10.0889, lng: 77.0595 },
      daysCount = 3,
      interests = [],
      travelStyle = 'Balanced',
    } = req.body || {};

    const forecast = await fetchDestinationWeather(
      coordinates.lat,
      coordinates.lng,
      Number(daysCount) || 3
    );

    const packingChecklist = generateWeatherPackingChecklist({
      destination,
      weatherForecast: forecast,
      interests,
      travelStyle,
    });

    res.json({ success: true, packingChecklist });
  } catch (error) {
    next(error);
  }
}

export async function getPublicWeather(req, res, next) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const days = Number(req.query.days) || 3;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new AppError('Valid lat and lng query parameters are required.', 400);
    }
    const forecast = await fetchDestinationWeather(lat, lng, days);
    res.json({ success: true, forecast });
  } catch (error) {
    next(error);
  }
}

export async function getSharedTrip(req, res, next) {
  try {
    if (mongoose.connection.readyState !== 1) {
      throw new AppError('Database is not connected.', 503);
    }
    const trip = await Trip.findOne({
      shareSlug: req.params.shareSlug,
      isPublic: true,
    }).lean();

    if (!trip) throw new AppError('Shared itinerary not found or private.', 404);
    const bundle = await assembleTripBundle(trip._id);

    // Protect private user information: strip userId, personal expenses ledger, and private packing list
    const sanitizedTrip = {
      _id: bundle.trip._id,
      title: bundle.trip.title,
      destination: bundle.trip.destination,
      country: bundle.trip.country,
      coordinates: bundle.trip.coordinates,
      startDate: bundle.trip.startDate,
      endDate: bundle.trip.endDate,
      daysCount: bundle.trip.daysCount,
      budget: bundle.trip.budget,
      travellers: bundle.trip.travellers,
      interests: bundle.trip.interests,
      travelStyle: bundle.trip.travelStyle,
      healthScore: bundle.trip.healthScore,
      shareSlug: bundle.trip.shareSlug,
      isPublic: true,
    };

    res.json({
      success: true,
      trip: sanitizedTrip,
      itineraries: bundle.itineraries,
      places: bundle.places,
      routes: bundle.routes,
    });
  } catch (error) {
    next(error);
  }
}
