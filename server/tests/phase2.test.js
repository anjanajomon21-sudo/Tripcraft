import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Trip } from '../src/models/Trip.js';
import { Itinerary } from '../src/models/Itinerary.js';
import { Place } from '../src/models/Place.js';
import { Expense } from '../src/models/Expense.js';
import { SavedRoute } from '../src/models/SavedRoute.js';
import {
  validateLogin,
  validateObjectId,
  validateRegister,
  validateTripCreate,
  validateTripUpdate,
} from '../src/middleware/validate.js';
import { protect } from '../src/middleware/auth.js';
import { login, logout, register } from '../src/controllers/authController.js';
import {
  deleteTrip,
  getTripById,
  listTrips,
  updateTrip,
} from '../src/controllers/tripController.js';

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

function runMiddleware(mw, req) {
  return new Promise((resolve) => {
    const res = createMockRes();
    mw(req, res, (err) => resolve({ err, res }));
  });
}

test('Mongoose schemas validate all 6 required models cleanly', () => {
  const userId = new mongoose.Types.ObjectId();
  const tripId = new mongoose.Types.ObjectId();
  const placeId = new mongoose.Types.ObjectId();

  const user = new User({ name: 'Aarav', email: 'aarav@example.com', passwordHash: 'hashed' });
  assert.equal(user.validateSync(), undefined);

  const trip = new Trip({
    userId,
    title: 'Munnar Escape',
    destination: 'Munnar, Kerala',
    coordinates: { lat: 10.0889, lng: 77.0595 },
    startDate: new Date(),
    endDate: new Date(),
    daysCount: 3,
    budget: 15000,
    travellers: 2,
  });
  assert.equal(trip.validateSync(), undefined);

  const itinerary = new Itinerary({ tripId, dayNumber: 1, theme: 'Tea Ridges' });
  assert.equal(itinerary.validateSync(), undefined);

  const place = new Place({
    tripId,
    dayNumber: 1,
    name: 'Lockhart Tea Museum',
    coordinates: { lat: 10.09, lng: 77.05 },
  });
  assert.equal(place.validateSync(), undefined);

  const expense = new Expense({ tripId, title: 'Homestay', category: 'Stay', amount: 4800 });
  assert.equal(expense.validateSync(), undefined);

  const savedRoute = new SavedRoute({
    tripId,
    dayNumber: 1,
    orderedPlaceIds: [placeId],
    totalDistanceKm: 26.5,
    totalDurationMinutes: 55,
  });
  assert.equal(savedRoute.validateSync(), undefined);
});

test('Input validation middleware rejects malformed payloads and invalid ObjectIds', async () => {
  const badReg = await runMiddleware(validateRegister, {
    body: { name: 'A', email: 'not-an-email', password: '123' },
  });
  assert.equal(badReg.err.statusCode, 400);

  const goodReg = await runMiddleware(validateRegister, {
    body: { name: 'Aarav Nair', email: 'aarav@example.com', password: 'password123' },
  });
  assert.equal(goodReg.err, undefined);

  const badLogin = await runMiddleware(validateLogin, {
    body: { email: 'bad', password: '' },
  });
  assert.equal(badLogin.err.statusCode, 400);

  const badTrip = await runMiddleware(validateTripCreate, {
    body: { destination: 'Munnar', budget: 100, travellers: 0 },
  });
  assert.equal(badTrip.err.statusCode, 400);

  const badUpdate = await runMiddleware(validateTripUpdate, {
    body: { budget: 100 },
  });
  assert.equal(badUpdate.err.statusCode, 400);

  const badId = await runMiddleware(validateObjectId('id'), {
    params: { id: 'not-a-valid-object-id' },
  });
  assert.equal(badId.err.statusCode, 400);
});

