import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { Place } from '../models/Place.js';
import { SavedRoute } from '../models/SavedRoute.js';
import { Trip } from '../models/Trip.js';
import { User } from '../models/User.js';
import { optimizeDayRoute } from '../services/routingService.js';
import { assembleTripBundle, refreshTripHealthScore } from '../utils/tripHelpers.js';

async function resolveOptionalUser(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ') || !env.jwtSecret || mongoose.connection.readyState !== 1) {
    return null;
  }
  try {
    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, env.jwtSecret);
    return await User.findById(decoded.sub).select('-passwordHash');
  } catch {
    return null;
  }
}

export async function optimizeRouteEndpoint(req, res, next) {
  try {
    const {
      tripId,
      dayNumber,
      places: rawPlaces,
      preserveOrder = false,
      destinationHint = '',
      save = true,
    } = req.body || {};

    // Case 1: Persisted MongoDB trip optimization
    if (tripId && dayNumber !== undefined) {
      if (mongoose.connection.readyState !== 1) {
        throw new AppError(
          'Database is not connected. Pass a places array directly for stateless optimization.',
          503
        );
      }
      if (!mongoose.Types.ObjectId.isValid(tripId)) {
        throw new AppError('Invalid tripId.', 400);
      }

      const user = await resolveOptionalUser(req);
      if (!user) {
        throw new AppError('Authentication required to optimize and save a persisted trip.', 401);
      }

      const trip = await Trip.findById(tripId);
      if (!trip) throw new AppError('Trip not found.', 404);
      if (trip.userId.toString() !== user._id.toString()) {
        throw new AppError('You do not have permission to optimize this trip.', 403);
      }

      const parsedDay = Number(dayNumber);
      const dayPlaces =
        Array.isArray(rawPlaces) && rawPlaces.length > 0
          ? rawPlaces
          : await Place.find({ tripId: trip._id, dayNumber: parsedDay }).sort({ order: 1 }).lean();

      const result = await optimizeDayRoute(dayPlaces, {
        preserveOrder: Boolean(preserveOrder),
        destinationHint: trip.destination,
      });

      if (save) {
        await Promise.all(
          result.orderedPlaces
            .filter((p) => p._id && mongoose.Types.ObjectId.isValid(p._id))
            .map((p, idx) =>
              Place.updateOne({ _id: p._id, tripId: trip._id }, { $set: { order: idx } })
            )
        );

        await SavedRoute.findOneAndUpdate(
          { tripId: trip._id, dayNumber: parsedDay },
          {
            tripId: trip._id,
            dayNumber: parsedDay,
            provider: result.provider,
            isOptimized: !preserveOrder,
            orderedPlaceIds: result.orderedPlaces
              .map((p) => p._id)
              .filter((pid) => mongoose.Types.ObjectId.isValid(pid)),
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

        await refreshTripHealthScore(trip._id);
      }

      const bundle = await assembleTripBundle(trip._id);
      return res.json({
        success: true,
        ...result,
        bundle,
      });
    }

    // Case 2: Stateless optimization on supplied places
    if (!Array.isArray(rawPlaces)) {
      throw new AppError('Provide either { tripId, dayNumber } or a places array.', 400);
    }

    const result = await optimizeDayRoute(rawPlaces, {
      preserveOrder: Boolean(preserveOrder),
      destinationHint,
    });

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
