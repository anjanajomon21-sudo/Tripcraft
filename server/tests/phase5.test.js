import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';

import { computeTripHealth } from '../src/services/healthScoreService.js';
import { generateWeatherPackingChecklist } from '../src/services/packingService.js';
import { detectDayConflicts, generateReplanProposal } from '../src/services/replanService.js';
import { getSharedTrip } from '../src/controllers/publicController.js';
import { addExpense, deleteExpense } from '../src/controllers/tripController.js';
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

test('computeTripHealth scores all 5 required factors and penalizes budget/conflicts', () => {
  const healthy = computeTripHealth({
    trip: { daysCount: 3, budget: 15000 },
    itineraries: [
      { dayNumber: 1, weatherAlert: { precipitationProb: 15 } },
      { dayNumber: 2, weatherAlert: { precipitationProb: 20 } },
      { dayNumber: 3, weatherAlert: { precipitationProb: 10 } },
    ],
    places: [
      { dayNumber: 1, estimatedCost: 500, visitDurationMinutes: 75, isIndoorAlternative: false },
      { dayNumber: 1, estimatedCost: 500, visitDurationMinutes: 75, isIndoorAlternative: false },
      { dayNumber: 2, estimatedCost: 500, visitDurationMinutes: 75, isIndoorAlternative: false },
      { dayNumber: 2, estimatedCost: 500, visitDurationMinutes: 75, isIndoorAlternative: false },
      { dayNumber: 3, estimatedCost: 500, visitDurationMinutes: 75, isIndoorAlternative: false },
      { dayNumber: 3, estimatedCost: 500, visitDurationMinutes: 75, isIndoorAlternative: false },
    ],
    expenses: [{ amount: 8000 }],
    routes: [
      { dayNumber: 1, totalDistanceKm: 26, totalDurationMinutes: 50 },
      { dayNumber: 2, totalDistanceKm: 55, totalDurationMinutes: 90 },
      { dayNumber: 3, totalDistanceKm: 42, totalDurationMinutes: 75 },
    ],
  });

  assert.ok(healthy.score >= 88);
  assert.ok(healthy.breakdown.budgetBalance >= 90);
  assert.ok(healthy.breakdown.routeEfficiency >= 90);
  assert.ok(healthy.breakdown.travelTime >= 90);
  assert.ok(healthy.breakdown.activityDistribution >= 90);
  assert.ok(healthy.breakdown.scheduleConflicts >= 90);

  const conflicted = computeTripHealth({
    trip: { daysCount: 2, budget: 5000 },
    itineraries: [
      { dayNumber: 1, weatherAlert: { precipitationProb: 85 } },
      { dayNumber: 2, weatherAlert: { precipitationProb: 10 } },
    ],
    places: [
      { dayNumber: 1, estimatedCost: 3000, visitDurationMinutes: 300, isIndoorAlternative: false },
      { dayNumber: 1, estimatedCost: 4000, visitDurationMinutes: 300, isIndoorAlternative: false },
    ],
    expenses: [{ amount: 9000 }],
    routes: [{ dayNumber: 1, totalDistanceKm: 150, totalDurationMinutes: 210 }],
  });

  assert.ok(conflicted.score < healthy.score);
  assert.ok(conflicted.breakdown.budgetBalance < 60);
  assert.ok(conflicted.breakdown.scheduleConflicts < 80);
});

