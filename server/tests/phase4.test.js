import assert from 'node:assert/strict';
import test from 'node:test';

import { createRateLimiter } from '../src/middleware/rateLimit.js';
import { optimizeRouteEndpoint } from '../src/controllers/routeController.js';
import { buildMunnarDemoTrip } from '../src/services/munnarDemoData.js';
import { optimizeDayRoute } from '../src/services/routingService.js';

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
    },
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

test('createRateLimiter enforces max requests and returns 429 with Retry-After', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });
  const req = { ip: '127.0.0.1', headers: {} };

  let err1;
  limiter(req, createMockRes(), (e) => {
    err1 = e;
  });
  assert.equal(err1, undefined);

  let err2;
  limiter(req, createMockRes(), (e) => {
    err2 = e;
  });
  assert.equal(err2, undefined);

  const res3 = createMockRes();
  let err3;
  limiter(req, res3, (e) => {
    err3 = e;
  });
  assert.equal(err3.statusCode, 429);
  assert.ok(res3.headers['Retry-After']);
});

test('optimizeDayRoute never returns straight-line distance as road distance when external routing fails', async () => {
  const origFetch = global.fetch;
  global.fetch = async () => {
    throw new Error('Simulated network block');
  };

  try {
    const munnar = buildMunnarDemoTrip();
    const day1Stops = munnar.days[0].stops;
    const result = await optimizeDayRoute(day1Stops);

    assert.equal(result.orderedPlaces.length, day1Stops.length);
    assert.equal(result.roadDataUnavailable, true);
    assert.equal(result.provider, 'unavailable');
    assert.equal(result.totalDistanceKm, null);
    assert.equal(result.totalDurationMinutes, null);
    assert.ok(result.warning.includes('Road routing API unavailable'));
  } finally {
    global.fetch = origFetch;
  }
});

test('POST /api/routes/optimize validates input and optimizes stateless Munnar stops cleanly', async () => {
  let badErr;
  await optimizeRouteEndpoint(
    { body: {}, headers: {} },
    createMockRes(),
    (e) => {
      badErr = e;
    }
  );
  assert.equal(badErr.statusCode, 400);

  const munnar = buildMunnarDemoTrip();
  assert.equal(munnar.daysCount, 3);
  assert.equal(munnar.travellers, 2);

  // Test with mocked OSRM matrix/route so unit test is deterministic offline too
  const origFetch = global.fetch;
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes('/table/v1/driving/')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          code: 'Ok',
          distances: [
            [0, 12000, 3500, 9000],
            [12000, 0, 11000, 4000],
            [3500, 11000, 0, 8000],
            [9000, 4000, 8000, 0],
          ],
          durations: [
            [0, 1500, 420, 1100],
            [1500, 0, 1300, 480],
            [420, 1300, 0, 960],
            [1100, 480, 960, 0],
          ],
        }),
      };
    }
    if (u.includes('/route/v1/driving/')) {
      // Return shorter distance when called with optimized order vs scrambled order
      const isScrambled = u.includes('77.0507,10.0972;77.0545,10.0566');
      const dist = isScrambled ? 28500 : 18200;
      const dur = isScrambled ? 3100 : 2100;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          code: 'Ok',
          routes: [
            {
              distance: dist,
              duration: dur,
              geometry: {
                coordinates: [
                  [77.0507, 10.0972],
                  [77.0604, 10.0894],
                  [77.0902, 10.0881],
                ],
              },
              legs: [
                { distance: 4200, duration: 540 },
                { distance: 6100, duration: 720 },
                { distance: 7900, duration: 840 },
              ],
            },
          ],
        }),
      };
    }
    throw new Error(`Unexpected fetch URL: ${u}`);
  };

  try {
    const scrambledStops = [
      munnar.days[0].stops[0],
      munnar.days[0].stops[3],
      munnar.days[0].stops[2],
      munnar.days[0].stops[1],
    ];
    const res = createMockRes();
    await optimizeRouteEndpoint(
      {
        body: { places: scrambledStops, destinationHint: 'Munnar, Kerala' },
        headers: {},
      },
      res,
      (e) => {
        throw e;
      }
    );

    assert.equal(res.body.success, true);
    assert.equal(res.body.provider, 'osrm');
    assert.equal(res.body.totalDistanceKm, 18.2);
    assert.equal(res.body.originalDistanceKm, 28.5);
    assert.equal(res.body.distanceSavedKm, 10.3);
    assert.ok(res.body.geometry.length >= 2);
    assert.ok(res.body.orderedPlaces[0].estimatedArrivalTime);
  } finally {
    global.fetch = origFetch;
  }
});