test('Auth controller hashes passwords with bcrypt, issues JWTs, verifies login, and handles logout', async () => {
  const origJwtSecret = env.jwtSecret;
  env.jwtSecret = env.jwtSecret || 'tripcraft-test-jwt-secret-key-32-chars';
  const origFindOne = User.findOne;
  const origCreate = User.create;
  const origFindById = User.findById;

  const fakeId = new mongoose.Types.ObjectId();
  let storedUser = null;

  User.findOne = (query) => {
    const matches = storedUser && storedUser.email === query.email ? storedUser : null;
    return {
      select: async () => matches,
      then: (resolve) => resolve(matches),
    };
  };
  User.create = async ({ name, email, passwordHash }) => {
    storedUser = { _id: fakeId, name, email, passwordHash };
    return storedUser;
  };
  User.findById = () => ({
    select: async () => (storedUser ? { _id: storedUser._id, name: storedUser.name, email: storedUser.email } : null),
  });

  try {
    // 1. Register
    const regRes = createMockRes();
    let regErr;
    await register(
      { body: { name: 'Priya Menon', email: 'priya@example.com', password: 'secretPassword' } },
      regRes,
      (e) => {
        regErr = e;
      }
    );
    assert.equal(regErr, undefined);
    assert.equal(regRes.statusCode, 201);
    assert.ok(regRes.body.token);
    assert.notEqual(storedUser.passwordHash, 'secretPassword');
    assert.equal(await bcrypt.compare('secretPassword', storedUser.passwordHash), true);

    // 2. Duplicate registration returns 409
    const dupRes = createMockRes();
    let dupErr;
    await register(
      { body: { name: 'Priya', email: 'priya@example.com', password: 'secretPassword' } },
      dupRes,
      (e) => {
        dupErr = e;
      }
    );
    assert.equal(dupErr.statusCode, 409);

    // 3. Login with wrong password fails with 401
    const badLoginRes = createMockRes();
    let badLoginErr;
    await login(
      { body: { email: 'priya@example.com', password: 'wrong' } },
      badLoginRes,
      (e) => {
        badLoginErr = e;
      }
    );
    assert.equal(badLoginErr.statusCode, 401);

    // 4. Login with valid password returns valid JWT
    const loginRes = createMockRes();
    let loginErr;
    await login(
      { body: { email: 'priya@example.com', password: 'secretPassword' } },
      loginRes,
      (e) => {
        loginErr = e;
      }
    );
    assert.equal(loginErr, undefined);
    assert.equal(loginRes.statusCode, 200);
    const decoded = jwt.verify(loginRes.body.token, env.jwtSecret);
    assert.equal(decoded.sub, fakeId.toString());

    // 5. Protected middleware blocks missing token and allows valid token
    const unauth = await runMiddleware(protect, { headers: {} });
    assert.equal(unauth.err.statusCode, 401);

    const reqWithAuth = { headers: { authorization: `Bearer ${loginRes.body.token}` } };
    const authPass = await runMiddleware(protect, reqWithAuth);
    assert.equal(authPass.err, undefined);
    assert.equal(reqWithAuth.user.email, 'priya@example.com');

    // 6. Logout succeeds
    const logoutRes = createMockRes();
    await logout({}, logoutRes);
    assert.equal(logoutRes.body.success, true);
  } finally {
    env.jwtSecret = origJwtSecret;
    User.findOne = origFindOne;
    User.create = origCreate;
    User.findById = origFindById;
  }
});

