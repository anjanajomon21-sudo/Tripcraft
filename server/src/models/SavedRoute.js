import mongoose from 'mongoose';

const routeSegmentSchema = new mongoose.Schema(
  {
    fromPlaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Place' },
    toPlaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Place' },
    fromName: String,
    toName: String,
    distanceKm: Number,
    durationMinutes: Number,
  },
  { _id: false }
);

const savedRouteSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    dayNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    provider: {
      type: String,
      default: 'osrm',
    },
    isOptimized: {
      type: Boolean,
      default: true,
    },
    orderedPlaceIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Place',
      },
    ],
    totalDistanceKm: {
      type: Number,
      default: null,
    },
    totalDurationMinutes: {
      type: Number,
      default: null,
    },
    originalDistanceKm: {
      type: Number,
      default: null,
    },
    originalDurationMinutes: {
      type: Number,
      default: null,
    },
    distanceSavedKm: {
      type: Number,
      default: 0,
    },
    timeSavedMinutes: {
      type: Number,
      default: 0,
    },
    roadDataUnavailable: {
      type: Boolean,
      default: false,
    },
    warning: {
      type: String,
      default: '',
    },
    geometry: {
      type: [[Number]], // [[lat, lng], ...] for Leaflet polyline
      default: [],
    },
    originalGeometry: {
      type: [[Number]],
      default: [],
    },
    segments: {
      type: [routeSegmentSchema],
      default: [],
    },
  },
  { timestamps: true }
);

savedRouteSchema.index({ tripId: 1, dayNumber: 1 }, { unique: true });

export const SavedRoute = mongoose.model('SavedRoute', savedRouteSchema);