test('detectDayConflicts and generateReplanProposal detect rain/traffic conflicts and propose alternatives without mutating DB', async () => {
  const analysis = detectDayConflicts({
    itinerary: {
      dayNumber: 2,
      weatherAlert: { condition: 'Heavy Rain', precipitationProb: 80 },
    },
    dayPlaces: [
      { _id: 'p1', name: 'Kolukkumalai Ridge', isIndoorAlternative: false, visitDurationMinutes: 240 },
      { _id: 'p2', name: 'Top Station', isIndoorAlternative: false, visitDurationMinutes: 180 },
    ],
    dayRoute: { totalDistanceKm: 95, totalDurationMinutes: 175 },
  });

  assert.equal(analysis.hasConflicts, true);
  assert.ok(analysis.conflicts.some((c) => c.type === 'weather'));
  assert.ok(analysis.conflicts.some((c) => c.type === 'traffic'));
  assert.ok(analysis.affectedPlaceIds.includes('p1'));

  const proposal = await generateReplanProposal({
    trip: {
      destination: 'Munnar, Kerala',
      coordinates: { lat: 10.0889, lng: 77.0595 },
      budget: 15000,
      travellers: 2,
    },
    dayNumber: 2,
    itinerary: {
      dayNumber: 2,
      weatherAlert: { condition: 'Heavy Rain', precipitationProb: 80 },
    },
    dayPlaces: [
      { _id: 'p1', name: 'Kolukkumalai Ridge', isIndoorAlternative: false, visitDurationMinutes: 180 },
    ],
    dayRoute: { totalDistanceKm: 95, totalDurationMinutes: 175 },
    existingOtherPlaceNames: ['Eravikulam National Park'],
    reason: 'weather',
  });

  assert.equal(proposal.dayNumber, 2);
  assert.ok(proposal.proposedPlaces.length >= 2);
  assert.ok(proposal.proposedPlaces.every((p) => p.isIndoorAlternative === true));
});

test('generateWeatherPackingChecklist adapts to rainy mountain vs sunny coastal destinations', () => {
  const munnarRain = generateWeatherPackingChecklist({
    destination: 'Munnar, Kerala',
    weatherForecast: [{ precipitationProb: 70, tempMin: 12, tempMax: 21 }],
    interests: ['Adventure', 'Photography'],
    travelStyle: 'Balanced',
  });

  const labelsMunnar = munnarRain.map((i) => i.label.toLowerCase());
  assert.ok(labelsMunnar.some((l) => l.includes('rain poncho') || l.includes('umbrella')));
  assert.ok(labelsMunnar.some((l) => l.includes('fleece') || l.includes('windbreaker')));
  assert.ok(labelsMunnar.some((l) => l.includes('camera')));

  const goaSun = generateWeatherPackingChecklist({
    destination: 'Goa, India',
    weatherForecast: [{ precipitationProb: 5, tempMin: 24, tempMax: 33 }],
    interests: ['Beaches'],
    travelStyle: 'Luxury',
  });

  const labelsGoa = goaSun.map((i) => i.label.toLowerCase());
  assert.ok(labelsGoa.some((l) => l.includes('sunscreen')));
  assert.ok(labelsGoa.some((l) => l.includes('quick-dry towel')));
});

test('getSharedTrip strips private userId, expenses, and packingChecklist', async () => {
  const origReady = mongoose.connection.readyState;
  Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

  const tripId = new mongoose.Types.ObjectId();
  const privateUserId = new mongoose.Types.ObjectId();

  const origTripFindOne = Trip.findOne;
  const origTripFindById = Trip.findById;
  const origItinFind = Itinerary.find;
  const origPlaceFind = Place.find;
  const origExpFind = Expense.find;
  const origRouteFind = SavedRoute.find;

  Trip.findOne = () => ({
    lean: async () => ({
      _id: tripId,
      userId: privateUserId,
      title: 'Shared Munnar Trip',
      destination: 'Munnar, Kerala',
      shareSlug: 'abc123',
      isPublic: true,
    }),
  });
  Trip.findById = () => ({
    lean: async () => ({
      _id: tripId,
      userId: privateUserId,
      title: 'Shared Munnar Trip',
      destination: 'Munnar, Kerala',
      budget: 15000,
      travellers: 2,
      daysCount: 3,
      packingChecklist: [{ label: 'Private Passport Note' }],
      shareSlug: 'abc123',
      isPublic: true,
    }),
  });
  Itinerary.find = () => ({ sort: () => ({ lean: async () => [] }) });
  Place.find = () => ({ sort: () => ({ lean: async () => [] }) });
  Expense.find = () => ({
    sort: () => ({ lean: async () => [{ title: 'Private Hotel Receipt', amount: 4800 }] }),
  });
  SavedRoute.find = () => ({ sort: () => ({ lean: async () => [] }) });

  try {
    const res = createMockRes();
    await getSharedTrip({ params: { shareSlug: 'abc123' } }, res, (e) => {
      throw e;
    });

    assert.equal(res.body.success, true);
    assert.equal(res.body.trip.userId, undefined);
    assert.equal(res.body.trip.packingChecklist, undefined);
    assert.equal(res.body.expenses, undefined);
    assert.equal(res.body.trip.title, 'Shared Munnar Trip');
  } finally {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: origReady,
      configurable: true,
    });
    Trip.findOne = origTripFindOne;
    Trip.findById = origTripFindById;
    Itinerary.find = origItinFind;
    Place.find = origPlaceFind;
    Expense.find = origExpFind;
    SavedRoute.find = origRouteFind;
  }
});