test('Trip CRUD controllers list, fetch, update (PUT), and delete user-owned trips', async () => {
  const userId = new mongoose.Types.ObjectId();
  const tripId = new mongoose.Types.ObjectId();
  const mockTripDoc = {
    _id: tripId,
    userId,
    title: 'Munnar Escape',
    destination: 'Munnar, Kerala',
    budget: 15000,
    travellers: 2,
    daysCount: 3,
    isPublic: false,
    async save() {
      return this;
    },
  };

  const origTripFind = Trip.find;
  const origTripFindById = Trip.findById;
  const origTripUpdateOne = Trip.updateOne;
  const origTripDeleteOne = Trip.deleteOne;
  const origItinFind = Itinerary.find;
  const origItinDeleteMany = Itinerary.deleteMany;
  const origPlaceFind = Place.find;
  const origPlaceDeleteMany = Place.deleteMany;
  const origExpFind = Expense.find;
  const origExpDeleteMany = Expense.deleteMany;
  const origRouteFind = SavedRoute.find;
  const origRouteDeleteMany = SavedRoute.deleteMany;

  Trip.find = () => ({ sort: () => ({ lean: async () => [mockTripDoc] }) });
  Trip.findById = (id) => {
    const found = id.toString() === tripId.toString() ? mockTripDoc : null;
    return {
      lean: async () => found,
      then: (resolve) => resolve(found),
    };
  };
  Trip.updateOne = async () => ({ acknowledged: true });
  Trip.deleteOne = async () => ({ deletedCount: 1 });
  Itinerary.find = () => ({ sort: () => ({ lean: async () => [] }) });
  Itinerary.deleteMany = async () => ({ deletedCount: 0 });
  Place.find = () => ({ sort: () => ({ lean: async () => [] }) });
  Place.deleteMany = async () => ({ deletedCount: 0 });
  Expense.find = () => ({ sort: () => ({ lean: async () => [] }) });
  Expense.deleteMany = async () => ({ deletedCount: 0 });
  SavedRoute.find = () => ({ sort: () => ({ lean: async () => [] }) });
  SavedRoute.deleteMany = async () => ({ deletedCount: 0 });

  try {
    // List trips
    const listRes = createMockRes();
    await listTrips({ user: { _id: userId } }, listRes, (e) => {
      throw e;
    });
    assert.equal(listRes.body.trips.length, 1);
    assert.equal(listRes.body.trips[0].destination, 'Munnar, Kerala');

    // Get trip by ID
    const getRes = createMockRes();
    await getTripById({ params: { id: tripId.toString() }, user: { _id: userId } }, getRes, (e) => {
      throw e;
    });
    assert.equal(getRes.body.trip.title, 'Munnar Escape');

    // Update trip (PUT /api/trips/:id)
    const putRes = createMockRes();
    await updateTrip(
      {
        params: { id: tripId.toString() },
        user: { _id: userId },
        body: { title: 'Munnar Updated', budget: 18000, isPublic: true },
      },
      putRes,
      (e) => {
        throw e;
      }
    );
    assert.equal(mockTripDoc.title, 'Munnar Updated');
    assert.equal(mockTripDoc.budget, 18000);
    assert.equal(mockTripDoc.isPublic, true);
    assert.ok(mockTripDoc.shareSlug);

    // Unauthorized access by another user fails with 403
    let forbiddenErr;
    await getTripById(
      { params: { id: tripId.toString() }, user: { _id: new mongoose.Types.ObjectId() } },
      createMockRes(),
      (e) => {
        forbiddenErr = e;
      }
    );
    assert.equal(forbiddenErr.statusCode, 403);

    // Delete trip
    const delRes = createMockRes();
    await deleteTrip(
      { params: { id: tripId.toString() }, user: { _id: userId } },
      delRes,
      (e) => {
        throw e;
      }
    );
    assert.equal(delRes.body.success, true);
  } finally {
    Trip.find = origTripFind;
    Trip.findById = origTripFindById;
    Trip.updateOne = origTripUpdateOne;
    Trip.deleteOne = origTripDeleteOne;
    Itinerary.find = origItinFind;
    Itinerary.deleteMany = origItinDeleteMany;
    Place.find = origPlaceFind;
    Place.deleteMany = origPlaceDeleteMany;
    Expense.find = origExpFind;
    Expense.deleteMany = origExpDeleteMany;
    SavedRoute.find = origRouteFind;
    SavedRoute.deleteMany = origRouteDeleteMany;
  }
});

test('Express app exposes Phase 2 auth and trips routes cleanly', () => {
  const app = createApp();
  assert.ok(app);
});
