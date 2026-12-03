import mongoose from 'mongoose';

const packingItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    category: { type: String, default: 'Essentials' },
    packed: { type: Boolean, default: false },
  },
  { _id: true }
);

const tripSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true,
    },
    country: {
      type: String,
      default: '',
    },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    daysCount: {
      type: Number,
      required: true,
      min: 1,
      max: 14,
    },
    budget: {
      type: Number,
      required: true,
      min: 500,
    },
    travellers: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
    },
    interests: {
      type: [String],
      default: [],
    },
    travelStyle: {
      type: String,
      enum: ['Budget', 'Balanced', 'Luxury'],
      default: 'Balanced',
    },
    aiSource: {
      type: String,
      enum: ['gemini', 'curated-fallback', 'demo'],
      default: 'gemini',
    },
    healthScore: {
      score: { type: Number, default: 85 },
      breakdown: {
        budgetBalance: { type: Number, default: 85 },
        routeEfficiency: { type: Number, default: 85 },
        travelTime: { type: Number, default: 85 },
        activityDistribution: { type: Number, default: 85 },
        scheduleConflicts: { type: Number, default: 95 },
      },
      notes: { type: [String], default: [] },
    },
    packingChecklist: {
      type: [packingItemSchema],
      default: [],
    },
    shareSlug: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export const Trip = mongoose.model('Trip', tripSchema);