test('addExpense and deleteExpense update budget health score cleanly', async () => {
  const userId = new mongoose.Types.ObjectId();
  const tripId = new mongoose.Types.ObjectId();
  const expId = new mongoose.Types.ObjectId();

  const mockTrip = { _id: tripId, userId, daysCount: 3, budget: 10000 };
  const storedExpenses = [];

  const origTripFindById = Trip.findById;
  const origTripUpdateOne = Trip.updateOne;
  const origItinFind = Itinerary.find;
  const origPlaceFind = Place.find;
  const origExpFind = Expense.find;
  const origExpCreate = Expense.create;
  const origExpDelete = Expense.findOneAndDelete;
  const origRouteFind = SavedRoute.find;

  Trip.findById = () => ({
    lean: async () => mockTrip,
    then: (resolve) => resolve(mockTrip),
  });
  Trip.updateOne = async (_q, update) => {
    mockTrip.healthScore = update.$set.healthScore;
    return { acknowledged: true };
  };
  Itinerary.find = () => ({ sort: () => ({ lean: async () => [{ dayNumber: 1 }] }) });
  Place.find = () => ({ sort: () => ({ lean: async () => [] }) });
  Expense.find = () => ({ sort: () => ({ lean: async () => [...storedExpenses] }) });
  Expense.create = async (doc) => {
    const created = { _id: expId, ...doc };
    storedExpenses.push(created);
    return created;
  };
  Expense.findOneAndDelete = async () => storedExpenses.pop() || null;
  SavedRoute.find = () => ({ sort: () => ({ lean: async () => [] }) });

  try {
    const addRes = createMockRes();
    await addExpense(
      {
        params: { id: tripId.toString() },
        user: { _id: userId },
        body: { title: 'Resort Stay', category: 'Stay', amount: 12500 },
      },
      addRes,
      (e) => {
        throw e;
      }
    );
    assert.equal(addRes.statusCode, 201);
    assert.equal(addRes.body.expenses.length, 1);
    assert.ok(mockTrip.healthScore.breakdown.budgetBalance < 60);

    const delRes = createMockRes();
    await deleteExpense(
      { params: { id: tripId.toString(), expenseId: expId.toString() }, user: { _id: userId } },
      delRes,
      (e) => {
        throw e;
      }
    );
    assert.equal(delRes.statusCode, 200);
    assert.equal(delRes.body.expenses.length, 0);
  } finally {
    Trip.findById = origTripFindById;
    Trip.updateOne = origTripUpdateOne;
    Itinerary.find = origItinFind;
    Place.find = origPlaceFind;
    Expense.find = origExpFind;
    Expense.create = origExpCreate;
    Expense.findOneAndDelete = origExpDelete;
    SavedRoute.find = origRouteFind;
  }
});
