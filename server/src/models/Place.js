import mongoose from 'mongoose';

const placeSchema = new mongoose.Schema(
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
    order: {
      type: Number,
      required: true,
      default: 0,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      default: 'Sightseeing',
    },
    description: {
      type: String,
      default: '',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    visitDurationMinutes: {
      type: Number,
      default: 90,
    },
    openingHours: {
      type: String,
      default: '',
    },
    recommendedTime: {
      type: String,
      default: '09:30 AM',
    },
    estimatedCost: {
      type: Number,
      default: 0,
    },
    nearbyCluster: {
      type: String,
      default: '',
    },
    isIndoorAlternative: {
      type: Boolean,
      default: false,
    },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
  },
  { timestamps: true }
);

placeSchema.index({ tripId: 1, dayNumber: 1, order: 1 });

export const Place = mongoose.model('Place', placeSchema);
