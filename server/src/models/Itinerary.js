import mongoose from 'mongoose';

const itinerarySchema = new mongoose.Schema(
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
    date: {
      type: Date,
    },
    theme: {
      type: String,
      required: true,
      trim: true,
    },
    clusterName: {
      type: String,
      default: '',
    },
    summary: {
      type: String,
      default: '',
    },
    weatherAlert: {
      condition: { type: String, default: '' },
      tempMax: { type: Number },
      precipitationProb: { type: Number },
      recommendation: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

itinerarySchema.index({ tripId: 1, dayNumber: 1 }, { unique: true });

export const Itinerary = mongoose.model('Itinerary', itinerarySchema);
