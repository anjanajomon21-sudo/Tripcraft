import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';

import { generateItineraryWithAI, regenerateSingleDayWithAI } from '../src/services/aiService.js';
import { validateTripCreate } from '../src/middleware/validate.js';
import { updatePlace } from '../src/controllers/tripController.js';
import { Trip } from '../src/models/Trip.js';
import { Itinerary } from '../src/models/Itinerary.js';
import { Place } from '../src/models/Place.js';
import { Expense } from '../src/models/Expense.js';
import { SavedRoute } from '../src/models/SavedRoute.js';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('validateTripCreate validates travelStyle enum and accepts all Phase 3 interests', () => {
  let err;
  validateTripCreate(
    {
      body: {
        destination: 'Jaipur, Rajasthan',
        budget: 18000,
        travellers: 2,
        daysCount: 3,
        travelStyle: 'InvalidStyle',
      },
    },
    {},
    (e) => {
      err = e;
    }
  );
  assert.equal(err.statusCode, 400);

  let okErr;
  validateTripCreate(
    {
      body: {
        destination: 'Jaipur, Rajasthan',
        budget: 18000,
        travellers: 2,
        daysCount: 3,
        travelStyle: 'Luxury',
        interests: ['History', 'Culture', 'Shopping', 'Photography'],
      },
    },
    {},
    (e) => {
      okErr = e;
    }
  );
  assert.equal(okErr, undefined);
});

test('AI itinerary generator produces deduplicated multi-day schedules with images and coordinates', async () => {
  const plan = await generateItineraryWithAI({
    destination: 'Munnar, Kerala',
    destCoords: { lat: 10.0889, lng: 77.0595 },
    daysCount: 3,
    budget: 15000,
    travellers: 2,
    interests: ['Nature', 'Adventure', 'Food'],
    travelStyle: 'Balanced',
  });

  assert.equal(plan.days.length, 3);
  const seenNames = new Set();

  for (const day of plan.days) {
    assert.ok(day.stops.length >= 3);
    for (const stop of day.stops) {
      assert.ok(stop.name);
      assert.ok(stop.imageUrl);
      assert.ok(stop.visitDurationMinutes >= 15);
      assert.ok(stop.recommendedTime);
      assert.equal(typeof stop.estimatedCost, 'number');
      assert.equal(typeof stop.coordinates.lat, 'number');
      assert.equal(typeof stop.coordinates.lng, 'number');

      const key = stop.name.toLowerCase().trim();
      assert.equal(seenNames.has(key), false, `Duplicate destination detected: ${stop.name}`);
      seenNames.add(key);
    }
  }
});

test('Single-day regeneration avoids places already scheduled on preserved days', async () => {
  const preservedNames = [
    'Tata Tea Museum (Nallathanni)',
    'Photo Point Tea Gardens',
    'Eravikulam National Park',
  ];

  const regen = await regenerateSingleDayWithAI({
    trip: {
      destination: 'Munnar, Kerala',
      coordinates: { lat: 10.0889, lng: 77.0595 },
      budget: 15000,
      travellers: 2,
      travelStyle: 'Budget',
      interests: ['Nature', 'Culture'],
    },
    dayNumber: 2,
    preferIndoor: true,
    weatherCondition: 'Moderate Rain',
    existingOtherPlaceNames: preservedNames,
  });

  assert.equal(regen.day.dayNumber, 2);
  assert.ok(regen.day.stops.length >= 2);
  const preservedSet = new Set(preservedNames.map((n) => n.toLowerCase()));
  for (const stop of regen.day.stops) {
    assert.equal(preservedSet.has(stop.name.toLowerCase()), false);
    assert.equal(stop.isIndoorAlternative, true);
  }
});

test('updatePlace updates visit duration and replaces destination name cleanly', async () => {
  const userId = new mongoose.Types.ObjectId();
  const tripId = new mongoose.Types.ObjectId();
  const placeId = new mongoose.Types.ObjectId();

  const mockTrip = {
    _id: tripId,
    userId,
    destination: 'Munnar, Kerala',
    coordinates: { lat: 10.0889, lng: 77.0595 },
    daysCount: 3,
    budget: 15000,
  };

  const mockPlace = {
    _id: placeId,
    tripId,
    dayNumber: 1,
    order: 0,
    name: 'Photo Point Tea Gardens',
    category: 'Nature',
    visitDurationMinutes: 45,
    estimatedCost: 0,
    coordinates: { lat: 10.0881, lng: 77.0902 },
    async save() {
      return this;
    },
  };

  const origTripFindById = Trip.findById;
  const origTripUpdateOne = Trip.updateOne;
  const origPlaceFindOne = Place.findOne;
  const origPlaceFind = Place.find;
  const origPlaceUpdateOne = Place.updateOne;
  const origItinFind = Itinerary.find;
  const origExpFind = Expense.find;
  const origRouteFind = SavedRoute.find;
  const origRouteUpsert = SavedRoute.findOneAndUpdate;

  Trip.findById = () => ({
    lean: async () => mockTrip,
    then: (resolve) => resolve(mockTrip),
  });
  Trip.updateOne = async () => ({ acknowledged: true });
  Place.findOne = async () => mockPlace;
  Place.find = () => ({ sort: () => ({ lean: async () => [mockPlace] }) });
  Place.updateOne = async () => ({ acknowledged: true });
  Itinerary.find = () => ({ sort: () => ({ lean: async () => [{ dayNumber: 1 }] }) });
  Expense.find = () => ({ sort: () => ({ lean: async () => [] }) });
  SavedRoute.find = () => ({ sort: () => ({ lean: async () => [] }) });
  SavedRoute.findOneAndUpdate = async () => ({});

  try {
    // 1. Edit visit duration
    const durRes = createMockRes();
    await updatePlace(
      {
        params: { id: tripId.toString(), placeId: placeId.toString() },
        user: { _id: userId },
        body: { visitDurationMinutes: 120 },
      },
      durRes,
      (e) => {
        throw e;
      }
    );
    assert.equal(mockPlace.visitDurationMinutes, 120);
    assert.equal(durRes.body.success, true);

    // 2. Replace destination with explicit coordinates
    const repRes = createMockRes();
    await updatePlace(
      {
        params: { id: tripId.toString(), placeId: placeId.toString() },
        user: { _id: userId },
        body: {
          name: 'Mattupetty Dam',
          coordinates: { lat: 10.1066, lng: 77.1243 },
        },
      },
      repRes,
      (e) => {
        throw e;
      }
    );
    assert.equal(mockPlace.name, 'Mattupetty Dam');
    assert.equal(mockPlace.coordinates.lat, 10.1066);
  } finally {
    Trip.findById = origTripFindById;
    Trip.updateOne = origTripUpdateOne;
    Place.findOne = origPlaceFindOne;
    Place.find = origPlaceFind;
    Place.updateOne = origPlaceUpdateOne;
    Itinerary.find = origItinFind;
    Expense.find = origExpFind;
    SavedRoute.find = origRouteFind;
    SavedRoute.findOneAndUpdate = origRouteUpsert;
  }
});
